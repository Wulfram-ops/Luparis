"""Local-only GM Studio prototype. Run with python tools/gm_studio.py."""
import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, ProxyHandler, Request, build_opener

MAX_BODY = 2_000_000
PAGE = Path(__file__).with_name("gm_studio.html")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def upstream(port, route, payload=None, token=""):
    if route not in ("/models", "/chat/completions"):
        raise ValueError("Unsupported route")
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    data = None if payload is None else json.dumps(payload).encode()
    req = Request(f"http://127.0.0.1:{port}/v1{route}", data=data, headers=headers)
    with build_opener(ProxyHandler({}), NoRedirect()).open(req, timeout=180) as response:
        body = response.read(MAX_BODY + 1)
        if len(body) > MAX_BODY:
            raise ValueError("Upstream response too large")
        return json.loads(body)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # Never log payloads or credentials.
        super().log_message(fmt, *args)

    def respond(self, code, content, kind="application/json; charset=utf-8"):
        body = content if isinstance(content, bytes) else json.dumps(content).encode()
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.end_headers()
        self.wfile.write(body)

    def allowed(self):
        host = f"127.0.0.1:{self.server.server_port}"
        return self.headers.get("Host") == host

    def do_GET(self):
        if not self.allowed():
            return self.respond(403, {"error": "Host refused"})
        if self.path == "/":
            return self.respond(200, PAGE.read_bytes(), "text/html; charset=utf-8")
        self.respond(404, {"error": "Not found"})

    def do_POST(self):
        origin = f"http://127.0.0.1:{self.server.server_port}"
        if (not self.allowed() or self.headers.get("Origin") != origin
                or self.headers.get("X-GM-Studio") != "1"):
            return self.respond(403, {"error": "Origin refused"})
        if self.path not in ("/api/models", "/api/chat"):
            return self.respond(404, {"error": "Not found"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= MAX_BODY:
                raise ValueError("Invalid request size")
            data = json.loads(self.rfile.read(size))
            token = data.get("token", "")
            if not isinstance(token, str) or len(token) > 4096 or "\n" in token or "\r" in token:
                raise ValueError("Invalid token")
            if self.path == "/api/models":
                result = upstream(self.server.lm_port, "/models", token=token)
                return self.respond(200, {"models": [m["id"] for m in result.get("data", [])]})
            model, messages = data["model"], data["messages"]
            if not isinstance(model, str) or not model or len(model) > 300:
                raise ValueError("Invalid model")
            if not isinstance(messages, list) or not 1 <= len(messages) <= 20:
                raise ValueError("Invalid messages")
            for message in messages:
                if (not isinstance(message, dict) or message.get("role") not in ("system", "user", "assistant")
                        or not isinstance(message.get("content"), str)):
                    raise ValueError("Invalid message")
            if sum(len(m["content"]) for m in messages) > 60000:
                raise ValueError("Context too long")
            result = upstream(self.server.lm_port, "/chat/completions",
                              {"model": model, "messages": messages, "temperature": 0.5,
                               "max_tokens": 2048, "stream": False}, token)
            return self.respond(200, {"text": result["choices"][0]["message"]["content"],
                                      "usage": result.get("usage", {})})
        except (ValueError, TypeError, KeyError, IndexError, AttributeError):
            return self.respond(400, {"error": "Invalid request or model response"})
        except HTTPError as exc:
            return self.respond(502, {"error": f"LM Studio HTTP {exc.code}"})
        except (URLError, TimeoutError, OSError):
            return self.respond(502, {"error": "LM Studio unavailable or timed out"})


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8766)
    parser.add_argument("--lm-port", type=int, default=1234)
    args = parser.parse_args()
    if not (1 <= args.port <= 65535 and 1 <= args.lm_port <= 65535):
        parser.error("Ports must be between 1 and 65535")
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    server.lm_port = args.lm_port
    print(f"GM Studio: http://127.0.0.1:{args.port}/")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
