// Dedicated interrupt agent.
// Docs: /react-native/strands-typescript/human-in-the-loop/useInterrupt
// ("Keep the pausing tool off a client-executed name": the frontend registers
// its own `schedule_meeting` with useHumanInTheLoop on `default`, so the
// pausing version lives on this separate agent, served as "gen-ui-interrupt").
//
// FROM THE DOCS: scheduleMeeting (verbatim). Everything else in this file is
// not shown on the page and is marked below.

// NOT SHOWN IN THE DOCS: imports.
import { Agent, tool } from "@strands-agents/sdk";
import { OpenAIModel } from "@strands-agents/sdk/models/openai";
import { StrandsAgent } from "@ag-ui/aws-strands";
import { z } from "zod";

// NOT SHOWN IN THE DOCS: ResumeEnvelope and readResume, written from the
// page's prose: the TypeScript adapter "hands the client's payload through
// untouched and signals a cancel as { status: "cancelled" }"; the Python
// adapter "wraps an answer as { response: ... } and cancels with
// { cancelled: true }"; and the picker's Cancel button "resolves with a
// `cancelled` flag inside the payload". Same reading as
// backends/strands/interrupt_agent.py.
type MeetingChoice = { chosen_label?: string; chosen_time?: string };
type ResumeEnvelope = Record<string, unknown> | null;

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function readResume(answer: ResumeEnvelope): {
  choice: MeetingChoice;
  cancelled: boolean;
} {
  const envelope = asRecord(answer);
  // A mapping with "response" is the Python-style wrapper; otherwise the
  // envelope IS the payload.
  const payload = asRecord("response" in envelope ? envelope.response : envelope);
  const cancelled = Boolean(
    envelope.cancelled ||
      envelope.status === "cancelled" ||
      payload.cancelled ||
      payload.status === "cancelled",
  );
  const choice: MeetingChoice = {};
  if (typeof payload.chosen_label === "string") choice.chosen_label = payload.chosen_label;
  if (typeof payload.chosen_time === "string") choice.chosen_time = payload.chosen_time;
  return { choice, cancelled };
}

export const scheduleMeeting = tool({
  name: "schedule_meeting",
  description:
    "Ask the user to pick a meeting time, then confirm what was scheduled.",
  inputSchema: z.object({
    topic: z.string().describe("Short description of the meeting purpose."),
    attendee: z.string().optional().describe("Who the meeting is with."),
  }),
  callback: ({ topic, attendee }, context) => {
    // Typed optional by the SDK, so this is checked rather than asserted: with
    // no context there is nothing to pause on, and pretending otherwise would
    // schedule a meeting the user never saw.
    if (!context) {
      throw new Error("schedule_meeting needs a tool context to pause on");
    }

    // `attendee` is optional and the reason has to be JSON, which has no
    // `undefined`, so it is omitted rather than sent as undefined.
    const answer = context.interrupt<ResumeEnvelope>({
      name: "schedule_meeting",
      reason: attendee === undefined ? { topic } : { topic, attendee },
    });

    // Three cancel shapes reach here: each bridge's own sentinel for a
    // cancelled resume entry, and the picker's Cancel button, which resolves
    // with a `cancelled` flag inside the payload.
    const { choice, cancelled } = readResume(answer);
    if (cancelled) {
      return `User cancelled. Meeting NOT scheduled: ${topic}`;
    }

    const label = choice.chosen_label || choice.chosen_time;
    return label
      ? `Meeting scheduled for ${label}: ${topic}`
      : `User did not pick a time. Meeting NOT scheduled: ${topic}`;
  },
});

// HARNESS WIRING (not shown in the docs): the agent that owns the tool, built
// like the quickstart agent in main.ts, mirroring backends/strands/interrupt_agent.py.
const interruptModel = new OpenAIModel({
  apiKey: process.env.OPENAI_API_KEY ?? "",
  modelId: "gpt-5",
});

const interruptStrandsAgent = new Agent({
  model: interruptModel,
  systemPrompt:
    "You are a helpful AI assistant. When the user wants to book a meeting " +
    "or a call, use the schedule_meeting tool.",
  tools: [scheduleMeeting],
});

await interruptStrandsAgent.initialize();

export const interruptAguiAgent = new StrandsAgent({
  agent: interruptStrandsAgent,
  name: "gen-ui-interrupt",
});
