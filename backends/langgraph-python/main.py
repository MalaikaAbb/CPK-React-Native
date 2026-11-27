# docs.copilotkit.ai/langgraph-python/quickstart (bring your own) — Python, FastAPI tab.
# Model: gpt-5 instead of the docs' gpt-6-luna; reasoning_effort="none" removed
# (gpt-5 does not accept "none").
#
# The plain agent (`graph`, at "/") is the docs' create_agent server from
# /react-native/langgraph-python/agent-app-context?impl=prebuilt ("Serve the
# agent with FastAPI"): no backend tools, CopilotKitMiddleware, the prompt
# "You are a helpful assistant." It replaces the quickstart's single-node
# `mock_llm` graph (same prompt), because the app's frontend tools and context
# reach the model only through CopilotKitMiddleware, which needs create_agent.
#
# HARNESS: one agent per docs section, each on its own path of this one FastAPI
# app (:8123). The runtime (runtime.ts) picks the path from the section in the
# app's URL. Each agent has only its own page's tools, state, middleware and
# prompt:
#   /                   plain: quickstart and the other plain sections, plus
#                       agent-app-context?impl=prebuilt (the same code) and
#                       every section this backend doesn't implement
#   /tool-rendering     generative-ui/tool-rendering   -> get_weather (the runtime
#                       also routes headless-ui, page 3.2, here)
#   /streaming          shared-state/streaming         -> AgentState (document),
#                                                         write_document,
#                                                         StateStreamingMiddleware,
#                                                         its prompt
#   /agent-readonly     shared-state/agent-readonly    -> its system prompt
#                                                         (CopilotKitMiddleware adds
#                                                         the context entries)
#   /governed-actions   human-in-the-loop/governed-actions -> send_email
#                                                         (interrupt() approval)
#   /guardrails         guardrails -> InputFirewall, OutputFirewall, ToolFirewall
#                                     (guardrails.py), PIIMiddleware x3
#   /interrupt          human-in-the-loop/useInterrupt + headless (interrupt_agent.py)
#   /app-context-graph  agent-app-context?impl=graph (app_context_graph.py)
# generative-ui/state-rendering is CopilotKitMiddleware only, i.e. the plain
# agent (see below).
#
# NOT FROM THE DOCS / CHANGED (harness):
#   - The tool-rendering, governed-actions and guardrails pages show their
#     tools / middleware but no complete create_agent call (or `tools=[...]`).
#     Their agents are the prebuilt page's create_agent with those pieces, and
#     its prompt "You are a helpful assistant."
#   - Every agent gets MemorySaver: the FastAPI endpoint needs a checkpointer
#     (the prebuilt page: "Without one, ag-ui-langgraph raises ValueError").
#   - The streaming agent's state_schema is the streaming page's AgentState.
#     CopilotKitMiddleware adds the `copilotkit` keys itself.
#   - `deliver_email`: a minimal stand-in. The docs leave it to
#     "your own email client".
#   - Not integrated: state-rendering's `set_notes`, `PreferencesInjectorMiddleware`
#     and `AgentState` (used, never shown), and its prompt, which depends on
#     them. Tool-rendering's concierge SYSTEM_PROMPT and unused imports (the
#     page builds no agent with them). The pages' custom-graph alternatives
#     with elided bodies (`# ...`): state-rendering's `language` node,
#     streaming's `copilotkit_customize_config` node and its emit loop, and
#     useInterrupt's `agent_node`.
import hashlib
import json
import uuid

from dotenv import load_dotenv
from ag_ui_langgraph import add_langgraph_fastapi_endpoint
from copilotkit import (
    CopilotKitMiddleware,
    CopilotKitState,
    LangGraphAGUIAgent,
    StateItem,
    StateStreamingMiddleware,
)
from fastapi import FastAPI
from langchain.agents import AgentState as BaseAgentState, create_agent
from langchain.agents.middleware import PIIMiddleware
from langchain.tools import ToolRuntime, tool
from langchain_core.messages import ToolMessage
from langchain_openai import ChatOpenAI
from langgraph.checkpoint.memory import MemorySaver
from langgraph.types import Command, interrupt
import uvicorn

from guardrails import InputFirewall, OutputFirewall, ToolFirewall
import app_context_graph
import interrupt_agent

