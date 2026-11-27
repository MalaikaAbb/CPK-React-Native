# Dedicated interrupt agent.
# Docs: /react-native/strands/human-in-the-loop and .../human-in-the-loop/useInterrupt
# ("Keep the pausing tool off a client-executed name": the frontend registers
# its own `schedule_meeting` with useHumanInTheLoop on `default`, so the
# pausing version lives on this separate agent, served as "gen-ui-interrupt").
import os
from collections.abc import Mapping

from ag_ui_strands import StrandsAgent
from strands import Agent, tool
from strands.models.openai import OpenAIModel
from strands.types.tools import ToolContext


@tool(context=True)
def schedule_meeting(topic: str, tool_context: ToolContext, attendee: str = "") -> str:
    """Ask the user to pick a meeting time, then confirm what was scheduled.

    Args:
        topic: Short description of the meeting purpose.
        attendee: Who the meeting is with, if known.
    """
    answer = tool_context.interrupt(
        "schedule_meeting",
        reason={"topic": topic, "attendee": attendee},
    )
    # Neither the envelope nor the value inside it is guaranteed to be a
    # mapping: `ag_ui_strands` wraps a resolved answer as `{"response": ...}`
    # and a cancel as `{"cancelled": True}`, but the payload itself is whatever
    # the client sent, and a client that answers with a bare value would make
    # `answer.get` raise inside the tool. Both levels are checked.
    envelope: Mapping = answer if isinstance(answer, Mapping) else {}
    # `ag_ui_strands` wraps the answer under "response"; a bridge that passes
    # the client payload through (the published TypeScript one does) hands the
    # payload itself, so a mapping without that key IS the payload.
    inner = envelope["response"] if "response" in envelope else envelope
    payload = inner if isinstance(inner, Mapping) else {}
    cancelled = (
        envelope.get("cancelled")
        or envelope.get("status") == "cancelled"
        or payload.get("cancelled")
        or payload.get("status") == "cancelled"
    )
    if cancelled:
        return f"User cancelled. Meeting NOT scheduled: {topic}"
    label = payload.get("chosen_label") or payload.get("chosen_time")
    if not label:
        return f"User did not pick a time. Meeting NOT scheduled: {topic}"
    return f"Meeting scheduled for {label}: {topic}"


# HARNESS WIRING (not shown in the docs): the agent that owns the tool, built
# like the quickstart agent in main.py.
interrupt_model = OpenAIModel(
    client_args={"api_key": os.getenv("OPENAI_API_KEY", "")},
    model_id="gpt-5",
)

interrupt_strands_agent = Agent(
    model=interrupt_model,
    system_prompt=(
        "You are a helpful AI assistant. When the user wants to book a meeting "
        "or a call, use the schedule_meeting tool."
    ),
    tools=[schedule_meeting],
)

interrupt_agui_agent = StrandsAgent(
    agent=interrupt_strands_agent,
    name="gen-ui-interrupt",
)
