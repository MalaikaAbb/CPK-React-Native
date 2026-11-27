# docs.copilotkit.ai/llamaindex/quickstart (bring your own)
# Model: gpt-5 instead of the docs' gpt-6-luna; the reasoning_effort="none"
# additional_kwargs removed (gpt-5 does not accept "none").
#
# Plus, from the React Native LlamaIndex docs (only what this project uses):
#   generative-ui/tool-rendering -> get_weather (agent.py) in backend_tools
#   shared-state                 -> set_notes + initial_state
# HARNESS: one router per docs section (backends/sections.ts), all on the
# quickstart's gpt-5 LLM and system prompt (the docs' SYSTEM_PROMPT is not
# defined on the page), on this one FastAPI app:
#   /run                 the quickstart router (plain sections, and every
#                        section this backend doesn't implement)
#   /tool-rendering/run  get_weather (page 6.2, and headless-ui page 3.2)
#   /shared-state/run    the docs' shared_state_read_write_router (page 7.1)
from typing import Annotated, Any  # imports not shown in the docs' excerpt

from fastapi import FastAPI
from llama_index.core.workflow import Context  # import not shown in the docs' excerpt
from llama_index.llms.openai_like import OpenAILike
from llama_index.protocols.ag_ui.router import get_ag_ui_workflow_router

# Initialize the LLM
llm = OpenAILike(
    model="gpt-5",
    context_window=1_050_000,
    is_chat_model=True,
    is_function_calling_model=True,
)


# ---- /react-native/llamaindex/generative-ui/tool-rendering (agent.py)
def get_weather(location: str) -> str:
    """Get the weather for a given location."""
    return f"The weather in {location} is sunny and 70 degrees."


# ---- /react-native/llamaindex/shared-state (shared_state_read_write_agent.py)
async def set_notes(
    ctx: Context,
    notes: Annotated[
        list[str],
        "The COMPLETE updated list of notes (existing notes + new notes). "
        "Always pass the full list, never a diff. Each note < 120 chars.",
    ],
) -> str:
    """Replace the agent-authored notes array in shared state.

    Use this whenever the user asks you to "remember" something, or when
    you have an observation worth surfacing in the UI's notes panel.
    """
    state: dict[str, Any] = await ctx.store.get("state", default={})
    # Mutate in place so the router's post-tool StateSnapshotWorkflowEvent
    # carries the new value to the UI.
    state["notes"] = list(notes)
    await ctx.store.set("state", state)
    return f"Notes updated. {len(notes)} note(s) saved."


# Create the AG-UI workflow router
agentic_chat_router = get_ag_ui_workflow_router(
    llm=llm,
    system_prompt="You are a helpful AI assistant with access to various tools and capabilities.",
)

# HARNESS: the tool-rendering page's router, built like the quickstart router.
tool_rendering_router = get_ag_ui_workflow_router(
    llm=llm,
    backend_tools=[get_weather],  # tool-rendering docs
    system_prompt="You are a helpful AI assistant with access to various tools and capabilities.",
)

# The shared-state docs' shared_state_read_write_router (HARNESS: with the
# quickstart's system prompt).
shared_state_read_write_router = get_ag_ui_workflow_router(
    llm=llm,
    frontend_tools=[],
    backend_tools=[set_notes],
    system_prompt="You are a helpful AI assistant with access to various tools and capabilities.",
    initial_state={
        "preferences": {
            "name": "",
            "tone": "casual",
            "language": "English",
            "interests": [],
        },
        "notes": [],
    },
)

# Create FastAPI app
app = FastAPI(
    title="LlamaIndex Agent",
    description="A LlamaIndex agent integrated with CopilotKit",
    version="1.0.0"
)

# Include the router
app.include_router(agentic_chat_router)
# HARNESS: each section router under its own prefix (its endpoint is <prefix>/run).
app.include_router(tool_rendering_router, prefix="/tool-rendering")
app.include_router(shared_state_read_write_router, prefix="/shared-state")


# Health check endpoint
@app.get("/health")
async def health_check():
    return {"status": "healthy", "agent": "llamaindex"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="localhost", port=8000)
