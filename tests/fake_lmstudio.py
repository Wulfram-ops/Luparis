"""A stand-in for the LM Studio server (OpenAI-compatible API on 127.0.0.1), for the browser tests of the
local AI (61-local-ai.js, 63-campaign-journal.js, 64-gm-studio.js). No model: deterministic answers.

    python3 tests/fake_lmstudio.py [port]      # default 1234

- GET  /api/v0/models  : two chat models (one "thinking") and one embedding model, LM Studio style
- GET  /v1/models
- POST /v1/chat/completions : stream or not; the "think" model first sends reasoning_content (like Qwen 3)
  and, with too few max_tokens, only reasoning (the cause of empty answers); a request asking for the
  proposals JSON gets proposals built from the transcript it was given (one with a real quote, one invented)
- POST /v1/embeddings : 64-dimension vectors from the words of each text
CORS is answered for any origin, as LM Studio does with "Enable CORS".
"""

import hashlib
import json
import re
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MODELS = [
    {"id": "qwen/qwen3.8-27b", "type": "llm", "state": "loaded", "max_context_length": 16384},
    {"id": "google/gemma-4-26b-a4b-qat", "type": "vlm", "state": "not-loaded", "max_context_length": 8192},
    {"id": "text-embedding-nomic-embed-text-v1.5", "type": "embeddings", "state": "loaded"},
]


def vec(text):
    v = [0.0] * 64
    for w in re.findall(r"\w{3,}", text.lower()):
        h = int(hashlib.md5(w.encode()).hexdigest(), 16)
        v[h % 64] += 1.0
    return v


def answer_for(body):
    msgs = body.get("messages", [])
    last = msgs[-1]["content"] if msgs else ""
    if '"items"' in last and "<transcript" in last:
        tr = last.split("<transcript", 1)[1]
        ref = re.search(r'ref="([^"]*)"', tr)
        text = tr.split(">", 1)[1].rsplit("</transcript>", 1)[0].strip()
        sent = re.split(r"(?<=[.!?])\s+", text)
        quote = next((s for s in sent if "Orlen" in s), sent[0])[:120]
        items = [
            {"type": "npc", "title": "Maître Orlen", "text": "Prêtre de Sanctoria, a promis d'aider la compagnie.",
             "state": "canon", "place": "", "quote": quote, "ref": ref.group(1) if ref else ""},
            {"type": "place", "title": "Port de Hjartvik", "text": "Le port est tenu par la guilde des Saumoniers.",
             "state": "canon", "place": "Hjartvik", "quote": "Hjartvik", "ref": ""},
            {"type": "thread", "title": "Le sceau brisé", "text": "Qui a brisé le sceau de la crypte ?",
             "state": "plan", "place": "", "quote": "une phrase que personne n'a dite", "ref": ""},
            {"type": "bogus", "title": "x", "text": "y"},
        ]
        return "Voici les propositions :\n```json\n" + json.dumps({"items": items}, ensure_ascii=False) + "\n```"
    if "JSON recipe" in last:
        if "Rives des saules" in last:
            return json.dumps({
                "title": "Rives des saules", "bio": "prairie", "size": "medium",
                "terrain": {"water": "river", "relief": "flat"},
                "objs": [
                    {"k": "reeds", "n": 4, "near": "water", "region": "west", "layout": "cluster"},
                    {"k": "riverstones", "n": 3, "near": "water", "region": "east"},
                    {"k": "boulder", "n": 2, "region": "south"},
                ],
            })
        if "Terrasse des pins" in last:
            return json.dumps({
                "title": "Terrasse des pins", "bio": "foret", "size": "medium",
                "terrain": {"water": "none", "relief": "flat", "veg": 0},
                "objs": [
                    {"k": "rubble", "n": 3, "near": "walls", "region": "north"},
                    {"k": "wallfragment", "n": 4, "region": "north", "layout": "line", "axis": "east-west"},
                    {"k": "pine", "n": 3, "region": "west", "layout": "cluster"},
                    {"k": "fallenlog", "n": 1, "region": "east"},
                ],
            })
        return json.dumps({"plan": "Une auberge.", "title": "Auberge test", "bio": "prairie", "size": "small"})
    sources = re.findall(r'"ref":"(\[[^"\]]*\])"', last)
    cite = " ".join(sources[:2])
    return f"Proposition (hypothèse) : la compagnie pourrait rencontrer Maître Orlen. {cite}".strip()


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def cors(self):
        self.send_header("Access-Control-Allow-Origin", self.headers.get("Origin") or "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Private-Network", "true")

    def do_OPTIONS(self):
        self.send_response(204)
        self.cors()
        self.end_headers()

    def send_json(self, obj, code=200):
        data = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        if self.path == "/api/v0/models":
            return self.send_json({"object": "list", "data": MODELS})
        if self.path == "/v1/models":
            return self.send_json({"object": "list", "data": [{"id": m["id"]} for m in MODELS]})
        self.send_json({"error": "not found"}, 404)

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)) or b"{}")
        if self.path == "/v1/embeddings":
            inp = body.get("input")
            inp = inp if isinstance(inp, list) else [inp]
            return self.send_json({"data": [{"index": i, "embedding": vec(t)} for i, t in enumerate(inp)],
                                   "model": body.get("model")})
        if self.path != "/v1/chat/completions":
            return self.send_json({"error": "not found"}, 404)
        if body.get("model") not in [m["id"] for m in MODELS]:
            return self.send_json({"error": {"message": "model not found"}}, 404)
        think = body["model"].startswith("qwen")
        starved = think and int(body.get("max_tokens") or 9999) < 200
        text = "" if starved else answer_for(body)
        reasoning = "Je réfléchis à la demande du MJ…" if think else ""
        usage = {"prompt_tokens": 100, "completion_tokens": max(1, len(text) // 4), "total_tokens": 0}
        if not body.get("stream"):
            return self.send_json({"choices": [{"message": {"role": "assistant", "content": text,
                                                            "reasoning_content": reasoning},
                                                "finish_reason": "length" if starved else "stop"}], "usage": usage})
        self.send_response(200)
        self.cors()
        self.send_header("Content-Type", "text/event-stream")
        self.end_headers()

        def ev(obj):
            self.wfile.write(b"data: " + json.dumps(obj, ensure_ascii=False).encode() + b"\n\n")
            self.wfile.flush()

        if reasoning:
            ev({"choices": [{"delta": {"reasoning_content": reasoning}}]})
        for i in range(0, len(text), 25):
            ev({"choices": [{"delta": {"content": text[i:i + 25]}}]})
        ev({"choices": [{"delta": {}, "finish_reason": "length" if starved else "stop"}]})
        ev({"choices": [], "usage": usage})
        self.wfile.write(b"data: [DONE]\n\n")


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 1234
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()
