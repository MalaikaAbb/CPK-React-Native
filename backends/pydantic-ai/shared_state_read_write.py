# Docs: /react-native/pydantic-ai/shared-state (src/agents/shared_state_read_write.py)
from pydantic import BaseModel, Field
from pydantic_ai import Agent, RunContext
from pydantic_ai.ui import StateDeps
from pydantic_ai.models.openai import OpenAIResponsesModel
from ag_ui.core import EventType, StateSnapshotEvent


class Preferences(BaseModel):
    name: str = ""
    tone: str = "casual"
    language: str = "English"
    interests: list[str] = Field(default_factory=list)


class SharedStateRWState(BaseModel):
    preferences: Preferences = Field(default_factory=Preferences)
    notes: list[str] = Field(default_factory=list)


# DEFINED FOR THE HARNESS (not shown in the docs): the base prompt and the
# preferences block the docs' dynamic system prompt uses.
_BASE_SYSTEM_PROMPT = (
    "You are a helpful, concise assistant. Respect the user's preferences. "
    "When the user asks you to remember something, call set_notes with the "
    "FULL updated list of short notes (existing notes + new ones)."
)


def _build_prefs_block(prefs: Preferences) -> str | None:
    lines = []
    if prefs.name:
        lines.append(f"- Name: {prefs.name}")
    if prefs.tone:
        lines.append(f"- Preferred tone: {prefs.tone}")
    if prefs.language:
        lines.append(f"- Preferred language: {prefs.language}")
    if prefs.interests:
        lines.append(f"- Interests: {', '.join(prefs.interests)}")
    if not lines:
        return None
    return "The user's preferences:\n" + "\n".join(lines)


agent = Agent(
    model=OpenAIResponsesModel("gpt-5"),
    deps_type=StateDeps[SharedStateRWState],
    system_prompt=_BASE_SYSTEM_PROMPT,
)


@agent.system_prompt
def _inject_preferences(
    ctx: RunContext[StateDeps[SharedStateRWState]],
) -> str:
    block = _build_prefs_block(ctx.deps.state.preferences)
    return block or ""


@agent.tool
async def set_notes(
    ctx: RunContext[StateDeps[SharedStateRWState]],
    notes: list[str],
) -> StateSnapshotEvent:
    """Replace the notes array in shared state with the full updated list."""
    ctx.deps.state.notes = list(notes)
    return StateSnapshotEvent(
        type=EventType.STATE_SNAPSHOT,
        snapshot=ctx.deps.state.model_dump(),
    )
