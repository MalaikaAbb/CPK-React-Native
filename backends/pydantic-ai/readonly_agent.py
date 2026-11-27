# Docs: /react-native/pydantic-ai/shared-state/agent-readonly (agent.py)
import json
from dataclasses import dataclass

from ag_ui.core import Context
from pydantic_ai import Agent, RunContext


@dataclass
class AppContextDeps:
    """The entries the frontend shared on this run."""

    context: list[Context]


agent = Agent(
    "openai:gpt-5",
    instructions="You are a helpful assistant that can help emailing colleagues.",
    deps_type=AppContextDeps,
)


@agent.tool
def colleagues(ctx: RunContext[AppContextDeps]) -> list[dict]:
    """The current user's colleagues, as the app shared them."""
    for entry in ctx.deps.context:
        if entry.description == "The current user's colleagues":
            # `useAgentContext` JSON-stringifies `value` before it leaves the
            # browser, and AG-UI types `Context.value` as a string, so parse it.
            return json.loads(entry.value)
    return []
