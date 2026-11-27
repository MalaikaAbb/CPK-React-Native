# docs: /react-native/ms-agent-python/shared-state
# (src/agents/shared_state_read_write_agent.py). STATE_SCHEMA,
# PREDICT_STATE_CONFIG and set_notes are the docs'. The docs'
# create_shared_state_read_write_agent is not in this file.
# HARNESS: main.py builds the shared-state section's own agent from these
# (served on "/shared-state"), not the default agent.
from typing import Annotated

from agent_framework import tool
from pydantic import Field

# NOT FROM THE DOCS: the page uses SYSTEM_PROMPT ("tells the model to call
# set_notes") without defining it. As you chose: generic + tool hint.
SYSTEM_PROMPT = (
    "You are a helpful assistant. When the user tells you something to "
    "remember, call `set_notes` with the FULL list of notes."
)

STATE_SCHEMA: dict[str, object] = {
    "preferences": {
        "type": "object",
        "description": (
            "User-supplied preferences. Adapt every response to match. "
            "Address the user by name when appropriate."
        ),
        "properties": {
            "name": {"type": "string"},
            "tone": {"type": "string"},
            "language": {"type": "string"},
            "interests": {"type": "array", "items": {"type": "string"}},
        },
    },
    "notes": {
        "type": "array",
        "items": {"type": "string"},
        "description": (
            "Short notes the agent has chosen to remember about the "
            "user. Updated by calling `set_notes` with the FULL list."
        ),
    },
}

PREDICT_STATE_CONFIG: dict[str, dict[str, str]] = {
    "notes": {
        "tool": "set_notes",
        "tool_argument": "notes",
    },
}


@tool(
    name="set_notes",
    description=(
        "Replace the notes array in shared state with the full updated "
        "list. Always pass the FULL list of short note strings "
        "(existing notes + any new ones), not a diff. Keep each note "
        "short (< 120 chars)."
    ),
)
def set_notes(
    notes: Annotated[
        list[str],
        Field(
            description=(
                "The complete updated list of short note strings. "
                "Must include every existing note you want to keep "
                "plus any new ones."
            )
        ),
    ],
) -> str:
    """Push the agent-authored notes into AG-UI shared state."""
    return f"Notes updated. Tracking {len(notes)} note(s)."
