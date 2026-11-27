import json
from collections.abc import AsyncIterator, Callable
from contextlib import aclosing
from typing import Any

from ag_ui.core import BaseEvent, EventType, RunAgentInput, StateDeltaEvent
from agents import Agent, RunContextWrapper, function_tool
from ag_ui_openai_agents import (
    OpenAIAgentsAgent,
    add_openai_agents_fastapi_endpoint,
    shared_state,
)
from fastapi import FastAPI
from pydantic_core import from_json


# ---- /react-native/openai-agents-python/generative-ui/tool-rendering
# (src/demo_agents/tool_rendering.py — only get_weather; the docs' other
# TOOLS are not shown)


@function_tool
def get_weather(location: str) -> dict:
    """Get the current weather for a given location."""
    return {
        "city": location,
        "temperature": 68,
        "humidity": 55,
        "wind_speed": 10,
        "conditions": "Sunny",
    }


# ---- /react-native/openai-agents-python/shared-state and
# generative-ui/state-rendering (shared_state.py)


def with_state(prompt: str) -> Callable[[RunContextWrapper[Any], Agent[Any]], str]:
    """Dynamic instructions: ``prompt`` plus the run's shared state as JSON."""

    def instructions(_ctx: RunContextWrapper[Any], _agent: Agent[Any]) -> str:
        state = shared_state().value
        if not state:
            return prompt
        return (
            f"{prompt}\n\nCurrent shared application state (JSON; the user may "
            f"have edited it since your last turn):\n{json.dumps(state)}"
        )

    return instructions


READ_WRITE_PROMPT = (
    "You are a helpful, concise assistant. The shared application state below "
    "has a `preferences` object with the user's name, preferred tone, "
    "language and interests, which the user edits in the app: always respect "
    "them, and address the user by name when you know it. Its `notes` list "
    "holds what you have remembered so far. When the user asks you to "
    "remember something, or when you observe something worth surfacing in "
    "the UI, call `set_notes` with the FULL updated list of short note "
    "strings (existing notes + new)."
)


@function_tool
def set_notes(notes: list[str]) -> str:
    """Replace the notes array in shared state with the full updated list.

    Use this tool whenever the user asks you to "remember" something, or
    when you have an observation about the user worth surfacing in the
    UI's notes panel. Always pass the FULL notes list (existing notes +
    any new ones), not a diff. Keep each note short (< 120 chars).
    """
    shared_state().update(notes=notes)
    return "Notes updated."


# ---- /react-native/openai-agents-python/shared-state/streaming
# (shared_state_streaming.py)


@function_tool
def write_document(document: str) -> str:
    """Write a document for the user. Always call this tool when the user asks
    you to write, draft, or revise any text. The `document` argument is
    streamed into shared state under the `document` key so the UI renders
    the body live.
    """
    shared_state().update(document=document)
    return "Document written to shared state."


def _document_so_far(arguments: str) -> str | None:
    """The ``document`` argument as far as the model has written it."""
    try:
        # Unfinished JSON: a string cut off mid-way is kept as it stands.
        value = from_json(arguments, allow_partial="trailing-strings")
    except ValueError:
        return None
    document = value.get("document") if isinstance(value, dict) else None
    return document if isinstance(document, str) else None


class DocumentStreamingAgent(OpenAIAgentsAgent):
    """Streams ``write_document``'s ``document`` argument into the state."""

    async def run_streamed(self, input: RunAgentInput) -> AsyncIterator[BaseEvent]:
        arguments: dict[str, str] = {}  # tool call id -> arguments so far
        async with aclosing(super().run_streamed(input)) as events:
            async for event in events:
                yield event
                if (
                    event.type == EventType.TOOL_CALL_START
                    and event.tool_call_name == write_document.name
                ):
                    arguments[event.tool_call_id] = ""
                elif (
                    event.type == EventType.TOOL_CALL_ARGS
                    and event.tool_call_id in arguments
                ):
                    arguments[event.tool_call_id] += event.delta
                    document = _document_so_far(arguments[event.tool_call_id])
                    if document is not None:
                        yield StateDeltaEvent(
                            type=EventType.STATE_DELTA,
                            delta=[
                                {"op": "add", "path": "/document", "value": document}
                            ],
                        )


# ---- Agents. HARNESS: one agent per docs section, each mounted at its own
# path on this one FastAPI app (runtime.ts picks the path from the page's docs
# section, through backends/sections.ts). Before, all three docs tools and
# READ_WRITE_PROMPT were merged into the quickstart agent, so e.g. the markdown
# page's model was told to route text through write_document.

QUICKSTART_INSTRUCTIONS = "You are a helpful assistant embedded in a CopilotKit app."

# Quickstart: the plain agent, as the quickstart wrote it. Serves every page
# without backend tools (quickstart, prebuilt components, markdown, headless
# UI, attachments, frontend tools) and the sections this backend doesn't
# implement.
agent = OpenAIAgentsAgent(
    Agent(
        name="assistant",
        instructions=QUICKSTART_INSTRUCTIONS,
    )
)

# HARNESS: generative-ui/tool-rendering. Only get_weather; the docs'
# tool-rendering SYSTEM_PROMPT isn't shown, so the quickstart's line is kept.
tool_rendering_agent = OpenAIAgentsAgent(
    Agent(
        name="assistant",
        instructions=QUICKSTART_INSTRUCTIONS,
        tools=[get_weather],
    )
)


# HARNESS: shared-state and generative-ui/state-rendering show the same code
# (with_state + READ_WRITE_PROMPT + set_notes). Each section gets its own
# instance and path.
def _read_write_agent() -> OpenAIAgentsAgent:
    return OpenAIAgentsAgent(
        Agent(
            name="assistant",
            instructions=with_state(READ_WRITE_PROMPT),
            tools=[set_notes],
        )
    )


state_rendering_agent = _read_write_agent()
shared_state_agent = _read_write_agent()

# HARNESS: shared-state/streaming. write_document, mounted wrapped in the
# docs' DocumentStreamingAgent ("instead of a plain OpenAIAgentsAgent"). The
# docs' streaming instructions aren't shown: the quickstart's line is kept,
# and write_document's docstring tells the model when to call it.
streaming_agent = DocumentStreamingAgent(
    Agent(
        name="assistant",
        instructions=QUICKSTART_INSTRUCTIONS,
        tools=[write_document],
    )
)

app = FastAPI()
add_openai_agents_fastapi_endpoint(app, agent, "/agent")
add_openai_agents_fastapi_endpoint(app, tool_rendering_agent, "/tool-rendering")
add_openai_agents_fastapi_endpoint(app, state_rendering_agent, "/state-rendering")
add_openai_agents_fastapi_endpoint(app, shared_state_agent, "/shared-state")
add_openai_agents_fastapi_endpoint(app, streaming_agent, "/streaming")
