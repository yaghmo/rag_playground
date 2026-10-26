import pytest

from _lib import gemini


@pytest.mark.parametrize("key", ["", "   ", "\xa0"])
def test_blank_key_never_falls_back_to_the_environment(key, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "AIzaFROMENVIRONMENT")
    with pytest.raises(ValueError):
        gemini.embed(key, "text")


def test_answer_waits_45_seconds_for_gemini(monkeypatch):
    seen = {}

    class Client:
        def __init__(self, api_key, http_options):
            seen["timeout"] = http_options.timeout
            self.models = self

        def generate_content(self, **kwargs):
            return type("R", (), {"text": "ok [1]"})()

    monkeypatch.setattr(gemini.genai, "Client", Client)
    assert gemini.answer("AIzaKEY", "prompt", "model") == "ok [1]"
    assert seen["timeout"] == 45_000
