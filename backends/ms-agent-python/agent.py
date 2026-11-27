# docs: /react-native/ms-agent-python/generative-ui/tool-rendering
# (src/agents/agent.py). As you chose, only `get_weather` is taken; the sales
# todo tools, STATE_SCHEMA and PREDICT_STATE_CONFIG of that showcase file are
# left out. Imports: only the ones get_weather uses.
# HARNESS: main.py gives it to the tool-rendering agent ("/tool-rendering") only.
from __future__ import annotations

import json
from typing import Annotated

from agent_framework import tool
from pydantic import Field

# =====================================================================
# Shared tool implementations
# =====================================================================

from tools import (
    get_weather_impl,
)


@tool(
    name="get_weather",
    description="Get the current weather for a location. Use this to render the frontend weather card.",
)
def get_weather(
    location: Annotated[
        str,
        Field(
            description="The city or region to describe. Use fully spelled out names."
        ),
    ],
) -> str:
    """Return weather data as JSON for UI rendering."""
    result = get_weather_impl(location)
    return json.dumps(result)
