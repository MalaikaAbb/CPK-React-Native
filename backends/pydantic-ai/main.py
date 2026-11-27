import json
from textwrap import dedent

from pydantic_ai import Agent, RunContext
from pydantic_ai.ui import StateDeps
from pydantic_ai.ui.ag_ui import AGUIAdapter
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import Response
from starlette.routing import Route

import readonly_agent
import shared_state_read_write

# ---- useInterrupt (docs: /react-native/pydantic-ai/human-in-the-loop/useInterrupt)
# The docs' src/agents/interrupt_agent.py SYSTEM_PROMPT. No backend tool:
# `schedule_meeting` is the app's frontend tool (useHumanInTheLoop on page
# 11.1), which AGUIAdapter forwards to the model.
SCHEDULE_MEETING_PROMPT = dedent("""
    You are a scheduling assistant. Whenever the user asks you to book a call
    or schedule a meeting, you MUST call the `schedule_meeting` tool. Pass a
    short `topic` describing the purpose of the meeting and, if known, an
    `attendee` describing who the meeting is with.

    The `schedule_meeting` tool is implemented on the client: it surfaces a
    time-picker UI to the user and returns the user's selection. After the
    tool returns, briefly confirm whether the meeting was scheduled and at
    what time, or note that the user cancelled.

    Do NOT ask for approval yourself — always call the tool and let the
    picker handle the decision. Keep responses short and friendly. After you
    finish executing tools, always send a brief final assistant message
    summarizing what happened so the message persists.
""").strip()

# ---- Quickstart agent (the plain agent) -------------------------------------
# HARNESS: one agent per docs section (backends/sections.ts). This is the docs'
# quickstart agent as written, with no extra-section tools, state or prompt.
# Plain sections, and sections this backend doesn't implement, use it ("/").
agent = Agent(
    'openai:gpt-5',
    instructions='Be fun!',
)


# HARNESS: the useInterrupt page's agent ("/use-interrupt"): the docs'
# interrupt_agent.py SYSTEM_PROMPT and nothing else, so the scheduling rule no
# longer reaches the plain pages.
interrupt_agent = Agent(
    'openai:gpt-5',
    system_prompt=SCHEDULE_MEETING_PROMPT,
)


# ---- Tool rendering (docs: /react-native/pydantic-ai/generative-ui/tool-rendering)
# Only the get_weather tool from the docs' showcase agent.py.
# HARNESS: on its own copy of the quickstart agent ("/tool-rendering"), so the
# tool stays off the plain pages.
tool_rendering_agent = Agent(
    'openai:gpt-5',
    instructions='Be fun!',
)


# DUMMY (not in the docs): the docs import get_weather_impl from the showcase's
# shared `tools` package. Fixed data; the app's WeatherCard reads `temperature`.
def get_weather_impl(location: str) -> dict:
    return {"location": location, "temperature": 72, "conditions": "Sunny"}


@tool_rendering_agent.tool
def get_weather(ctx: RunContext, location: str) -> str:
    """Get the weather for a given location. Ensure location is fully spelled out.

    Useful on its own for weather questions, and a great companion to
    `search_flights` — always consider checking the weather at a
    destination the user is flying to, and checking flights to any
    city whose weather the user has just asked about.
    """
    return json.dumps(get_weather_impl(location))


async def run_agent(request: Request) -> Response:
    return await AGUIAdapter.dispatch_request(request, agent=agent)


# HARNESS: the split-out section agents, served like the quickstart agent.
async def run_tool_rendering_agent(request: Request) -> Response:
    return await AGUIAdapter.dispatch_request(request, agent=tool_rendering_agent)


async def run_interrupt_agent(request: Request) -> Response:
    return await AGUIAdapter.dispatch_request(request, agent=interrupt_agent)


# ---- Shared state (docs: "Build the deps fresh on every request")
async def run_shared_state_agent(request: Request) -> Response:
    return await AGUIAdapter.dispatch_request(
        request,
        agent=shared_state_read_write.agent,
        deps=StateDeps(shared_state_read_write.SharedStateRWState()),
    )


# ---- Read-only context (docs: "Pass the entries to the agent through deps")
async def run_readonly_agent(request: Request) -> Response:
    # `dispatch_request` parses the request internally, so build the adapter in
    # two steps instead: `run_input` is what carries the frontend's entries.
    adapter = await AGUIAdapter.from_request(request, agent=readonly_agent.agent)
    deps = readonly_agent.AppContextDeps(context=adapter.run_input.context)
    return adapter.streaming_response(adapter.run_stream(deps=deps))


# HARNESS WIRING: one server, one route per docs section agent.
app = Starlette(
    routes=[
        Route("/", run_agent, methods=["POST"]),
        Route("/tool-rendering", run_tool_rendering_agent, methods=["POST"]),
        Route("/use-interrupt", run_interrupt_agent, methods=["POST"]),
        Route("/shared-state", run_shared_state_agent, methods=["POST"]),
        Route("/readonly", run_readonly_agent, methods=["POST"]),
    ]
)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
