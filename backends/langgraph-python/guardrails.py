# docs.copilotkit.ai/react-native/langgraph-python/guardrails — guardrails.py
# (InputFirewall, OutputFirewall) and the untitled "Screening tool calls"
# snippet (ToolFirewall). The classes are as the docs have them.
#
# NOT FROM THE DOCS: `screen_input`, `redact_sensitive` and `tool_call_allowed`.
# The docs leave them to "your classifier or rules", "your DLP pass" and "your
# policy". The versions below are minimal HARNESS STAND-INS that allow and
# change nothing, so the agent runs.
from dataclasses import replace
from types import SimpleNamespace
from typing import Any, Awaitable, Callable

from langchain.agents.middleware import (
    AgentMiddleware,
    AgentState,
    ModelRequest,
    ModelResponse,
    ToolCallRequest,
    hook_config,
)
from langchain_core.messages import AIMessage, HumanMessage, ToolMessage
from langgraph.runtime import Runtime
from langgraph.types import Command


# --- HARNESS STAND-INS (not from the docs) -----------------------------------
def screen_input(text: str) -> SimpleNamespace:
    """Stand-in for "your classifier or rules": allows every input."""
    return SimpleNamespace(allowed=True)


def redact_sensitive(text: str) -> str:
    """Stand-in for "your DLP pass": returns the text unchanged."""
    return text


def tool_call_allowed(request: ToolCallRequest) -> bool:
    """Stand-in for "your policy": allows every tool call."""
    return True


# --- Input screening ---------------------------------------------------------
class InputFirewall(AgentMiddleware):
    """Rejects user input that fails policy before it reaches the model."""

    def __init__(self, *, refusal: str = "I can't help with that request."):
        super().__init__()
        self.refusal = refusal

    # can_jump_to declares the edge; without it, "jump_to" is ignored.
    @hook_config(can_jump_to=["end"])
    def before_model(
        self, state: AgentState, runtime: Runtime[Any]
    ) -> dict[str, Any] | None:
        messages = state.get("messages", [])
        latest = next(
            (m for m in reversed(messages) if isinstance(m, HumanMessage)), None
        )
        if latest is None:
            return None

        verdict = screen_input(str(latest.content))  # your classifier or rules
        if not verdict.allowed:
            # Ending with an AIMessage means the user sees the refusal in chat
            # rather than an error toast.
            return {
                "jump_to": "end",
                "messages": [AIMessage(content=self.refusal)],
            }
        return None


# --- Output and DLP screening ------------------------------------------------
class OutputFirewall(AgentMiddleware):
    """Scrubs or blocks model output before it leaves the agent."""

    def wrap_model_call(
        self,
        request: ModelRequest,
        handler: Callable[[ModelRequest], ModelResponse],
    ) -> ModelResponse:
        response = handler(request)
        scrubbed = []
        for message in response.result:
            if isinstance(message, AIMessage) and isinstance(message.content, str):
                clean = redact_sensitive(message.content)  # your DLP pass
                if clean != message.content:
                    message = message.model_copy(update={"content": clean})
            scrubbed.append(message)
        return replace(response, result=scrubbed)

    async def awrap_model_call(
        self,
        request: ModelRequest,
        handler: Callable[[ModelRequest], Awaitable[ModelResponse]],
    ) -> ModelResponse:
        response = await handler(request)
        # ...same scrubbing as above
        return response


# --- Screening tool calls ----------------------------------------------------
class ToolFirewall(AgentMiddleware):
    def wrap_tool_call(
        self,
        request: ToolCallRequest,
        handler: Callable[[ToolCallRequest], ToolMessage | Command],
    ) -> ToolMessage | Command:
        if not tool_call_allowed(request):  # your policy
            return ToolMessage(
                content="This action is not permitted.",
                tool_call_id=request.tool_call["id"],
            )
        return handler(request)

    async def awrap_tool_call(
        self,
        request: ToolCallRequest,
        handler: Callable[[ToolCallRequest], Awaitable[ToolMessage | Command]],
    ) -> ToolMessage | Command:
        if not tool_call_allowed(request):  # your policy
            return ToolMessage(
                content="This action is not permitted.",
                tool_call_id=request.tool_call["id"],
            )
        return await handler(request)
