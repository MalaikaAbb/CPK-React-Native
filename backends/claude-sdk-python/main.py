import json
import logging
import os
from collections.abc import AsyncIterator
from typing import Any

from ag_ui.core import EventType, RunAgentInput, RunErrorEvent, StateSnapshotEvent
from ag_ui.encoder import EventEncoder
from ag_ui_claude_sdk import ClaudeAgentAdapter
from claude_agent_sdk import create_sdk_mcp_server, tool as sdk_tool
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.responses import StreamingResponse

from tools import (
    GET_WEATHER_TOOL,
    SCHEDULE_MEETING_PROMPT,
    SET_NOTES_TOOL,
    SYSTEM_PROMPT,
    WRITE_DOCUMENT_TOOL_SCHEMA,
    _partial_json_string_property,
    get_weather,
)

load_dotenv()


# ---- Backend tools on an in-process MCP server (minimal version of the docs'
# claude_agent_sdk_adapter.py: same schemas, an MCP server, allowed_tools).
# HARNESS: each section's adapter gets its own server with only its tools.
# set_notes / write_document only acknowledge; their state writes happen in the
# event stream below, like the adapter's own ag_ui_update_state stub.

COPILOTKIT_MCP_SERVER_NAME = "copilotkit"
COPILOTKIT_TOOL_PREFIX = f"mcp__{COPILOTKIT_MCP_SERVER_NAME}__"


def _text(value: str) -> dict[str, Any]:
    return {"content": [{"type": "text", "text": value}]}


@sdk_tool(GET_WEATHER_TOOL["name"], GET_WEATHER_TOOL["description"], GET_WEATHER_TOOL["input_schema"])
async def get_weather_tool(args: dict[str, Any]):
    return _text(json.dumps(get_weather(args.get("location", ""))))


@sdk_tool(SET_NOTES_TOOL["name"], SET_NOTES_TOOL["description"], SET_NOTES_TOOL["input_schema"])
async def set_notes_tool(args: dict[str, Any]):
    notes = args.get("notes") or []
    return _text(json.dumps({"status": "ok", "count": len(notes)}))


@sdk_tool(
    WRITE_DOCUMENT_TOOL_SCHEMA["name"],
    WRITE_DOCUMENT_TOOL_SCHEMA["description"],
    WRITE_DOCUMENT_TOOL_SCHEMA["input_schema"],
)
async def write_document_tool(args: dict[str, Any]):
    return _text("Document written to shared state.")


app = FastAPI(title="Claude Agent SDK Agent")
logger = logging.getLogger("claude_agent")

QUICKSTART_PROMPT = "You are a helpful assistant embedded in a CopilotKit app."


# HARNESS: one adapter per docs section, each with only that page's tools and
# prompt, served at its own path below (runtime.ts picks the path from the
# page's docs section, through backends/sections.ts). Before, every tool and
# prompt was merged into one adapter, so e.g. the markdown page's Claude was
# told to put text into write_document.
def make_adapter(system_prompt: str, tools: list[tuple[dict[str, Any], Any]]) -> ClaudeAgentAdapter:
    """A ClaudeAgentAdapter with ``tools`` ((schema, sdk tool) pairs) on its own MCP server."""
    # Build the adapter once, at module scope. ClaudeAgentAdapter is a
    # long-lived singleton that caches a worker (and its Claude SDK
    # subprocess) per thread; constructing it per request would leak those
    # workers and their subprocesses.
    options: dict[str, Any] = {
        "model": os.getenv("ANTHROPIC_MODEL", "claude-haiku-5-5"),
        "system_prompt": system_prompt,
        "tools": [],
        "permission_mode": "dontAsk",
        "max_turns": 10,
    }
    if tools:
        options["mcp_servers"] = {
            COPILOTKIT_MCP_SERVER_NAME: create_sdk_mcp_server(
                COPILOTKIT_MCP_SERVER_NAME,
                "1.0.0",
                tools=[sdk for _, sdk in tools],
            )
        }
        options["allowed_tools"] = [
            f"{COPILOTKIT_TOOL_PREFIX}{schema['name']}" for schema, _ in tools
        ]
    return ClaudeAgentAdapter(name="claude_agent", options=options)


# Quickstart: the plain agent. Serves every page without backend tools
# (quickstart, prebuilt components, markdown, headless UI, attachments,
# frontend tools, governed actions' tool-call half) and the sections this
# backend doesn't implement. Frontend tools are forwarded by the adapter.
adapter = make_adapter(QUICKSTART_PROMPT, [])

