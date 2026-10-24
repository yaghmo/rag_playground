"""The lab app's query planner (app/planner.py): the prompt and the parser the measured runs used, copied as is.

Only build_prompt and parse are used here; keep them in step with the lab.
"""
import json
import logging

logger = logging.getLogger(__name__)

MAX_SEARCHES = 3
HISTORY_TURNS = 6  # messages before the last one that the planner sees
HISTORY_CHARS = 600  # per message
MAX_DOCUMENTS = 300  # ponytail: the document list is in the prompt; a bigger library needs a shortlist first

# JSON schema (Gemini dialect) for providers that can enforce one
SCHEMA = {"type": "OBJECT", "required": ["searches"], "properties": {"searches": {
    "type": "ARRAY", "items": {"type": "OBJECT", "required": ["query", "documents", "hints"], "properties": {
        "query": {"type": "STRING"}, "documents": {"type": "ARRAY", "items": {"type": "STRING"}},
        "hints": {"type": "STRING"}}}}}}
# the same with an `action` (opt-in: the plain prompt and its cached answers stay valid); `question`
# is the clarifying question of "ask_user"
SCHEMA_WITH_ACTION = {**SCHEMA, "required": ["action", "searches"], "properties": {
    **SCHEMA["properties"], "question": {"type": "STRING"},
    "action": {"type": "STRING", "enum": ["search", "answer_directly", "ask_user"]}}}


ASK_TEXT = (
    "\"ask_user\" only when one more fact from the user is needed before any search makes sense: the message "
    "points at something the conversation never names (\"how much did it grow?\" as a first message), or "
    "several documents fit equally and nothing says which (\"what was the revenue?\" over filings of different "
    "companies). Put one short question in \"question\" and return an empty searches list. Never ask when a "
    "reasonable search can be made, when the conversation already names the thing, or for a greeting or thanks. "
    "When in doubt use \"search\".")


def build_prompt(messages: list[dict], doc_names: list[str] | None = None, actions: bool = False,
                 ask: bool = False, library: str | None = None) -> str:
    """Prompt for the last user message in `messages`, with a few earlier turns for context.
    `actions` also lets the model decide that no search is needed (greetings, thanks, small talk);
    `ask` lets it answer with a clarifying question for the user instead (see ASK_TEXT);
    `library` is a short description of what the documents cover (eval only so far, eval/action_eval.py)."""
    *earlier, last = messages
    history = "\n".join(f"{m['role']}: {str(m.get('content', ''))[:HISTORY_CHARS]}"
                        for m in earlier[-HISTORY_TURNS:] if m.get("role") in ("user", "assistant"))
    docs = ("Available documents:\n" + "\n".join(doc_names[:MAX_DOCUMENTS]) + "\n\n") if doc_names else ""
    return (
        "You prepare searches over a library of documents so the right passages can be found.\n\n"
        + (f"About the library: {library}\n\n" if library else "")
        + f"{docs}"
        + (f"Conversation so far:\n{history}\n\n" if history else "")
        + f"Last user message: {last.get('content', '')}\n\n"
        + ("Return JSON {\"action\": ..., \"searches\": [...]}. Each search has three fields.\n" if actions or ask else
           "Return JSON {\"searches\": [...]}. Each search has three fields.\n")
        + "query: a standalone question that makes sense without the conversation (resolve words like "
        "'it', 'her', 'and in 2023?' from earlier turns; keep company names, periods and numbers). "
        "If the message is already standalone, keep it as it is.\n"
        + ("documents: the exact names from the list that can answer the query. Match the company "
           "(including nicknames and tickers), the period and the document type. Usually one, at most "
           "three. Empty list only if you cannot tell.\n" if doc_names else "documents: always an empty list.\n")
        + "hints: one or two sentences naming where the answer is printed: the sections, tables or "
        "financial statements (for example 'Consolidated Balance Sheets: total current assets, total "
        "current liabilities') and the line items or phrases on those pages, including ones the query "
        "only implies. Do not answer the question.\n"
        f"Use one search unless the message asks clearly different things; then one search per thing, "
        f"at most {MAX_SEARCHES}."
        + ("\naction: \"search\" when answering needs the documents. \"answer_directly\" only when the message "
           "clearly needs none: a greeting, thanks, a goodbye, an acknowledgement, small talk about the "
           "assistant, a task such as writing a poem or a joke, or rewording or translating your previous "
           "answer. When in doubt use \"search\". With \"answer_directly\" return an empty searches list.\n"
           "Examples. answer_directly: \"thanks!\", \"ok bye\", \"who are you?\", \"tell me a joke\", \"bonjour\". "
           "search: a question about a topic, a statement or opinion about a topic (\"I think the treaty was "
           "unfair\", \"I am allergic to nuts\") that the documents may bear on, a bare topic (\"visa rules for "
           "students\"), a request to compare, list or summarise. A message that continues a topic from the "
           "conversation is a search even if it is not phrased as a question."
           + (" " + ASK_TEXT if ask else "")
           if actions else
           "\naction: \"search\" when answering needs the documents. " + ASK_TEXT if ask else ""))


def parse(text: str, last_user: str, doc_names: list[str] | None = None) -> list[dict]:
    """Searches from the model's reply. Anything unusable falls back to searching the last message
    as it is, so a bad reply never breaks a chat. `documents` is None (search everything) when the
    model named none or only unknown ones. An empty list means the model chose "answer_directly":
    no search is needed (only possible when the prompt offered that action)."""
    fallback = [{"query": last_user, "documents": None, "hints": ""}]
    try:
        # outermost {...}: local models add prose or a code fence around the JSON
        data = json.loads(text[text.index("{"):text.rindex("}") + 1])
        if data.get("action") == "answer_directly":
            return []
        raw = data["searches"]
    except (ValueError, KeyError, TypeError, AttributeError):
        logger.warning("Planner reply is not usable JSON, searching the message as it is: %.200r", text)
        return fallback
    searches = []
    for s in raw if isinstance(raw, list) else []:
        query = s.get("query") if isinstance(s, dict) else None
        if not isinstance(query, str) or not query.strip():
            continue
        named = s.get("documents") if isinstance(s.get("documents"), list) else []
        docs = [d for d in named if isinstance(d, str) and (doc_names is None or d in doc_names)]
        hints = s.get("hints") if isinstance(s.get("hints"), str) else ""
        searches.append({"query": query.strip(), "documents": docs or None, "hints": hints.strip()})
    return searches[:MAX_SEARCHES] or fallback

