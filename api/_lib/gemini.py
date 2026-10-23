"""The one Gemini call the embed demo makes."""
from google import genai
from google.genai import types

MODEL = "gemini-embedding-2"
TIMEOUT_MS = 10_000


def embed(api_key: str, text: str) -> list[float]:
    """Full-size (3072) embedding of one text."""
    if not api_key or not api_key.strip():
        # the SDK would fall back to GEMINI_API_KEY from the environment: the site's own key, uncounted
        raise ValueError("no API key")
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=TIMEOUT_MS))
    result = client.models.embed_content(model=MODEL, contents=text)
    return list(result.embeddings[0].values)