# generative-ui/tool-rendering: get_weather.
tool_rendering_adapter = make_adapter(QUICKSTART_PROMPT, [(GET_WEATHER_TOOL, get_weather_tool)])

# shared-state: the docs' SYSTEM_PROMPT and set_notes.
shared_state_adapter = make_adapter(SYSTEM_PROMPT, [(SET_NOTES_TOOL, set_notes_tool)])

# shared-state/streaming: write_document.
streaming_adapter = make_adapter(
    QUICKSTART_PROMPT
    # HARNESS ADDITION: the docs' streaming backend shows no prompt.
    + "\n\nWhen the user asks you to write or draft a document, poem, "
    "email or other text, call the ``write_document`` tool with the "
    "full text, then reply with one short sentence.",
    [(WRITE_DOCUMENT_TOOL_SCHEMA, write_document_tool)],
)

# human-in-the-loop/useInterrupt (page 11.1, the docs' MeetingChat): the docs'
# interrupt_agent.py SYSTEM_PROMPT. `schedule_meeting` is the app's frontend
# tool, which the adapter forwards, so there are no backend tools.
use_interrupt_adapter = make_adapter(SCHEDULE_MEETING_PROMPT, [])


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


def run_with(adapter: ClaudeAgentAdapter):
    """The AG-UI endpoint for ``adapter``. HARNESS: shared by every section's path."""

    async def run_agent(input_data: RunAgentInput) -> StreamingResponse:
        return _run(adapter, input_data)

    return run_agent


app.post("/")(run_with(adapter))
app.post("/tool-rendering")(run_with(tool_rendering_adapter))
app.post("/shared-state")(run_with(shared_state_adapter))
app.post("/streaming")(run_with(streaming_adapter))
app.post("/use-interrupt")(run_with(use_interrupt_adapter))


def _run(adapter: ClaudeAgentAdapter, input_data: RunAgentInput) -> StreamingResponse:
    encoder = EventEncoder()

    # Shared state for this run: the UI's state, plus what the tools write.
    state: dict[str, Any] = dict(input_data.state) if isinstance(input_data.state, dict) else {}
    tool_names: dict[str, str] = {}
    tool_args: dict[str, str] = {}
    last_streamed_document = state.get("document")

    def encode(event: Any) -> str:
        # The adapter strips only its own `mcp__ag_ui__` prefix; strip ours so
        # the app sees `get_weather` (matching useRenderTool("get_weather")).
        return encoder.encode(event).replace(COPILOTKIT_TOOL_PREFIX, "")

    def snapshot() -> str:
        return encode(StateSnapshotEvent(type=EventType.STATE_SNAPSHOT, snapshot=state))

    async def event_stream() -> AsyncIterator[str]:
        nonlocal last_streamed_document
        try:
            async for event in adapter.run(input_data):
                yield encode(event)

                if event.type == EventType.TOOL_CALL_START:
                    tool_names[event.tool_call_id] = event.tool_call_name.removeprefix(
                        COPILOTKIT_TOOL_PREFIX
                    )
                    tool_args[event.tool_call_id] = ""
                elif event.type == EventType.TOOL_CALL_ARGS:
                    tool_args[event.tool_call_id] = tool_args.get(event.tool_call_id, "") + event.delta
                    # Streaming docs: copy the growing `document` argument into
                    # shared state while Claude writes it.
                    if tool_names.get(event.tool_call_id) == "write_document":
                        streamed_document = _partial_json_string_property(
                            tool_args[event.tool_call_id], "document"
                        )
                        if streamed_document is not None and streamed_document != last_streamed_document:
                            state["document"] = streamed_document
                            last_streamed_document = streamed_document
                            yield snapshot()
                elif event.type == EventType.TOOL_CALL_END:
                    # Shared-state docs: set_notes replaces the notes array.
                    if tool_names.get(event.tool_call_id) == "set_notes":
                        try:
                            notes = json.loads(tool_args.get(event.tool_call_id) or "{}").get("notes") or []
                        except json.JSONDecodeError:
                            notes = None
                        if isinstance(notes, list):
                            state["notes"] = [str(n) for n in notes]
                            yield snapshot()
        except Exception as error:
            # Agent and streaming failures become a graceful RUN_ERROR,
            # with the full detail logged server-side.
            logger.exception("Claude agent run failed")
            yield encoder.encode(
                RunErrorEvent(
                    type=EventType.RUN_ERROR,
                    message=str(error),
                )
            )

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
