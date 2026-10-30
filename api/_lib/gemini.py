"""The Gemini calls the demos make: an embedding (lesson 3) and a planner generation (lesson 5)."""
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


GEN_TIMEOUT_MS = 15_000


def complete(api_key: str, prompt: str, model: str, schema: dict) -> str:
    """One generation, JSON shaped by `schema`, as the lab's planner calls ran: temperature 0, no retries."""
    if not api_key or not api_key.strip():
        raise ValueError("no API key")
    # retry_options left unset: the SDK then makes one attempt, so a failure never spends a second request
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=GEN_TIMEOUT_MS))
    result = client.models.generate_content(
        model=model, contents=prompt,
        config=types.GenerateContentConfig(temperature=0, response_mime_type="application/json",
                                           response_schema=schema, max_output_tokens=2048))
    return result.text or ""


ANSWER_TIMEOUT_MS = 45_000  # an answer over 5 passages can take Gemini more than 15 s; api/answer.py has maxDuration 60


def answer(api_key: str, prompt: str, model: str) -> str:
    """One plain-text generation (no schema): temperature 0, no retries, a capped answer."""
    if not api_key or not api_key.strip():
        raise ValueError("no API key")
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=ANSWER_TIMEOUT_MS))
    result = client.models.generate_content(model=model, contents=prompt, config=_answer_config())
    return result.text or ""


def _answer_config() -> types.GenerateContentConfig:
    return types.GenerateContentConfig(
        temperature=0, max_output_tokens=1024,
        # thinking tokens count against max_output_tokens; thinking_budget must not be set beside thinking_level
        thinking_config=types.ThinkingConfig(thinking_level="minimal"))


def answer_stream(api_key: str, prompt: str, model: str):
    """The same generation as answer(), yielding each piece of text as the model writes it."""
    if not api_key or not api_key.strip():
        raise ValueError("no API key")
    client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=ANSWER_TIMEOUT_MS))
    for chunk in client.models.generate_content_stream(model=model, contents=prompt, config=_answer_config()):
        if chunk.text:
            yield chunk.text
