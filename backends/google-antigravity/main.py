# docs.copilotkit.ai/google-antigravity/quickstart (bring your own)
#
# Extra sections, each on its own agent and path (HARNESS, see below):
#   - /react-native/google-antigravity/generative-ui/tool-rendering -> get_weather
#   - /react-native/google-antigravity/shared-state                -> READ_WRITE_PROMPT,
#       set_notes, experimental_app_state=True
#   - /react-native/google-antigravity/shared-state/agent-readonly -> SYSTEM_PROMPT,
#       experimental_app_context=True
#
# NOT FROM THE DOCS / CHANGED (harness):
#   - One agent per docs section: the docs' `tool_rendering_agent()`,
#     `shared_state_read_write_agent()` and `app_context_agent()` call an
#     undefined `build(...)`. Their arguments go on AntigravityAgents built
#     like the quickstart's (`_agent(...)` below), one per section, each at its
#     own path on this one app: the plain quickstart agent at /, and
#     /tool-rendering, /shared-state and /agent-readonly. runtime.ts picks the
#     path from the page's docs section (backends/sections.ts). Before, all
#     three were merged into the quickstart agent with their prompts joined.
#   - Tool rendering: only `get_weather`. The page's `TOOLS` also lists
#     `search_flights`, `get_stock_price` and `roll_d20`, and passes a
#     `SYSTEM_PROMPT`. None of them are shown, so they are left out.
#   - The import of experimental_get_state / experimental_set_state: the
#     shared-state page uses them without showing the import line.
#   - Left out: the read-only page's `upcoming_events` server tool (its body
#     is elided as `...` on the page).
import os

from ag_ui_antigravity import (
    AntigravityAgent,
    create_antigravity_app,
    experimental_get_state,
    experimental_set_state,
)


# --- /react-native/google-antigravity/generative-ui/tool-rendering ----------
# src/agents/tool_rendering.py
def get_weather(location: str) -> dict:
    """Get the current weather for a given location."""
    return {
        "city": location,
        "temperature": 68,
        "humidity": 55,
        "wind_speed": 10,
        "conditions": "Sunny",
    }


# --- /react-native/google-antigravity/shared-state --------------------------
# shared_state.py
READ_WRITE_PROMPT = (
    "You are a helpful, concise assistant. Call `get_shared_state` before "
    "every answer. Its `preferences` object holds the user's name, preferred "
    "tone, language and interests, which the user edits in the app: always "
    "respect them, and address the user by name when you know it. Its "
    "`notes` list holds what you have remembered so far. "
    "When the user asks you to remember something, or when you observe "
    "something worth surfacing in the UI, call `set_notes` with the FULL "
    "updated list of short note strings (existing notes + new)."
)


def set_notes(notes: list[str]) -> str:
    """Replace the notes array in shared state with the full updated list.

    Use this tool whenever the user asks you to "remember" something, or
    when you have an observation about the user worth surfacing in the
    UI's notes panel. Always pass the FULL notes list (existing notes +
    any new ones), not a diff. Keep each note short (< 120 chars).
    """
    experimental_set_state({**experimental_get_state(), "notes": notes})
    return "Notes updated."


# --- /react-native/google-antigravity/shared-state/agent-readonly -----------
# app_context.py
SYSTEM_PROMPT = (
    "You are a helpful, concise assistant. The app shares read-only context "
    "about the user (e.g. name, timezone, recent activity). Call "
    "`get_app_context` before every answer to read the latest values, then "
    "consult them when they are relevant: address the user by name if "
    "known, respect their timezone when mentioning times, and reference "
    "recent activity when it helps you answer. Keep responses short."
)


# --- Agents ------------------------------------------------------------------
# HARNESS: one AntigravityAgent per docs section (see header), each with the
# quickstart's model, key and workspace.
def _agent(system_instructions: str, **kwargs) -> AntigravityAgent:
    return AntigravityAgent(
        model="gemini-2.5-flash",
        api_key=os.environ["GEMINI_API_KEY"],
        system_instructions=system_instructions,
        # The harness does real file and shell work scoped to these
        # directories, so always set this. Keep the path short — a long,
        # high-entropy path makes the model reproduce it wrongly in tool
        # calls (see Troubleshooting below).
        workspaces=["/srv/agents/w1"],
        **kwargs,
    )


QUICKSTART_INSTRUCTIONS = "You are a helpful assistant embedded in a CopilotKit app."

# The quickstart agent: the plain agent for every page without backend tools
# (and for the sections this backend doesn't implement).
agent = _agent(QUICKSTART_INSTRUCTIONS)

# generative-ui/tool-rendering (its SYSTEM_PROMPT isn't shown: the
# quickstart's line is kept).
tool_rendering_agent = _agent(QUICKSTART_INSTRUCTIONS, tools=[get_weather])

# shared-state: built-in get_shared_state(), plus set_notes.
shared_state_read_write_agent = _agent(
    READ_WRITE_PROMPT, tools=[set_notes], experimental_app_state=True
)

# shared-state/agent-readonly: built-in get_app_context().
app_context_agent = _agent(SYSTEM_PROMPT, experimental_app_context=True)

app = create_antigravity_app(
    {
        "": agent,
        "tool-rendering": tool_rendering_agent,
        "shared-state": shared_state_read_write_agent,
        "agent-readonly": app_context_agent,
    },
    path="/",
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}
