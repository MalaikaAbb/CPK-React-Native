import json
import os
from collections.abc import AsyncIterator
from contextlib import aclosing
from typing import Any

from ag_ui.core.types import Context
from ag_ui_strands import (
    StrandsAgent,
    StrandsAgentConfig,
    ToolBehavior,
    add_strands_fastapi_endpoint,
    create_strands_app,
)
from strands import Agent, tool
from strands.models.openai import OpenAIModel

from interrupt_agent import interrupt_agui_agent


# ---- Tool rendering (docs: /react-native/strands/generative-ui/tool-rendering)


# DUMMY (not in the docs): the docs import get_weather_impl from the showcase's
# shared `tools` package. Fixed data; the app's WeatherCard reads `temperature`.
def get_weather_impl(location: str) -> dict:
    return {"location": location, "temperature": 72, "conditions": "Sunny"}


@tool
def get_weather(location: str):
    """Get current weather for a location.
    Args:
        location: The location to get weather for
    Returns:
        Weather information as JSON string
    """
    return json.dumps(get_weather_impl(location))


# ---- Shared state (docs: /react-native/strands/shared-state) ---------------


# DEFINED FROM THE DOCS' DESCRIPTION (not shown as code): "turns the
# `preferences` object into a short text block for the prompt".
def _format_preferences_block(preferences: dict) -> str:
    if not isinstance(preferences, dict):
        return ""
    return "\n".join(f"- {key}: {value}" for key, value in preferences.items())


def with_state_context(input_data):
    """Copy current UI state into transient AG-UI context, preserving user text.

    The adapter supplies context during model calls and restores native history
    afterward, including tool continuations. Never use state_context_builder to
    prepend application instructions to durable user messages.
    """
    context = list(input_data.context)
    state = input_data.state
    if isinstance(state, dict):
        preferences = _format_preferences_block(state.get("preferences") or {})
        if preferences:
            context.append(
                Context(description="Current user preferences", value=preferences)
            )
    return input_data.model_copy(update={"context": context})


class _StateContextWrapper:
    """Add transient state context and preserve the adapter's event stream."""

    def __init__(self, delegate: StrandsAgent) -> None:
        self._delegate = delegate

    def __getattr__(self, name: str) -> Any:
        return getattr(self._delegate, name)

    async def run(self, input_data: Any) -> AsyncIterator[Any]:
        # The adapter owns snapshots, including unfinished parallel calls.
        async with aclosing(
            self._delegate.run(with_state_context(input_data))
        ) as events:
            async for event in events:
                yield event


@tool
def set_notes(notes: list[str]):
    """Replace the notes array in shared state with the full updated list.

    Use this whenever the user asks you to remember something, or when
    you have an observation about the user worth surfacing in the UI's
    notes panel. ALWAYS pass the FULL notes list (existing notes + any
    new ones), not a diff. Keep each note short (< 120 chars).

    Args:
        notes: The complete updated list of short note strings.

    Returns:
        Confirmation string for the LLM to summarise back to the user.
    """
    return f"Notes updated. Tracking {len(notes)} note(s)."


# DEFINED FROM THE DOCS' DESCRIPTION (not shown as code): "reads the call's
# `tool_input` (a JSON string or a dict) and returns {"notes": [...]}".
def notes_state_from_args(context):
    tool_input = context.tool_input
    if isinstance(tool_input, str):
        try:
            tool_input = json.loads(tool_input)
        except json.JSONDecodeError:
            return None
    if not isinstance(tool_input, dict):
        return None
    return {"notes": tool_input.get("notes", [])}


shared_state_config = StrandsAgentConfig(
    tool_behaviors={
        "set_notes": ToolBehavior(
            state_from_args=notes_state_from_args,
        ),
    },
)


# ---- Agent (quickstart) -----------------------------------------------------
# HARNESS: one agent per docs section (backends/sections.ts). The quickstart
# agent below is the plain agent: the docs' quickstart code with only the
# quickstart prompt and no backend tools. Pages in plain sections (and sections
# this backend doesn't implement) use it. The tool-rendering and shared-state
# agents further down each carry only their own docs page's tools, state and
# prompt, on their own path of this same app.


# Setup your Strands agent
api_key = os.getenv("OPENAI_API_KEY", "")
model = OpenAIModel(
    client_args={"api_key": api_key},
    model_id="gpt-5",
)

agent = Agent(
    model=model,
    system_prompt="You are a helpful AI assistant.",
)

# Wrap with AG-UI integration
agui_agent = StrandsAgent(
    agent=agent,
    name="strands_agent",
)

# Create the FastAPI app
app = create_strands_app(agui_agent, "/")


# ---- Tool rendering agent (/tool-rendering) ----------------------------------
# HARNESS: split out of the merged agent. Built like the quickstart agent, with
# the tool-rendering page's get_weather as its only backend tool.
tool_rendering_agent = StrandsAgent(
    agent=Agent(
        model=model,
        system_prompt="You are a helpful AI assistant.",
        # HARNESS WIRING (not shown in the docs): register the backend tool.
        tools=[get_weather],
    ),
    name="strands_agent",
)
add_strands_fastapi_endpoint(app, tool_rendering_agent, "/tool-rendering")


# ---- Shared state agent (/shared-state) --------------------------------------
# HARNESS: split out of the merged agent. Only the shared-state page's pieces:
# set_notes, shared_state_config, _StateContextWrapper and the prompt lines
# about the preferences context and the notes panel.
shared_state_agent = StrandsAgent(
    agent=Agent(
        model=model,
        # HARNESS ADDITION: the shared-state callout says to explain the copied
        # state in the system prompt.
        system_prompt=(
            "You are a helpful AI assistant. "
            "A context entry named 'Current user preferences' holds settings the "
            "user chose in the app (for example tone: concise means keep answers "
            "short); follow them. The app shows a notes panel: to remember "
            "something, call set_notes with the full updated list of notes."
        ),
        # HARNESS WIRING (not shown in the docs): register the backend tool.
        tools=[set_notes],
    ),
    name="strands_agent",
    config=shared_state_config,
)
# "Pass shared_state_config as config= to StrandsAgent, then wrap that agent in
# _StateContextWrapper."
add_strands_fastapi_endpoint(
    app, _StateContextWrapper(shared_state_agent), "/shared-state"
)

# HARNESS WIRING: the dedicated interrupt agent (interrupt_agent.py) on the same
# server, at /interrupt. The runtime serves it as "gen-ui-interrupt"
# (use-interrupt section) and "interrupt-headless" (headless-interrupt section).
add_strands_fastapi_endpoint(app, interrupt_agui_agent, "/interrupt")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
