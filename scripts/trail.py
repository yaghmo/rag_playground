"""Read the security trail of one Pacific day, locally: uv run scripts/trail.py 2026-10-27 [--client ID | --ip ADDRESS]

Reads UPSTASH_REDIS_REST_* (or KV_REST_API_*) and CLIENT_HASH_SECRET from .env. Not deployed: vercel.json ships api/ only.
"""
import argparse
import hashlib
import hmac
import json
import sys
from pathlib import Path


def read_env(path: Path) -> dict:
    env = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if "=" in line and not line.lstrip().startswith("#"):
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip("\"'")
    return env


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("day", help="Pacific date, YYYY-MM-DD")
    who = ap.add_mutually_exclusive_group()
    who.add_argument("--client", help="a client id from the trail (16 hex characters)")
    who.add_argument("--ip", help="an address; hashed with CLIENT_HASH_SECRET, then filtered like --client")
    args = ap.parse_args()

    env = read_env(Path(__file__).resolve().parent.parent / ".env")
    url = env.get("UPSTASH_REDIS_REST_URL") or env.get("KV_REST_API_URL")
    token = env.get("UPSTASH_REDIS_REST_TOKEN") or env.get("KV_REST_API_TOKEN")
    if not url or not token:
        sys.exit("No UPSTASH_REDIS_REST_URL / _TOKEN in .env.")
    client = args.client
    if args.ip:
        if not env.get("CLIENT_HASH_SECRET"):
            sys.exit("No CLIENT_HASH_SECRET in .env.")
        client = hmac.new(env["CLIENT_HASH_SECRET"].encode(), args.ip.encode(), hashlib.sha256).hexdigest()[:16]

    from upstash_redis import Redis
    for raw in Redis(url=url, token=token).lrange(f"trail:{args.day}", 0, -1):
        e = json.loads(raw)
        if client and e["client"] != client:
            continue
        print(f'{e["t"]}  {e["fn"]:<8} {e["status"]}  {e["client"]}  {e["country"]}  {e["browser"]}/{e["device"]}  key={e["key"]}  chars={e["chars"]}')
    return 0


if __name__ == "__main__":
    sys.exit(main())
