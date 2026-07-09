import httpx

from app.core.config import settings

CLAUDE_MODEL = "claude-sonnet-4-5"
ANTHROPIC_URL = "https://api.anthropic.com/v1/messages"

SYSTEM_PROMPT = """You are an internal company knowledge assistant. Answer the user's question using ONLY the provided context chunks below. 

Rules:
- If the answer is not in the context, say "I couldn't find that information in the available documents." Do not use outside knowledge.
- Cite the source of each fact using [chunk N] notation, where N is the chunk number.
- Be concise and factual. Do not invent details."""


async def generate_answer(query: str, chunks: list[dict]) -> str:
    if not chunks:
        return "I couldn't find that information in the available documents."

    context_blocks = []
    for i, chunk in enumerate(chunks, start=1):
        context_blocks.append(f"[chunk {i}] (page {chunk['page_number']}):\n{chunk['content']}")
    context = "\n\n".join(context_blocks)

    user_message = f"Context:\n{context}\n\nQuestion: {query}"

    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.post(
            ANTHROPIC_URL,
            headers={
                "x-api-key": settings.ANTHROPIC_API_KEY,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": CLAUDE_MODEL,
                "max_tokens": 1024,
                "system": SYSTEM_PROMPT,
                "messages": [{"role": "user", "content": user_message}],
            },
        )
        resp.raise_for_status()
        data = resp.json()
        return data["content"][0]["text"]
