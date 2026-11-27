// Tool schemas, handlers and helpers from the Claude Agent SDK (TypeScript)
// React Native docs, trimmed to what this project uses (same tools as
// backends/claude-sdk-python/tools.py). agent-server.ts serves them to Claude
// through an in-process MCP server on the ClaudeAgentAdapter.
import type Anthropic from "@anthropic-ai/sdk";

// ---- /react-native/claude-sdk-typescript/generative-ui/tool-rendering
// (src/app/demos/tool-rendering/weather-tool-backend.ts)

export const GET_WEATHER_TOOL: Anthropic.Tool = {
  name: "get_weather",
  description:
    "Get the current weather for a given location. Useful on its own for " +
    "weather questions, and a great companion to `search_flights`.",
  input_schema: {
    type: "object",
    properties: {
      location: {
        type: "string",
        description: "The city or region to get weather for.",
      },
    },
    required: ["location"],
  },
};

export function getWeather(location: string): Record<string, unknown> {
  return {
    city: location,
    temperature: 68,
    humidity: 55,
    wind_speed: 10,
    conditions: "Sunny",
  };
}

// ---- /react-native/claude-sdk-typescript/shared-state and
// generative-ui/state-rendering (shared-state-read-write-prompt.ts)

export const SHARED_STATE_READ_WRITE_BASE_SYSTEM =
  "You are a helpful, concise assistant. " +
  "The user's preferences are supplied via shared state and will be " +
  "added to the system prompt at the start of every turn. Always " +
  "respect them. " +
  "When the user asks you to remember something, or when you observe " +
  "something worth surfacing in the UI, call `set_notes` with the " +
  "FULL updated list of short note strings (existing notes + new). " +
  "Each note should be under 120 characters.";

export const SET_NOTES_TOOL_SCHEMA = {
  name: "set_notes" as const,
  description:
    "Replace the notes array in shared state with the full updated list. " +
    "Use whenever the user asks you to 'remember' something, or when you " +
    "have an observation worth surfacing in the UI's notes panel. " +
    "Always pass the FULL notes list (existing + new), not a diff. " +
    "Keep each note short (< 120 chars).",
  input_schema: {
    type: "object" as const,
    properties: {
      notes: {
        type: "array",
        items: { type: "string" },
        description:
          "The complete updated notes array. Replaces the current notes.",
      },
    },
    required: ["notes"],
  },
};

// ---- /react-native/claude-sdk-typescript/shared-state/streaming
// (src/app/demos/shared-state-streaming/state-streaming-backend.ts)

export const WRITE_DOCUMENT_TOOL_SCHEMA: Anthropic.Tool = {
  name: "write_document",
  description: "Write a document into shared agent state.",
  input_schema: {
    type: "object",
    properties: {
      document: {
        type: "string",
        description: "The full document text to render in shared state.",
      },
    },
    required: ["document"],
  },
};

export function partialJsonStringProperty(source: string, key: string): string | null {
  // Hand-rolled partial-JSON string extraction with no external dependency
  // (mirrors the Python sibling snippet). Reads the current value of a string
  // property from a partial buffer, tolerating truncation mid-value.
  const marker = JSON.stringify(key);
  const keyPos = source.indexOf(marker);
  if (keyPos < 0) return null;
  const colonPos = source.indexOf(":", keyPos + marker.length);
  if (colonPos < 0) return null;
  const valueStart = source.indexOf('"', colonPos + 1);
  if (valueStart < 0) return null;

  const rawChars: string[] = [];
  let escaped = false;
  for (const char of source.slice(valueStart + 1)) {
    if (escaped) {
      rawChars.push("\\" + char);
      escaped = false;
    } else if (char === "\\") {
      escaped = true;
    } else if (char === '"') {
      break;
    } else {
      rawChars.push(char);
    }
  }
  // A buffer truncated mid-escape drops the dangling backslash (matching the
  // Python sibling) so the partial value still parses instead of forcing null.

  try {
    return JSON.parse(`"${rawChars.join("")}"`) as string;
  } catch {
    return null;
  }
}

// ---- /react-native/claude-sdk-typescript/human-in-the-loop/useInterrupt
// The TS page omits its backend prompt; this is the Python page's
// interrupt_agent.py SYSTEM_PROMPT. `schedule_meeting` is the app's frontend
// tool (useHumanInTheLoop), which the adapter forwards.

export const SCHEDULE_MEETING_PROMPT =
  "You are a scheduling assistant. Whenever the user asks you to book a call " +
  "or schedule a meeting, you MUST call the `schedule_meeting` tool. Pass a " +
  "short `topic` describing the purpose of the meeting and, if known, an " +
  "`attendee` describing who the meeting is with.\n\n" +
  "The `schedule_meeting` tool is implemented on the client: it surfaces a " +
  "time-picker UI to the user and returns the user's selection. After the " +
  "tool returns, briefly confirm whether the meeting was scheduled and at " +
  "what time, or note that the user cancelled.\n\n" +
  "Do NOT ask for approval yourself — always call the tool and let the " +
  "picker handle the decision. Keep responses short and friendly. After you " +
  "finish executing tools, always send a brief final assistant message " +
  "summarizing what happened so the message persists.";
