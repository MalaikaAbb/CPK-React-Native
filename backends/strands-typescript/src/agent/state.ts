// docs: /react-native/strands-typescript/shared-state — src/agent/state.ts
// (withStateContext and notesStateFromArgs).
import type { RunAgentInput } from "@ag-ui/client";
import type { StatePayload, ToolCallContext } from "@ag-ui/aws-strands";

// NOT FROM THE DOCS: the page uses formatPreferencesBlock without showing it.
// Same as the Python strands backend: one "- key: value" line per preference.
function formatPreferencesBlock(preferences: unknown): string | null {
  if (!preferences || typeof preferences !== "object" || Array.isArray(preferences)) {
    return null;
  }
  const lines = Object.entries(preferences as Record<string, unknown>).map(
    ([key, value]) => `- ${key}: ${String(value)}`,
  );
  return lines.length ? lines.join("\n") : null;
}

// NOT FROM THE DOCS: the page says only that parseToolInput parses the call's
// input when it arrives as a JSON string.
function parseToolInput(toolInput: unknown): unknown {
  if (typeof toolInput !== "string") return toolInput;
  try {
    return JSON.parse(toolInput);
  } catch {
    return undefined;
  }
}

export function withStateContext(inputData: RunAgentInput): RunAgentInput {
  const state =
    inputData.state && typeof inputData.state === "object"
      ? (inputData.state as Record<string, unknown>)
      : {};
  const context = [...(inputData.context ?? [])];

  const preferences = formatPreferencesBlock(state.preferences);
  if (preferences) {
    context.push({ description: "Current user preferences", value: preferences });
  }
  if ("todos" in state) {
    context.push({
      description: "Current sales pipeline",
      value: JSON.stringify(state.todos, null, 2),
    });
  }
  return { ...inputData, context };
}

export async function notesStateFromArgs(
  ctx: ToolCallContext,
): Promise<StatePayload | null> {
  const input = parseToolInput(ctx.toolInput);
  let notes: unknown;
  if (input && typeof input === "object" && !Array.isArray(input)) {
    notes = (input as Record<string, unknown>).notes;
  } else if (Array.isArray(input)) {
    notes = input;
  }
  if (!Array.isArray(notes)) return null;
  return { notes: notes.map((n) => String(n)) };
}
