// docs: /react-native/strands-typescript/generative-ui/tool-rendering
// (src/agent/tools.ts). Imports added (the snippet uses them without showing
// them).
import { tool } from "@strands-agents/sdk";
import { z } from "zod";

// NOT FROM THE DOCS: the page calls getWeatherImpl without showing it. As you
// chose, a dummy with fixed data (72°, Sunny), like the Python strands backend.
function getWeatherImpl(location: string) {
  return { city: location, temperature: 72, conditions: "Sunny" };
}

export const getWeather = tool({
  name: "get_weather",
  description: "Get current weather for a location.",
  inputSchema: z.object({
    location: z.string().describe("The location to get weather for."),
  }),
  callback: ({ location }) => JSON.stringify(getWeatherImpl(location)),
});

// NOT SHOWN AS CODE in /react-native/strands-typescript/shared-state (only its
// toolBehaviors entry is). Same name, description and argument as the Python
// strands backend's set_notes.
export const setNotes = tool({
  name: "set_notes",
  description:
    "Replace the notes array in shared state with the full updated list. " +
    "Use this whenever the user asks you to remember something, or when you " +
    "have an observation about the user worth surfacing in the UI's notes " +
    "panel. ALWAYS pass the FULL notes list (existing notes + any new ones), " +
    "not a diff. Keep each note short (< 120 chars).",
  inputSchema: z.object({
    notes: z.array(z.string()).describe("The complete updated list of short note strings."),
  }),
  callback: ({ notes }) => `Notes updated. Tracking ${notes.length} note(s).`,
});
