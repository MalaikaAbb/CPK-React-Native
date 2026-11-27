# NOT FROM THE DOCS. The tool-rendering page imports get_weather_impl from a
# `tools` module it never shows. As you chose: a dummy with fixed data.
def get_weather_impl(location: str) -> dict:
    return {"city": location, "temperature": 72, "conditions": "Sunny"}
