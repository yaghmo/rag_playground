"""Local stand-in for `vercel dev`, whose Python runtime needs os.register_at_fork (missing on Windows).

Serves api/<name>.py on :3001; `next dev` proxies /api/* here (see next.config.ts). Run: uv run python scripts/dev_api.py
"""
import importlib.util
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
API = os.path.join(ROOT, "api")
sys.path.insert(0, API)

for name in (".env.local", ".env"):  # the keys the functions read from the environment; .env.local wins
    if os.path.exists(os.path.join(ROOT, name)):
        for line in open(os.path.join(ROOT, name), encoding="utf-8"):
            key, sep, value = line.strip().partition("=")
            if sep and not key.startswith("#"):
                os.environ.setdefault(key, value.strip().strip('"').strip("'"))

_modules = {}


def _handler_for(name):
    if name not in _modules:
        path = os.path.join(API, f"{name}.py")
        if not os.path.isfile(path):
            return None
        spec = importlib.util.spec_from_file_location(f"api_{name}", path)
        _modules[name] = module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
    return _modules[name].handler


class Router(BaseHTTPRequestHandler):
    def do_POST(self):
        cls = _handler_for(self.path.split("?")[0].removeprefix("/api/").strip("/"))
        if cls is None:
            self.send_error(404)
        else:
            for name, fn in vars(cls).items():  # the handler's own helpers (_stream...) run on this request too
                if callable(fn) and name.startswith("_") and not name.startswith("__"):
                    setattr(self, name, fn.__get__(self))
            cls.do_POST(self)  # the function's handler only reads from self, so it runs on this request


if __name__ == "__main__":
    print("api on http://127.0.0.1:3001")
    ThreadingHTTPServer(("127.0.0.1", 3001), Router).serve_forever()