load_dotenv()


# --- generative-ui/tool-rendering: src/agents/tool_rendering_agent.py -------
@tool
def get_weather(location: str) -> dict:
    """Get the current weather for a given location."""
    return {
        "city": location,
        "temperature": 68,
        "humidity": 55,
        "wind_speed": 10,
        "conditions": "Sunny",
    }


# --- shared-state/streaming: shared_state_streaming.py ----------------------
class AgentState(BaseAgentState):
    """Shared state. `document` is streamed token-by-token."""

    document: str


@tool
def write_document(document: str, runtime: ToolRuntime) -> Command:
    """Write a document for the user.

    Always call this tool when the user asks you to write or draft
    something of any length (an essay, poem, email, summary, etc.).
    The `document` argument is streamed *per token* into shared agent
    state under the `document` key, so the UI can render it as it is
    generated.
    """
    return Command(
        update={
            "document": document,
            "messages": [
                ToolMessage(
                    content="Document written to shared state.",
                    name="write_document",
                    id=str(uuid.uuid4()),
                    tool_call_id=runtime.tool_call_id,
                )
            ],
        }
    )


# --- human-in-the-loop/governed-actions: agent.py ---------------------------
# HARNESS STAND-IN (not from the docs): "your own email client". It only logs.
def deliver_email(to: str, subject: str, body: str) -> None:
    print(f"[harness deliver_email stand-in] to={to!r} subject={subject!r} body={body!r}")


@tool
def send_email(to: str, subject: str, body: str) -> str:
    """Send an email. The user must approve it first."""
    arguments = {"to": to, "subject": subject, "body": body}
    action = {
        # Derive the id from the arguments: LangGraph runs the tool again on resume.
        "id": hashlib.sha256(json.dumps(arguments, sort_keys=True).encode()).hexdigest()[:16],
        "summary": f"Send an email to {to}",
        "tool": "send_email",
        "reference": "policy:outbound-email",
        "verdict": "require_approval",
        "arguments": arguments,
    }

    response = interrupt({"action": action})

    if (
        isinstance(response, dict)
        and response.get("approved")
        and response.get("actionId") == action["id"]
        and response.get("reference") == action["reference"]
    ):
        deliver_email(to, subject, body)  # your own email client
        return f"Email sent to {to}."

    return "The user did not approve this action. The email was not sent."


# --- Plain agent: agent-app-context?impl=prebuilt (quickstart prompt) -------
graph = create_agent(
    model=ChatOpenAI(model="gpt-5"),
    tools=[],  # Backend tools go here
    middleware=[CopilotKitMiddleware()],
    system_prompt="You are a helpful assistant.",
    state_schema=CopilotKitState,
    checkpointer=MemorySaver(),
)


# --- HARNESS: generative-ui/tool-rendering agent ------------------------------
tool_rendering_graph = create_agent(
    model=ChatOpenAI(model="gpt-5"),
    tools=[get_weather],
    middleware=[CopilotKitMiddleware()],
    system_prompt="You are a helpful assistant.",
    checkpointer=MemorySaver(),
)


# --- shared-state/streaming: shared_state_streaming.py ----------------------
streaming_graph = create_agent(
    model=ChatOpenAI(model="gpt-5"),
    tools=[write_document],
    middleware=[
        CopilotKitMiddleware(),
        # Forward every token of write_document's `document` argument
        # straight into state["document"] while the tool call is still
        # streaming. Without this, `document` would only update once
        # the tool call completes.
        #
        # NOTE: the frontend `usePredictStateSubscription` hook indexes
        # the (partial-JSON-parsed) tool args by `state_key`, so the
        # tool's argument name MUST match `state_key` ("document") for
        # per-token deltas to land in `state.document`.
        StateStreamingMiddleware(
            StateItem(
                state_key="document",
                tool="write_document",
                tool_argument="document",
            )
        ),
    ],
    state_schema=AgentState,
    system_prompt=(
        "You are a collaborative writing assistant. Whenever the user asks "
        "you to write, draft, or revise any piece of text, ALWAYS call the "
        "`write_document` tool with the full content as a single string in "
        "the `document` argument. Never paste the document into a chat "
        "message directly — the document belongs in shared state and the "
        "UI renders it live as you type."
    ),
    checkpointer=MemorySaver(),  # HARNESS: the FastAPI endpoint needs one
)


