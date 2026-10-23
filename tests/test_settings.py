"""Every setting the functions read is listed in .env.example."""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def test_env_example_lists_every_setting():
    read = set()
    for f in (ROOT / "api").rglob("*.py"):
        read |= set(re.findall(r'environ\.get\("([A-Z0-9_]+)"', f.read_text(encoding="utf-8")))
    listed = set(re.findall(r"^#?\s*([A-Z0-9_]+)=", (ROOT / ".env.example").read_text(encoding="utf-8"), re.M))
    assert read and read <= listed, read - listed
