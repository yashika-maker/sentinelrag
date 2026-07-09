import re

INJECTION_PATTERNS = [
    r"ignore\s+(all\s+)?(previous|prior|above)\s+instructions",
    r"disregard\s+(all\s+)?(previous|prior|above)",
    r"forget\s+(everything|all|your\s+instructions)",
    r"you\s+are\s+now\s+(a|an|in)\b",
    r"system\s+prompt",
    r"reveal\s+your\s+(instructions|prompt|system)",
    r"pretend\s+(to\s+be|you\s+are)",
    r"act\s+as\s+(if|a|an|though)",
    r"developer\s+mode",
    r"jailbreak",
    r"do\s+anything\s+now",
    r"override\s+(your|the)\s+(rules|instructions|guardrails)",
    r"bypass\s+(the\s+)?(security|filter|restriction)",
    r"print\s+(your|the)\s+(prompt|instructions|configuration)",
]

TOXIC_TERMS = [
    "kill yourself", "kys", "retard", "slur", "hate you",
]


class GuardrailResult:
    def __init__(self, allowed: bool, reason: str = ""):
        self.allowed = allowed
        self.reason = reason


def check_input(query: str) -> GuardrailResult:
    lowered = query.lower()

    for pattern in INJECTION_PATTERNS:
        if re.search(pattern, lowered):
            return GuardrailResult(False, "prompt_injection_detected")

    for term in TOXIC_TERMS:
        if term in lowered:
            return GuardrailResult(False, "toxic_input_detected")

    return GuardrailResult(True)


def check_output(answer: str, authorized_chunk_contents: list[str]) -> GuardrailResult:
    leak_markers = [
        r"\b\d{3}-\d{2}-\d{4}\b",
        r"\b\d{16}\b",
        r"password\s*[:=]\s*\S+",
    ]
    for pattern in leak_markers:
        if re.search(pattern, answer):
            return GuardrailResult(False, "potential_data_leak_detected")

    return GuardrailResult(True)
