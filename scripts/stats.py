"""Visits and quiz results per Pacific day, read locally: uv run scripts/stats.py

Reads UPSTASH_REDIS_REST_* (or KV_REST_API_*) from .env. Not deployed: vercel.json ships api/ only.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from trail import read_env  # noqa: E402

EVENTS = ("visit", "quiz-low", "quiz-mid", "quiz-high")


def rows(counts: dict[str, dict]) -> list[tuple]:
    """(day, visits, quizzes finished, quizzes passed) per day, then a total. Passed is over 70%, the site's top result."""
    def row(label, get):
        low, mid, high = (get(e) for e in EVENTS[1:])
        return label, get("visit"), low + mid + high, high

    days = sorted({d for c in counts.values() for d in c})
    out = [row(d, lambda e: int(counts[e].get(d, 0))) for d in days]
    return out + [row("total", lambda e: sum(int(n) for n in counts[e].values()))]


def main() -> int:
    env = read_env(Path(__file__).resolve().parent.parent / ".env")
    url = env.get("UPSTASH_REDIS_REST_URL") or env.get("KV_REST_API_URL")
    token = env.get("UPSTASH_REDIS_REST_TOKEN") or env.get("KV_REST_API_TOKEN")
    if not url or not token:
        sys.exit("No UPSTASH_REDIS_REST_URL / _TOKEN in .env.")

    from upstash_redis import Redis
    redis = Redis(url=url, token=token)
    print(f'{"day":<12}{"visits":>8}{"finished":>10}{"passed":>8}')
    for day, visits, finished, passed in rows({e: redis.hgetall(f"count:{e}") or {} for e in EVENTS}):
        print(f"{day:<12}{visits:>8}{finished:>10}{passed:>8}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
