# docs.copilotkit.ai/deepagents/quickstart — Python, FastAPI tab, plus the
# Python backend code of /react-native/deepagents/generative-ui/tool-rendering,
# .../shared-state and .../shared-state/streaming.
# HARNESS: the docs show one agent per page, and so does this file. Each Deep
# Agent is on its own path of this one FastAPI app (:8123); the runtime
# (runtime.ts) picks the path from the docs section in the app's URL:
#   /                quickstart agent (plain sections, and every section this
#                    backend doesn't implement): get_weather (sunny), the
#                    quickstart prompt
#   /tool-rendering  generative-ui/tool-rendering: get_weather (70 degrees); the
#                    runtime also routes headless-ui (page 3.2) here
#   /shared-state    shared-state: `language` state + its prompt
#   /streaming       shared-state/streaming: `searches` + report_research_progress,
#                    plus the harness `document` + write_document (page 9.3)
# create_deep_agent adds its built-in todo/filesystem tools and prompt to every
# agent, as in the docs.
# Model: gpt-5 instead of the docs' gpt-6-luna; reasoning_effort="none" removed
# (gpt-5 does not accept "none").
from typing import Any, Literal, NotRequired, TypedDict

from ag_ui_langgraph import add_langgraph_fastapi_endpoint
from copilotkit import (
    CopilotKitMiddleware,
    CopilotKitState,
    LangGraphAGUIAgent,
    StateItem,
    StateStreamingMiddleware,
)
from deepagents import create_deep_agent
from fastapi import FastAPI
from langchain.agents.middleware import AgentMiddleware
from langchain.messages import ToolMessage
from langchain.tools import ToolRuntime, tool
from langchain_openai import ChatOpenAI
from langgraph.checkpoint.memory import MemorySaver
from langgraph.types import Command

app = FastAPI()


# ---- /deepagents/quickstart (FastAPI tab): the plain agent
# HARNESS: the Python name is `quickstart_get_weather` so the tool-rendering
# page's `get_weather` can sit in the same file; the tool is still called
# "get_weather".


@tool("get_weather")
def quickstart_get_weather(location: str):
    """Get weather for a location"""
    return f"The weather in {location} is sunny."


agent = create_deep_agent(
    model="openai:gpt-5",
    tools=[quickstart_get_weather],
    middleware=[CopilotKitMiddleware()],  # for frontend tools and context
    system_prompt="You are a helpful research assistant.",
    checkpointer=MemorySaver()
)


# ---- /react-native/deepagents/generative-ui/tool-rendering


@tool
def get_weather(location: str):
    """
    Get the weather for a given location.
    """
    return f"The weather for {location} is 70 degrees."


tool_rendering_agent = create_deep_agent(
    model=ChatOpenAI(model="gpt-5"),
    tools=[get_weather],
    # HARNESS: the page shows no middleware or checkpointer. These are the
    # quickstart's: frontend tools and context, and the FastAPI endpoint's
    # checkpointer.
    middleware=[CopilotKitMiddleware()],
    system_prompt="You are a helpful assistant.",
    checkpointer=MemorySaver(),
)


# ---- /react-native/deepagents/shared-state
# The docs name this class AgentState; renamed so it can sit next to the
# streaming page's AgentState.


class LanguageAgentState(CopilotKitState):
    language: NotRequired[Literal["english", "spanish"]]


class LanguageStateMiddleware(AgentMiddleware[LanguageAgentState, Any]):
    state_schema = LanguageAgentState


shared_state_agent = create_deep_agent(
    model=ChatOpenAI(model="gpt-5"),
    middleware=[
        LanguageStateMiddleware(),
        CopilotKitMiddleware(expose_state=["language"]),
    ],
    system_prompt=(
        "You are a helpful assistant. "
        "Current agent state contains language. Always answer in that language."
    ),
    checkpointer=MemorySaver(),  # HARNESS: the FastAPI endpoint needs one
)


# ---- /react-native/deepagents/shared-state/streaming
# The docs name this class AgentState too; renamed as above.


class Search(TypedDict):
    query: str
    done: bool


class SearchesAgentState(CopilotKitState):
    searches: list[Search]


class SearchesStateMiddleware(AgentMiddleware[SearchesAgentState, Any, Any]):
    state_schema = SearchesAgentState


@tool
def report_research_progress(
    searches: list[Search],
    runtime: ToolRuntime[None, SearchesAgentState],
) -> Command:
    """Report the current research tasks and completion status."""
    return Command(
        update={
            "searches": searches,
            "messages": [
                ToolMessage(
                    content="Research progress saved.",
                    tool_call_id=runtime.tool_call_id,
                )
            ],
        }
    )


# HARNESS ADDITION (not a docs snippet): a `document` key streamed from
# write_document's `document` argument, so the app's page 9.3 (DocumentView,
# which renders state.document) works on this backend. Same pattern as the
# docs' searches mapping above; the docs' notes on this page use
# `write_document.document` as the example mapping.


class DocumentAgentState(CopilotKitState):
    document: str


class DocumentStateMiddleware(AgentMiddleware[DocumentAgentState, Any, Any]):
    state_schema = DocumentAgentState


@tool
def write_document(
    document: str,
    runtime: ToolRuntime[None, DocumentAgentState],
) -> Command:
    """Write a document for the user. Always call this tool when the user asks
    you to write, draft, or revise any text, with the full text."""
    return Command(
        update={
            "document": document,
            "messages": [
                ToolMessage(
                    content="Document saved.",
                    tool_call_id=runtime.tool_call_id,
                )
            ],
        }
    )


streaming_agent = create_deep_agent(
    model=ChatOpenAI(model="gpt-5"),
    # HARNESS: + write_document (page 9.3)
    tools=[report_research_progress, write_document],
    middleware=[
        SearchesStateMiddleware(),
        DocumentStateMiddleware(),  # HARNESS
        CopilotKitMiddleware(),
        StateStreamingMiddleware(
            StateItem(
                state_key="searches",
                tool="report_research_progress",
                tool_argument="searches",
            ),
            # HARNESS: stream write_document's `document` into state.document.
            StateItem(
                state_key="document",
                tool="write_document",
                tool_argument="document",
            ),
        ),
    ],
    system_prompt=(
        "You are a research assistant. Use report_research_progress "
        "to show each task and mark it done when complete."
        # HARNESS: one line for write_document.
        " When the user asks you to write, draft, or revise any text, call "
        "write_document with the full text instead of replying with it."
    ),
    checkpointer=MemorySaver(),  # HARNESS: the FastAPI endpoint needs one
)

add_langgraph_fastapi_endpoint(
    app=app,
    agent=LangGraphAGUIAgent(
        name="sample_agent",
        description="An example agent to use as a starting point for your own agent.",
        graph=agent,
    ),
    path="/",
)

# HARNESS: one path per docs page's agent, on the same app.
for path, name, description, graph in [
    ("/tool-rendering", "tool_rendering_agent", "get_weather (tool rendering).", tool_rendering_agent),
    ("/shared-state", "shared_state_agent", "Answers in state.language (shared state).", shared_state_agent),
    ("/streaming", "streaming_agent", "Streams searches and document into state.", streaming_agent),
]:
    add_langgraph_fastapi_endpoint(
        app=app,
        agent=LangGraphAGUIAgent(name=name, description=description, graph=graph),
        path=path,
    )


def main():
    """Run the uvicorn server."""
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8123,
        reload=True,
    )


if __name__ == "__main__":
    main()
