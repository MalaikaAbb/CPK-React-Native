#file path: ag-ui/integrations/agent-spec/python/ag_ui_agentspec/main.py
import os
from pyagentspec.agent import Agent
from pyagentspec.llms import OpenAiCompatibleConfig
from pyagentspec.property import Property, StringProperty
from pyagentspec.tools import ClientTool, ServerTool
from pyagentspec.serialization import AgentSpecSerializer
from fastapi import FastAPI
from ag_ui_agentspec.agent import AgentSpecAgent
from ag_ui_agentspec.endpoint import add_agentspec_fastapi_endpoint
import uvicorn

weather_tool = ServerTool( # ServerTool are backend tools in Agent Spec
    name="get_weather",
    description="Get the weather for a given location.",
    inputs=[StringProperty(title="location", description="The location to get the weather forecast. Must be a city/town name.")],
    outputs=[StringProperty(title="weather_result")],
)

# Human-in-the-loop tools: declared here, rendered by the app (useHumanInTheLoop).
offer_options_tool = ClientTool(
    name="offerOptions",
    description="Give the user a choice between two options and have them select one.",
    inputs=[
        Property(title="option_1", json_schema={"title": "option_1", "type": "string"}),
        Property(title="option_2", json_schema={"title": "option_2", "type": "string"}),
    ],
)

# Not in the docs: mirrors useMeetingApproval's schedule_meeting tool.
schedule_meeting_tool = ClientTool(
    name="schedule_meeting",
    description="Ask the user to pick a meeting time.",
    inputs=[
        Property(title="topic", json_schema={"title": "topic", "type": "string"}),
        Property(title="attendee", json_schema={"title": "attendee", "type": "string"}),
    ],
)

agentspec_agent = Agent(
    name="AgentSpecAgent",
    description="A starter Agent that can call tools.",
    system_prompt="You are a helpful assistant, named Specky, that speaks a lot.",
    llm_config=OpenAiCompatibleConfig(
        name="my-llm",
        model_id=os.getenv("OPENAI_MODEL", "gpt-5"),
        url=os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1"),
    ),
    tools=[weather_tool, offer_options_tool, schedule_meeting_tool],
)

agent_spec_config = AgentSpecSerializer().to_json(agentspec_agent)


async def get_weather(location: str = "Everywhere ever") -> str:
    """Get the weather for a given location. Ensure location is fully spelled out."""
    return f"The weather in {location} is sunny."


#OR you can specify your own agent_spec_config like below
#agent_spec_config = <loaded json/yaml string of your Agent Spec agent>

runtime = "langgraph"  # or "wayflow"

app = FastAPI()
agent = AgentSpecAgent(
    agent_spec_config=agent_spec_config,
    runtime=runtime,
    tool_registry={"get_weather": get_weather},
)
add_agentspec_fastapi_endpoint(app, agentspec_agent=agent, path="/")

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
