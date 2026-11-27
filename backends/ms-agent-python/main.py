# docs.copilotkit.ai/ms-agent-python/quickstart (bring your own) — Python tab.
# Model: gpt-5 instead of the docs' gpt-6-luna (default of OPENAI_CHAT_MODEL_ID /
# AZURE_OPENAI_CHAT_DEPLOYMENT_NAME).
# single_user=True added to add_agent_framework_fastapi_endpoint: the docs leave
# it out, but agent-framework-ag-ui 1.8.1 refuses to start unless one
# authorization mode is set. This is a local, one-user dev backend.
#
# Plus, from the React Native MS Agent Python docs.
# HARNESS: one agent per docs section, each on its own path of this one
# FastAPI app (no new port). runtime.ts maps each app section to its path.
# Nothing is merged into the quickstart agent any more, so no section's tools
# or prompt leak into another page.
#   quickstart (and every plain or
#   unimplemented section)           -> "/": the quickstart agent as written
#   generative-ui/tool-rendering     -> "/tool-rendering": get_weather (agent.py)
#   shared-state                     -> "/shared-state": STATE_SCHEMA,
#                                       PREDICT_STATE_CONFIG, set_notes,
#                                       SYSTEM_PROMPT
#   shared-state/agent-readonly and
#   agent-app-context                -> "/agent-context": ContextAwareAgent
#                                       (the same code on both pages)
#   shared-state/streaming           -> "/shared-state-streaming"
#   human-in-the-loop/useInterrupt   -> "/interrupt"
from __future__ import annotations
import os
import uvicorn
from agent_framework import Agent
from agent_framework.openai import OpenAIChatClient
from agent_framework.ag_ui import add_agent_framework_fastapi_endpoint
from agent_framework_ag_ui import AgentFrameworkAgent
from azure.identity import DefaultAzureCredential
from dotenv import load_dotenv
from fastapi import FastAPI

from agent import get_weather
from interrupt_agent import create_interrupt_agent
from readonly_state_agent_context import ContextAwareAgent
from shared_state_read_write_agent import (
    PREDICT_STATE_CONFIG,
    STATE_SCHEMA,
    SYSTEM_PROMPT,
    set_notes,
)
from shared_state_streaming import create_shared_state_streaming_agent

load_dotenv()

def _build_chat_client():
    if os.getenv("AZURE_OPENAI_ENDPOINT"):
        azure_api_key = os.getenv("AZURE_OPENAI_API_KEY")
        return OpenAIChatClient(
            model=os.getenv("AZURE_OPENAI_CHAT_DEPLOYMENT_NAME", "gpt-5"),
            api_key=azure_api_key,
            credential=None if azure_api_key else DefaultAzureCredential(),
            azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),
        )
    if os.getenv("OPENAI_API_KEY"):
        return OpenAIChatClient(
            model=os.getenv("OPENAI_CHAT_MODEL_ID", "gpt-5"),
            api_key=os.getenv("OPENAI_API_KEY"),
        )
    raise RuntimeError(
        "Set AZURE_OPENAI_ENDPOINT (uses az login unless AZURE_OPENAI_API_KEY is set) or OPENAI_API_KEY."
    )

chat_client = _build_chat_client()

# The quickstart agent, as the docs write it. HARNESS: it serves the plain
# sections (quickstart, prebuilt-components, markdown, headless-ui,
# multimodal-attachments, frontend-tools) and every section this backend
# doesn't implement. No extra-section tools, state or prompt.
agent = Agent(
    name="MyAgent",
    instructions="You are a helpful assistant.",
    client=chat_client,
)

# HARNESS: generative-ui/tool-rendering. The quickstart agent plus get_weather.
tool_rendering_agent = Agent(
    name="MyAgent",
    instructions="You are a helpful assistant.",
    client=chat_client,
    tools=[get_weather],
)

# HARNESS: shared-state. The page's SYSTEM_PROMPT and set_notes, with its
# AgentFrameworkAgent options (state_schema, predict_state_config). Built here
# because the docs' create_shared_state_read_write_agent isn't in the file.
shared_state_agent = AgentFrameworkAgent(
    agent=Agent(
        name="shared_state_read_write_agent",
        instructions=SYSTEM_PROMPT,  # tells the model to call set_notes
        client=chat_client,
        tools=[set_notes],
    ),
    name="CopilotKitMicrosoftAgentFrameworkAgent",
    description="Shared state: reads preferences, writes notes via set_notes.",
    state_schema=STATE_SCHEMA,
    predict_state_config=PREDICT_STATE_CONFIG,
    require_confirmation=False,
)

# HARNESS: shared-state/agent-readonly and agent-app-context (same code on
# both pages). The pages' ContextAwareAgent around the quickstart agent.
context_agent = ContextAwareAgent(
    agent=Agent(
        name="MyAgent",
        instructions="You are a helpful assistant.",
        client=chat_client,
    ),
    name="CopilotKitMicrosoftAgentFrameworkAgent",
    description="Assistant using request-local app context.",
)

app = FastAPI(title="Microsoft Agent Framework - Quickstart")
add_agent_framework_fastapi_endpoint(app=app, agent=agent, path="/", single_user=True)
# HARNESS: one path per section agent, on the same app.
add_agent_framework_fastapi_endpoint(
    app=app, agent=tool_rendering_agent, path="/tool-rendering", single_user=True
)
add_agent_framework_fastapi_endpoint(
    app=app, agent=shared_state_agent, path="/shared-state", single_user=True
)
add_agent_framework_fastapi_endpoint(
    app=app, agent=context_agent, path="/agent-context", single_user=True
)
add_agent_framework_fastapi_endpoint(
    app=app,
    agent=create_shared_state_streaming_agent(chat_client),
    path="/shared-state-streaming",
    single_user=True,
)
add_agent_framework_fastapi_endpoint(
    app=app,
    agent=create_interrupt_agent(chat_client),
    path="/interrupt",
    single_user=True,
)

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
