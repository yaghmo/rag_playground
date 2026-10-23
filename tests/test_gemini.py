import pytest

from _lib import gemini


@pytest.mark.parametrize("key", ["", "   ", "\xa0"])
def test_blank_key_never_falls_back_to_the_environment(key, monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "AIzaFROMENVIRONMENT")
    with pytest.raises(ValueError):
        gemini.embed(key, "text")
