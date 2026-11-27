// docs.copilotkit.ai/claude-sdk-typescript/quickstart (bring your own)
// HARNESS: plus one route per extra docs section on this same server:
//   /                quickstart agent (plain sections)
//   /tool-rendering  get_weather (also headless-ui)
//   /shared-state    set_notes + shared-state prompt (also state-rendering)
//   /streaming       write_document
//   /use-interrupt   schedule_meeting prompt (frontend tool)
import express from "express";
import { randomUUID } from "node:crypto";
import { EventType, type RunAgentInput } from "@ag-ui/core";
import { EventEncoder } from "@ag-ui/encoder";
import { ClaudeAgentAdapter } from "@ag-ui/claude-agent-sdk";
import { createSdkMcpServer, tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import dotenv from "dotenv";
import {
  GET_WEATHER_TOOL,
  SCHEDULE_MEETING_PROMPT,
  SET_NOTES_TOOL_SCHEMA,
  SHARED_STATE_READ_WRITE_BASE_SYSTEM,
  WRITE_DOCUMENT_TOOL_SCHEMA,
  getWeather,
  partialJsonStringProperty,
} from "./tools";

dotenv.config();

const app = express();
app.use(express.json({ limit: "10mb" }));

// ---- Backend tools on an in-process MCP server (same tools and format as
// backends/claude-sdk-python/main.py). The SDK's tool() takes a zod shape, so
// each input mirrors the docs' input_schema; names and descriptions come from
// the docs' schema constants. set_notes / write_document only acknowledge;
// their state writes happen in the event stream below, like the adapter's own
// ag_ui_update_state stub.

const COPILOTKIT_MCP_SERVER_NAME = "copilotkit";
const COPILOTKIT_TOOL_PREFIX = `mcp__${COPILOTKIT_MCP_SERVER_NAME}__`;

const text = (value: string) => ({ content: [{ type: "text" as const, text: value }] });

const getWeatherTool = tool(
  GET_WEATHER_TOOL.name,
  GET_WEATHER_TOOL.description ?? "",
  { location: z.string().describe("The city or region to get weather for.") },
  async ({ location }) => text(JSON.stringify(getWeather(location))),
);

const setNotesTool = tool(
  SET_NOTES_TOOL_SCHEMA.name,
  SET_NOTES_TOOL_SCHEMA.description,
  {
    notes: z
      .array(z.string())
      .describe("The complete updated notes array. Replaces the current notes."),
  },
  async ({ notes }) => text(JSON.stringify({ status: "ok", count: notes.length })),
);

const writeDocumentTool = tool(
  WRITE_DOCUMENT_TOOL_SCHEMA.name,
  WRITE_DOCUMENT_TOOL_SCHEMA.description ?? "",
  { document: z.string().describe("The full document text to render in shared state.") },
  async () => text("Document written to shared state."),
);

// HARNESS: one ClaudeAgentAdapter per docs section, each on its own route of
// this server (runtime.ts points each section at its route). They used to be
// one merged agent, so every page got every tool and prompt. Each agent below
// gets only its page's tools and prompt.
type SdkTool = typeof getWeatherTool | typeof setNotesTool | typeof writeDocumentTool;

const QUICKSTART_SYSTEM_PROMPT = "You are a helpful assistant embedded in a CopilotKit app.";

function makeAgent(agentId: string, systemPrompt: string, tools: SdkTool[] = []) {
  return new ClaudeAgentAdapter({
    agentId,
    model: process.env.CLAUDE_MODEL ?? "claude-haiku-5-5",
    systemPrompt,
    tools: [],
    permissionMode: "dontAsk",
    maxTurns: 10,
    ...(tools.length > 0 && {
      mcpServers: {
        [COPILOTKIT_MCP_SERVER_NAME]: createSdkMcpServer({
          name: COPILOTKIT_MCP_SERVER_NAME,
          version: "1.0.0",
          tools,
        }),
      },
      allowedTools: tools.map((t) => `${COPILOTKIT_TOOL_PREFIX}${t.name}`),
    }),
  });
}

// Quickstart (/): the plain agent for every plain section and every section
// this backend doesn't implement. No backend tools.
const agent = makeAgent("claude-sdk-typescript", QUICKSTART_SYSTEM_PROMPT);

// /tool-rendering: get_weather.
const toolRenderingAgent = makeAgent(
  "claude-sdk-typescript-tool-rendering",
  QUICKSTART_SYSTEM_PROMPT,
  [getWeatherTool],
);

// /shared-state (also state-rendering, whose docs use the same agent):
// set_notes and the shared-state base prompt.
const sharedStateAgent = makeAgent(
  "claude-sdk-typescript-shared-state",
  QUICKSTART_SYSTEM_PROMPT + "\n\n" + SHARED_STATE_READ_WRITE_BASE_SYSTEM,
  [setNotesTool],
);

// /streaming: write_document.
const streamingAgent = makeAgent(
  "claude-sdk-typescript-streaming",
  QUICKSTART_SYSTEM_PROMPT +
    // HARNESS ADDITION: the docs' streaming backend shows no prompt.
    "\n\nWhen the user asks you to write or draft a document, poem, email or " +
    "other text, call `write_document` with the full text, then reply with " +
    "one short sentence.",
  [writeDocumentTool],
);

// /use-interrupt: the useInterrupt docs prompt (page 11.1, the docs'
// MeetingChat). No backend tools: `schedule_meeting` is the app's frontend
// tool, which the adapter forwards.
const useInterruptAgent = makeAgent(
  "claude-sdk-typescript-use-interrupt",
  QUICKSTART_SYSTEM_PROMPT + "\n\n" + SCHEDULE_MEETING_PROMPT,
);

// HARNESS: the quickstart's run handler, shared by every route (it was the
// single "/" route). The state writes only fire for the tools the route's
// agent has.
const serve = (agent: ClaudeAgentAdapter) => (req: express.Request, res: express.Response) => {
  const input = req.body as RunAgentInput;
  const runId = input.runId ?? randomUUID();
  const threadId = input.threadId ?? randomUUID();
  const encoder = new EventEncoder();

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  // Shared state for this run: the UI's state, plus what the tools write.
  const state: Record<string, unknown> =
    input.state && typeof input.state === "object" ? { ...input.state } : {};
  const toolNames = new Map<string, string>();
  const toolArgs = new Map<string, string>();
  let lastStreamedDocument = state.document;

  // The adapter strips only its own `mcp__ag_ui__` prefix; strip ours so the
  // app sees `get_weather` (matching useRenderTool("get_weather")).
  const write = (event: object) =>
    res.write(encoder.encodeSSE(event as never).split(COPILOTKIT_TOOL_PREFIX).join(""));
  const snapshot = () => write({ type: EventType.STATE_SNAPSHOT, snapshot: { ...state } });

  agent.run({ ...input, runId, threadId }).subscribe({
    next: (event) => {
      write(event);
      const e = event as { type: string; toolCallId?: string; toolCallName?: string; delta?: string };
      if (e.type === EventType.TOOL_CALL_START && e.toolCallId) {
        toolNames.set(e.toolCallId, (e.toolCallName ?? "").replace(COPILOTKIT_TOOL_PREFIX, ""));
        toolArgs.set(e.toolCallId, "");
      } else if (e.type === EventType.TOOL_CALL_ARGS && e.toolCallId) {
        const args = (toolArgs.get(e.toolCallId) ?? "") + (e.delta ?? "");
        toolArgs.set(e.toolCallId, args);
        // Streaming docs: copy the growing `document` argument into shared
        // state while Claude writes it.
        if (toolNames.get(e.toolCallId) === "write_document") {
          const streamedDocument = partialJsonStringProperty(args, "document");
          if (streamedDocument !== null && streamedDocument !== lastStreamedDocument) {
            state.document = streamedDocument;
            lastStreamedDocument = streamedDocument;
            snapshot();
          }
        }
      } else if (e.type === EventType.TOOL_CALL_END && e.toolCallId) {
        // Shared-state docs: set_notes replaces the notes array.
        if (toolNames.get(e.toolCallId) === "set_notes") {
          try {
            const notes = JSON.parse(toolArgs.get(e.toolCallId) || "{}").notes;
            if (Array.isArray(notes)) {
              state.notes = notes.map(String);
              snapshot();
            }
          } catch {
            // Malformed arguments: leave the notes as they are.
          }
        }
      }
    },
    error: (error) => {
      const message = error instanceof Error ? error.message : String(error);
      res.write(
        encoder.encodeSSE({
          type: EventType.RUN_ERROR,
          runId,
          threadId,
          message,
        }),
      );
      res.end();
    },
    complete: () => res.end(),
  });
};

app.post("/", serve(agent));
app.post("/tool-rendering", serve(toolRenderingAgent));
app.post("/shared-state", serve(sharedStateAgent));
app.post("/streaming", serve(streamingAgent));
app.post("/use-interrupt", serve(useInterruptAgent));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

const port = Number(process.env.AGENT_PORT ?? 8000);
app.listen(port, () => {
  console.log(`Claude Agent SDK listening on http://localhost:${port}`);
});
