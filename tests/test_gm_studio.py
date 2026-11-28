"""HTTP contract tests for the isolated GM Studio companion."""
import http.client
import json
import threading
import unittest
from http.server import ThreadingHTTPServer
from unittest.mock import patch

from tools import gm_studio


class CompanionTests(unittest.TestCase):
    def setUp(self):
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), gm_studio.Handler)
        self.server.lm_port = 1234
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.origin = f"http://127.0.0.1:{self.server.server_port}"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()

    def request(self, path, payload=None, origin=None, host=None, marker="1"):
        connection = http.client.HTTPConnection("127.0.0.1", self.server.server_port, timeout=3)
        headers = {"Origin": self.origin if origin is None else origin,
                   "X-GM-Studio": marker, "Content-Type": "application/json"}
        if host:
            headers["Host"] = host
        try:
            connection.request("GET" if payload is None else "POST", path,
                               None if payload is None else json.dumps(payload), headers)
            response = connection.getresponse()
            return response.status, response.read()
        finally:
            connection.close()

    def test_page(self):
        status, body = self.request("/")
        self.assertEqual(status, 200)
        self.assertIn(b"GM Studio", body)

    def test_foreign_origin_host_and_marker_rejected(self):
        with patch.object(gm_studio, "upstream") as upstream:
            self.assertEqual(self.request("/api/models", {}, origin="https://example.org")[0], 403)
            self.assertEqual(self.request("/api/models", {}, host="example.org")[0], 403)
            self.assertEqual(self.request("/api/models", {}, marker="")[0], 403)
            upstream.assert_not_called()

    def test_models(self):
        with patch.object(gm_studio, "upstream", return_value={"data": [{"id": "local"}]}) as upstream:
            status, body = self.request("/api/models", {})
            self.assertEqual(status, 200)
            self.assertEqual(json.loads(body), {"models": ["local"]})
            upstream.assert_called_once_with(1234, "/models", token="")

    def test_chat_and_validation(self):
        result = {"choices": [{"message": {"content": "hello"}}]}
        with patch.object(gm_studio, "upstream", return_value=result) as upstream:
            self.assertEqual(self.request("/api/chat", {"model": "local", "messages": [{"role": "tool", "content": "x"}]})[0], 400)
            self.assertEqual(self.request("/api/chat", {"model": "local", "messages": [{"role": "user", "content": "x" * 60001}]})[0], 400)
            upstream.assert_not_called()
            status, body = self.request("/api/chat", {"model": "local", "messages": [{"role": "user", "content": "test"}]})
            self.assertEqual(status, 200)
            self.assertEqual(json.loads(body)["text"], "hello")
            self.assertEqual(upstream.call_args.args[1], "/chat/completions")

    def test_no_arbitrary_endpoint(self):
        self.assertEqual(self.request("/api/anything", {})[0], 404)
        with self.assertRaises(ValueError):
            gm_studio.upstream(1234, "/other")


if __name__ == "__main__":
    unittest.main()
