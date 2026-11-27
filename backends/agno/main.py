# docs.copilotkit.ai/agno/quickstart (bring your own), plus the backend code of
# /react-native/agno/generative-ui/tool-based and .../tool-rendering.
# HARNESS: one agent per docs section (backends/sections.ts), each on its own
# AG-UI interface of the one AgentOS app:
#   /agui                 the quickstart agent (plain sections, and every section
#                         this backend doesn't implement)
#   /tool-based/agui      render_bar_chart (page 6.1), with the SQLite db
#   /tool-rendering/agui  get_weather (page 6.2, and headless-ui page 3.2)
# Model: gpt-5 instead of the docs' gpt-6-luna; reasoning_effort="none"
# removed (gpt-5 does not accept "none").
import json

from agno.agent import Agent
from agno.db.sqlite import SqliteDb
from agno.models.openai import OpenAIChat
from agno.os import AgentOS
from agno.os.interfaces.agui import AGUI
from agno.tools import tool


# ---- /react-native/agno/generative-ui/tool-rendering (src/agents/main.py)


# DUMMY (not in the docs): the docs import get_weather_impl from the showcase's
# shared `tools` package. Fixed data; the app's WeatherCard reads `temperature`.
def get_weather_impl(location: str) -> dict:
    return {"location": location, "temperature": 72, "conditions": "Sunny"}


@tool
def get_weather(location: str):
    """
    Get the weather for a given location. Ensure location is fully spelled out.

    Args:
        location (str): The location to get the weather for.

    Returns:
        str: Weather data as JSON.
    """
    return json.dumps(get_weather_impl(location))


# ---- /react-native/agno/generative-ui/tool-based (src/agents/chart_agent.py)
# Must match the app's useComponent registration (page 6.1): render_bar_chart
# with { title, data: [{ label, value }] }.


@tool(external_execution=True)
def render_bar_chart(title: str, data: list[dict]):
    """
    Render a bar chart in the chat.

    Call this whenever the user asks for a chart or a comparison.

    Args:
        title (str): A concise chart title.
        data (list[dict]): Items shaped `{label, value}`.
    """


# "Give the agent somewhere to store the paused run" (needs sqlalchemy).
db = SqliteDb(db_file="tmp/agno.db")


# The quickstart agent (the plain agent): no extra-section tools.
agent = Agent(
    model=OpenAIChat(id="gpt-5"),
    description="A helpful assistant that can answer questions and provide information.",
    instructions="Be helpful and friendly. Format your responses using markdown where appropriate.",
)

# HARNESS: the tool-based page's agent (the docs' chart_agent.py), built like the
# quickstart agent. The docs' SYSTEM_PROMPT is not shown, so it keeps the
# quickstart's instructions.
chart_agent = Agent(
    name="chart_agent",
    model=OpenAIChat(id="gpt-5"),
    description="A helpful assistant that can answer questions and provide information.",
    instructions="Be helpful and friendly. Format your responses using markdown where appropriate.",
    db=db,
    tools=[render_bar_chart],
)

# HARNESS: the tool-rendering page's agent, built like the quickstart agent.
tool_rendering_agent = Agent(
    name="tool_rendering_agent",
    model=OpenAIChat(id="gpt-5"),
    description="A helpful assistant that can answer questions and provide information.",
    instructions="Be helpful and friendly. Format your responses using markdown where appropriate.",
    tools=[get_weather],
)

agent_os = AgentOS(
    agents=[agent, chart_agent, tool_rendering_agent],
    interfaces=[
        AGUI(agent=agent),
        # HARNESS: one AG-UI interface per section agent, under its own prefix.
        AGUI(agent=chart_agent, prefix="/tool-based"),
        AGUI(agent=tool_rendering_agent, prefix="/tool-rendering"),
    ],
)
app = agent_os.get_app()

if __name__ == "__main__":
    agent_os.serve(app="main:app", port=8000, reload=True)
