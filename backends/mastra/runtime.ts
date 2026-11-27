// Copilot Runtime for the React Native app (MyCopilotApp): it calls
// http://<host>:8200/api/copilotkit/<section>. From docs.copilotkit.ai/mastra/quickstart
// (bring your own) — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// Uses MastraAgent.getLocalAgents (the Mastra instance runs inside this
// process), as the shared-state / streaming pages require: "It does not work
// through a remote Mastra agent from MastraAgent.getRemoteAgents. That bridge
// does not carry working memory". `npx mastra dev` is not needed for the app.
//
// HARNESS: one Copilot Runtime per docs section (../sections.ts). Each section
// registers only its own Mastra agent(s), so tools, working memory and prompts
// don't leak between pages:
//   plain sections + unimplemented ones -> myAgent (the docs' quickstart agent, no tools)
//   tool-rendering, headless-ui         -> weatherAgent (get_weather)
//   state-rendering, shared-state       -> sharedStateReadWriteAgent (set_notes, working memory)
//   streaming                           -> sharedStateStreamingAgent (updateWorkingMemory -> document)
//   agent-readonly                      -> colleaguesContactAgent
//   use-interrupt                       -> interruptAgent (schedule_meeting suspend()), accessAgent (request_access)
//   headless-interrupt                  -> interruptAgent
import { MastraAgent } from "@ag-ui/mastra";
import { mastra } from "./src/mastra";
import { isPlain, serveSections, type Section } from "../sections.js";

const localAgents = MastraAgent.getLocalAgents({ mastra, resourceId: "user-1" });
const {
  myAgent,
  weatherAgent,
  sharedStateReadWriteAgent,
  sharedStateStreamingAgent,
  colleaguesContactAgent,
  interruptAgent,
  accessAgent,
} = localAgents;

// The plain agent's ids: the docs' Mastra key, plus the ids the app uses.
const plain = { myAgent, default: myAgent, home: myAgent };

function agentsFor(section: Section) {
  // HARNESS: headless-ui (page 3.2) renders the agent's get_weather tool
  // (useWeatherCard), so it shares the tool-rendering agent, although
  // ../sections.ts lists it as plain.
  if (section === "headless-ui") return { weatherAgent, default: weatherAgent };
  if (isPlain(section)) return plain;
  switch (section) {
    case "tool-rendering":
      return { weatherAgent, default: weatherAgent };
    case "state-rendering":
      return { sharedStateReadWriteAgent };
    case "shared-state":
      return { sharedStateReadWriteAgent, default: sharedStateReadWriteAgent };
    case "streaming":
      return { sharedStateStreamingAgent };
    case "agent-readonly":
      return { colleaguesContactAgent, default: colleaguesContactAgent };
    case "use-interrupt":
      return {
        // `default` stays the plain agent: the docs' human-in-the-loop pages
        // put the client-executed tools (useHumanInTheLoop schedule_meeting)
        // on `default`, and interruptAgent's backend schedule_meeting would
        // clash with that name.
        default: myAgent,
        // The docs' interruptAgent "powers the gen-ui-interrupt + interrupt-headless
        // cells": MeetingChat (page 8.4) and the Approve/Cancel panels (9.7).
        interruptAgent,
        "gen-ui-interrupt": interruptAgent,
        // The useInterrupt `handler` example (9.6).
        accessAgent,
      };
    case "headless-interrupt":
      // HeadlessInterruptPanel (9.5).
      return { interruptAgent, "interrupt-headless": interruptAgent };
    default:
      // Sections Mastra doesn't implement (tool-based, rendering-in-app,
      // agent-app-context, human-in-the-loop (pattern 1 is frontend only),
      // governed-actions, guardrails, model-selection): the plain agent.
      return plain;
  }
}

serveSections({
  // HARNESS: ../sections.ts resolves @ag-ui/client from backends/node_modules,
  // and the Mastra agents come from this folder's copy (same version, 1.0.5).
  // The two AbstractAgent declarations differ only in their private fields, so
  // the cast is type-only.
  agentsFor: agentsFor as unknown as Parameters<typeof serveSections>[0]["agentsFor"],
  description: `Mastra (in-process): ${Object.keys(localAgents).join(", ")}`,
});