# --- shared-state/agent-readonly: readonly_state_agent_context.py -----------
readonly_graph = create_agent(
    model=ChatOpenAI(model="gpt-5"),
    tools=[],
    middleware=[CopilotKitMiddleware()],
    system_prompt=(
        "You are a helpful, concise assistant. The frontend may provide "
        "read-only context about the user (e.g. name, timezone, recent "
        "activity) via the `useAgentContext` hook. Always consult that "
        "context when it is relevant — address the user by name if known, "
        "respect their timezone when mentioning times, and reference "
        "recent activity when it helps you answer. Keep responses short."
    ),
    checkpointer=MemorySaver(),  # HARNESS: the FastAPI endpoint needs one
)


# --- HARNESS: human-in-the-loop/governed-actions agent ------------------------
governed_actions_graph = create_agent(
    model=ChatOpenAI(model="gpt-5"),
    tools=[send_email],
    middleware=[CopilotKitMiddleware()],
    system_prompt="You are a helpful assistant.",
    checkpointer=MemorySaver(),  # also lets the interrupt resume
)


# --- guardrails: agent.py (tools=[...] left empty: the page defines none) -----
guardrails_graph = create_agent(
    model=ChatOpenAI(model="gpt-5"),
    tools=[],
    middleware=[
        # guardrails: "Ordering against CopilotKitMiddleware" — guardrails first.
        InputFirewall(),        # outermost: screens before anything else runs
        OutputFirewall(),       # sees the final response last
        ToolFirewall(),
        # guardrails: "Start with the built-in PII middleware"
        # Redact emails the user sends in.
        PIIMiddleware("email", strategy="redact"),
        # Mask card numbers wherever they appear, including in tool results.
        PIIMiddleware(
            "credit_card",
            strategy="mask",
            apply_to_output=True,
            apply_to_tool_results=True,
        ),
        # Refuse outright if an API key shows up.
        PIIMiddleware("api_key", detector=r"sk-[a-zA-Z0-9]{32}", strategy="block"),
        CopilotKitMiddleware(), # innermost: frontend tools, state exposure
    ],
    system_prompt="You are a helpful assistant.",  # HARNESS: the page sets none
    checkpointer=MemorySaver(),  # HARNESS: the FastAPI endpoint needs one
)

app = FastAPI()

add_langgraph_fastapi_endpoint(
  app=app,
  agent=LangGraphAGUIAgent(
    name="sample_agent",
    description="An example agent to use as a starting point for your own agent.",
    graph=graph,
  ),
  path="/",
)

# HARNESS: one path per section agent, on the same app.
for _path, _name, _description, _graph in [
  ("/tool-rendering", "tool_rendering_agent", "The tool-rendering get_weather agent.", tool_rendering_graph),
  ("/streaming", "shared_state_streaming_agent", "Streams write_document into state.document.", streaming_graph),
  ("/agent-readonly", "readonly_state_agent", "Reads the app's read-only context.", readonly_graph),
  ("/governed-actions", "governed_actions_agent", "send_email behind an approval interrupt.", governed_actions_graph),
  ("/guardrails", "guardrails_agent", "PII middleware and firewalls before CopilotKitMiddleware.", guardrails_graph),
]:
  add_langgraph_fastapi_endpoint(
    app=app,
    agent=LangGraphAGUIAgent(name=_name, description=_description, graph=_graph),
    path=_path,
  )

# HARNESS: the separate graphs, each on its own path.
add_langgraph_fastapi_endpoint(
  app=app,
  agent=LangGraphAGUIAgent(
    name="interrupt_agent",
    description="The useInterrupt schedule_meeting agent.",
    graph=interrupt_agent.graph,
  ),
  path="/interrupt",
)

add_langgraph_fastapi_endpoint(
  app=app,
  agent=LangGraphAGUIAgent(
    name="app_context_graph",
    description="An agent that reads context from the app (custom graph).",
    graph=app_context_graph.graph,
  ),
  path="/app-context-graph",
)


def main():
  """Run the uvicorn server."""
  uvicorn.run(
    "main:app",
    host="0.0.0.0",
    port=8123,
    reload=True,
  )


if __name__ == "__main__":
  main()
