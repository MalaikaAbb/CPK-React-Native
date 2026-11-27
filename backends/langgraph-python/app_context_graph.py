# docs.copilotkit.ai/react-native/langgraph-python/agent-app-context?impl=graph
# ("Custom graph" option) — agent.py, steps "Set up your agent state" and
# "Consume the data in your LangGraph agent".
#
# Served at /app-context-graph and registered by the runtime as
# `app-context-graph`. The ?impl=prebuilt option is merged into `default`
# (main.py). App page 7.4 switches between the two.
#
# NOT FROM THE DOCS / CHANGED (harness):
#   - `pass` for the docs' `# ... Your defined state properties` body.
#   - The graph wiring (START -> chat_node -> END, compiled with MemorySaver),
#     which the page doesn't show. It's the quickstart graph's wiring.
#   - Model: gpt-5 instead of gpt-6-luna, with reasoning_effort="none" removed.
import json

from langchain_core.runnables import RunnableConfig
from langchain_core.messages import SystemMessage
from langchain_openai import ChatOpenAI
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import END, START, StateGraph
from copilotkit import CopilotKitState  # extends MessagesState


# This is the state of the agent.
# It inherits from the CopilotKitState properties from CopilotKit.
class AgentState(CopilotKitState):
    # ... Your defined state properties
    pass


def chat_node(state: AgentState, config: RunnableConfig):
    # Extract the colleagues from CopilotKit context
    colleagues_context_item = next(
        (item for item in state["copilotkit"]["context"] if item.get("description") == "The current user's colleagues"),
        None
    )

    # The value is a JSON string, so parse it to read the fields
    colleagues = []
    if colleagues_context_item:
        colleagues = json.loads(colleagues_context_item["value"])

    # Now each entry is a dict, so colleague["name"] works
    colleague_list = ", ".join(f"{c['name']} ({c['role']})" for c in colleagues)

    # Provide the list of colleagues to the LLM
    system_message = SystemMessage(
        content=f"""You are a helpful assistant that can help emailing colleagues.
        The user's colleagues are: {colleague_list}"""
    )

    response = ChatOpenAI(model="gpt-5").invoke(
        [system_message, *state["messages"]],
        config
    )

    return {
        **state,
        "messages": response,
    }


# HARNESS: graph wiring (not on the page), the same shape as the quickstart's.
graph = StateGraph(AgentState)
graph.add_node(chat_node)
graph.add_edge(START, "chat_node")
graph.add_edge("chat_node", END)
graph = graph.compile(
    checkpointer=MemorySaver()
)
