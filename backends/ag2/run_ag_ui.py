# From docs.copilotkit.ai/ag2/quickstart — "Connect your own AG2 agent", plus
# the tools from the AG2 React Native docs pages (tool-rendering, shared-state,
# human-in-the-loop). HARNESS LAYOUT: like the docs, one agent per page, each
# with only its own page's tools and prompt, all on this one FastAPI app:
#   /chat               the quickstart agent (plain sections, and sections with
#                       no AG2 backend code: agent-readonly, governed-actions)
#   /tool-rendering     get_weather (pages 6.2 and headless-ui 3.2)
#   /shared-state       set_language, long_running_task
#   /human-in-the-loop  store_user_choice, save_favorite_city (pages 8.1, 10.1)
# The runtime picks the path from the docs section in its URL
# (backends/sections.ts).
import json
from typing import Annotated

from ag_ui.core import StateSnapshotEvent
from fastapi import FastAPI, Header
from fastapi.responses import StreamingResponse
from pydantic import Field

from ag2 import Agent, Context, tool
from ag2.ag_ui import AGUIEvent, AGUIStream, RunAgentInput
from ag2.config import OpenAIResponsesConfig
from ag2.middleware.builtin.tools.approval import ApprovalRequired


# ---- /react-native/ag2/generative-ui/tool-rendering (src/agents/agent.py)


# DUMMY (not in the docs): the docs import get_weather_impl from the showcase's
# shared `tools` package. Fixed data with the keys the docs' tool reads.
def get_weather_impl(location: str) -> dict:
    return {
        "city": location,
        "temperature": 72,
        "feels_like": 70,
        "humidity": 45,
        "wind_speed": 8,
        "conditions": "Sunny",
    }


async def get_weather(
    location: Annotated[str, Field(description="City name to get weather for")],
) -> str:
    """Get current weather for a location."""
    result = get_weather_impl(location)
    # Return a JSON string (not a dict): non-string tool returns are serialized
    # with str(), producing a Python repr (single quotes) that the frontend's
    # parseJsonResult/JSON.parse cannot parse — the weather card then renders
    # "--" placeholders. Same pattern as search_flights below.
    return json.dumps(
        {
            "city": result["city"],
            "temperature": result["temperature"],
            "feels_like": result["feels_like"],
            "humidity": result["humidity"],
            "wind_speed": result["wind_speed"],
            "conditions": result["conditions"],
        }
    )


# ---- /react-native/ag2/shared-state


@tool
def set_language(
    language: Annotated[str, Field(description="language such as english or spanish")],
    context: Context,
) -> str:
    """Update the language in shared state."""
    context.variables["language"] = language.lower()
    return f"Language set to {language}"


@tool
async def long_running_task(context: Context) -> str:
    """A long task that streams state updates as it progresses."""
    for step in range(3):
        context.variables["progress"] = step
        await context.send(
            AGUIEvent(StateSnapshotEvent(snapshot=dict(context.variables)))
        )
    return "Done"


# ---- /react-native/ag2/human-in-the-loop


@tool
def store_user_choice(
    choice: Annotated[str, Field(description="The option selected by the user")],
    context: Context,
) -> str:
    """Store the latest user choice in shared state."""
    context.variables["hitl"] = {"latest_choice": choice}
    return f"Stored choice: {choice}"


@tool(
    description="Save a city to the user's favorites. The user confirms before anything is saved.",
    middleware=[
        ApprovalRequired("Save this city to your favorites?\n{tool_arguments}", allow_always=False)
    ],
)
async def save_favorite_city(
    context: Context,
    city: Annotated[str, Field(description="The city name to save, e.g. 'Lisbon'")],
) -> list[str]:
    favorites = list(context.variables.get("favorites", []))
    if city not in favorites:
        favorites.append(city)
    context.variables["favorites"] = favorites
    return favorites


# ---- Agents, one per docs page -----------------------------------------------

# The quickstart agent (the plain agent), as the docs wrote it.
agent = Agent(
    name="support_bot",
    prompt="You help users with billing questions.",
    config=OpenAIResponsesConfig(model="gpt-5"),
)

# HARNESS: the tool-rendering page's agent. The docs' agent.py prompt isn't
# shown, so it keeps the quickstart prompt.
tool_rendering_agent = Agent(
    name="support_bot",
    prompt="You help users with billing questions.",
    config=OpenAIResponsesConfig(model="gpt-5"),
    tools=[get_weather],
)

# HARNESS: the shared-state page's agent, with that page's prompt.
shared_state_agent = Agent(
    name="support_bot",
    prompt=(
        "You are a helpful assistant for tracking language. "
        "Always respond in the current language."
    ),
    config=OpenAIResponsesConfig(model="gpt-5"),
    tools=[set_language, long_running_task],
)

# HARNESS: the human-in-the-loop page's agent: Pattern 1 (store_user_choice and
# the prompt naming the frontend tool) and Pattern 2 (save_favorite_city).
hitl_agent = Agent(
    name="support_bot",
    prompt=(
        "When you need the user to choose, call the frontend tool `offerOptions`. "
        "After it returns, call `store_user_choice` with the selected value."
    ),
    config=OpenAIResponsesConfig(model="gpt-5"),
    tools=[store_user_choice, save_favorite_city],
)

stream = AGUIStream(agent)
app = FastAPI()


@app.post("/chat")
async def run_agent(
    message: RunAgentInput,
    accept: str | None = Header(None),
) -> StreamingResponse:
    return StreamingResponse(
        stream.dispatch(message, accept=accept),
        media_type=accept or "text/event-stream",
    )


# HARNESS: the section agents, served like the docs' /chat endpoint.
tool_rendering_stream = AGUIStream(tool_rendering_agent)
shared_state_stream = AGUIStream(shared_state_agent)
hitl_stream = AGUIStream(hitl_agent)


@app.post("/tool-rendering")
async def run_tool_rendering_agent(
    message: RunAgentInput,
    accept: str | None = Header(None),
) -> StreamingResponse:
    return StreamingResponse(
        tool_rendering_stream.dispatch(message, accept=accept),
        media_type=accept or "text/event-stream",
    )


@app.post("/shared-state")
async def run_shared_state_agent(
    message: RunAgentInput,
    accept: str | None = Header(None),
) -> StreamingResponse:
    return StreamingResponse(
        shared_state_stream.dispatch(message, accept=accept),
        media_type=accept or "text/event-stream",
    )


@app.post("/human-in-the-loop")
async def run_hitl_agent(
    message: RunAgentInput,
    accept: str | None = Header(None),
) -> StreamingResponse:
    return StreamingResponse(
        hitl_stream.dispatch(message, accept=accept),
        media_type=accept or "text/event-stream",
    )
