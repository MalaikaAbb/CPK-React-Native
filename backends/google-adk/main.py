# docs.copilotkit.ai/google-adk/quickstart (bring your own)
#
# Extra sections, each on its own agent and path (HARNESS, see below):
#   - /react-native/google-adk/generative-ui/tool-rendering  -> get_weather
#   - /react-native/google-adk/shared-state/streaming        -> write_document,
#       AGUIToolset, SHARED_STATE_STREAMING_PREDICT_STATE, predict_state and
#       streaming_function_call_arguments on ADKAgent
#   - /react-native/google-adk/agent-app-context             -> render_context,
#       build_instruction (an InstructionProvider instead of a string)
#
# NOT FROM THE DOCS / CHANGED (harness):
#   - One agent per docs section, each mounted at its own path on this one
#     FastAPI app: the plain quickstart agent at /, and /tool-rendering,
#     /streaming (the docs' SharedStateStreamingAgent) and /agent-app-context
#     (the docs' colleagues_agent). runtime.ts picks the path from the page's
#     docs section (backends/sections.ts). Before, all of them were merged into
#     the quickstart agent, so every page was told to put text into
#     write_document and to answer only about the page's colleagues.
#   - AGUIToolset() on every agent, so the app's frontend tools reach the
#     model (ADKAgent only declares them where the agent has one).
#   - Model: the quickstart's, in place of the streaming page's undefined
#     `get_model()` (from `agents.shared_chat`, not shown on the page).
#   - Left out: `after_model_callback=stop_on_terminal_text`. The page imports
#     it from `agents.shared_chat` and only links its source on GitHub.
#   - Left out: the "Or read it inside a tool" `find_colleague` (its body is
#     elided as `# ...` on the page), and the unused `random` imports.
import json

from fastapi import FastAPI
from ag_ui_adk import ADKAgent, AGUIToolset, CONTEXT_STATE_KEY, add_adk_fastapi_endpoint
from ag_ui_adk.config import PredictStateMapping
from google.adk.agents import LlmAgent
from google.adk.agents.readonly_context import ReadonlyContext
from google.adk.tools import ToolContext


# --- /react-native/google-adk/generative-ui/tool-rendering ------------------
# src/agents/tool_rendering_common.py
def get_weather(tool_context: ToolContext, location: str) -> dict:
    """Get the current weather for a given location."""
    return {
        "city": location,
        "temperature": 68,
        "humidity": 55,
        "wind_speed": 10,
        "conditions": "Sunny",
    }


# --- /react-native/google-adk/shared-state/streaming -------------------------
# shared_state_streaming_agent.py
def write_document(tool_context: ToolContext, document: str) -> dict:
    """Write a document into shared state.

    Whenever the user asks you to write or draft anything (essay, poem,
    email, summary, etc.), call this tool with the full content as a
    single string. The UI renders state["document"] live as you type.

    Argument name `document` mirrors langgraph-python's `write_document`
    signature so the shared D5 fixture (`tool_argument="document"`) and
    the LGP-aligned PredictStateMapping below stay in lock-step.
    """
    tool_context.state["document"] = document
    return {"status": "ok", "length": len(document)}


_INSTRUCTION = (
    "You are a collaborative writing assistant. Whenever the user asks "
    "you to write, draft, or revise any piece of text, ALWAYS call the "
    "`write_document` tool with the full content as a single string. "
    "Never paste the document into a chat message directly — the document "
    "belongs in shared state and the UI renders it live as you type."
)


SHARED_STATE_STREAMING_PREDICT_STATE = [
    PredictStateMapping(
        state_key="document",
        tool="write_document",
        tool_argument="document",
        emit_confirm_tool=False,
        stream_tool_call=True,
    ),
]


# --- /react-native/google-adk/agent-app-context ------------------------------
# agent.py
BASE_INSTRUCTION = """You are a helpful assistant that can help emailing colleagues.

Answer only about the colleagues the page below sent you. If that list is empty, say the
page sent no colleagues. If it holds colleagues but none of them match what the user asked
about, say so and name the ones the page did send. Never invent a colleague."""


def render_context(state) -> str:
    """Turn the entries the frontend sent into prompt text."""
    entries = state.get(CONTEXT_STATE_KEY) or []
    if not entries:
        return "The page sent no context entries."

    blocks = []
    for entry in entries:
        description = entry.get("description", "(no description)")
        value = entry.get("value", "")
        # `value` arrives already JSON-encoded as a string. Anything else is encoded
        # here so a dict never reaches the prompt as a Python repr.
        if not isinstance(value, str):
            value = json.dumps(value, ensure_ascii=False)
        blocks.append(f"### {description}\n{value}")
    return "\n\n".join(blocks)


# An InstructionProvider, not a string.
def build_instruction(ctx: ReadonlyContext) -> str:
    return f"{BASE_INSTRUCTION}\n\n## Context from the page\n\n{render_context(ctx.state)}\n"


# --- Agents ------------------------------------------------------------------
# HARNESS: one ADKAgent per docs section, each at its own path (see header).
MODEL = "gemini-3.8-flash"  # the quickstart's


def _serve(agent: LlmAgent, **kwargs) -> ADKAgent:
    return ADKAgent(
        adk_agent=agent,
        app_name="demo_app",
        user_id="demo_user",
        session_timeout_seconds=3600,
        use_in_memory_services=True,
        **kwargs,
    )


# The quickstart agent: the plain agent for every page without backend tools
# (and for the sections this backend doesn't implement).
agent = LlmAgent(
    name="assistant",
    model=MODEL,
    instruction="Be helpful and fun!",
    tools=[AGUIToolset()],  # HARNESS: the app's frontend tools
)

# generative-ui/tool-rendering (the docs don't show its instruction).
tool_rendering_agent = LlmAgent(
    name="assistant",
    model=MODEL,
    instruction="Be helpful and fun!",
    tools=[get_weather, AGUIToolset()],
)

# shared-state/streaming: the docs' SharedStateStreamingAgent.
shared_state_streaming_agent = LlmAgent(
    name="SharedStateStreamingAgent",
    model=MODEL,
    instruction=_INSTRUCTION,
    tools=[write_document, AGUIToolset()],
)

# agent-app-context: the docs' colleagues_agent.
colleagues_agent = LlmAgent(
    name="colleagues_agent",
    model=MODEL,
    instruction=build_instruction,  # a provider, not a string
    tools=[AGUIToolset()],
)

app = FastAPI()
add_adk_fastapi_endpoint(app, _serve(agent), path="/")
add_adk_fastapi_endpoint(app, _serve(tool_rendering_agent), path="/tool-rendering")
add_adk_fastapi_endpoint(
    app,
    _serve(
        shared_state_streaming_agent,
        # streaming: src/agent_server.py
        predict_state=SHARED_STATE_STREAMING_PREDICT_STATE,
        streaming_function_call_arguments=True,
    ),
    path="/streaming",
)
add_adk_fastapi_endpoint(app, _serve(colleagues_agent), path="/agent-app-context")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="localhost", port=8000)
