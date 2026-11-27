// Copilot Runtime for the React Native app (MyCopilotApp). From
// docs.copilotkit.ai/pydantic-ai/quickstart — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (backends/sections.ts), at
// http://<host>:8200/api/copilotkit/<section>. Each section's agent ids point at
// that section's route on the one Pydantic AI server (main.py, :8000):
//   /                -> plain quickstart agent (plain sections, and sections this
//                       backend doesn't implement, incl. governed-actions: its
//                       tool-call half is a frontend tool)
//   /tool-rendering  -> get_weather (6.2, and headless-ui 3.2, whose page
//                       renders get_weather)
//   /shared-state    -> shared_state_read_write.py (7.1, 9.2)
//   /readonly        -> readonly_agent.py (7.3, 9.4)
//   /use-interrupt   -> SCHEDULE_MEETING_PROMPT, frontend schedule_meeting (11.1)
import { HttpAgent } from "@ag-ui/client";
import { serveSections, type Section } from "../sections.js";

const agentUrl = process.env.AGENT_URL ?? "http://localhost:8000/";
// The section agents, on the same server.
const baseUrl = agentUrl.replace(/\/$/, "");

// HARNESS: the server route of each section this backend implements. Every
// other section uses the plain quickstart agent at agentUrl.
const SECTION_PATHS: Partial<Record<Section, string>> = {
  "headless-ui": "/tool-rendering", // page 3.2 registers a get_weather renderer
  "tool-rendering": "/tool-rendering",
  "shared-state": "/shared-state",
  "agent-readonly": "/readonly",
  "use-interrupt": "/use-interrupt",
};

// HARNESS: the agent ids each section's app pages use. sharedStateReadWriteAgent
// (9.2) and colleaguesContactAgent (9.4) are the ids of the existing pages, which
// use the same frontend code as the Pydantic AI docs.
const SECTION_IDS: Partial<Record<Section, string[]>> = {
  quickstart: ["home"], // generative UI HomeScreen
  "state-rendering": ["sharedStateReadWriteAgent"],
  "shared-state": ["sharedStateReadWriteAgent"],
  streaming: ["sharedStateStreamingAgent"],
  "agent-readonly": ["colleaguesContactAgent"],
  "agent-app-context": ["app-context-graph"],
  "use-interrupt": ["gen-ui-interrupt", "accessAgent", "interruptAgent"],
  "headless-interrupt": ["interrupt-headless"],
};

function agentsFor(section: Section) {
  const path = SECTION_PATHS[section];
  const url = path ? `${baseUrl}${path}` : agentUrl;
  const agents: Record<string, HttpAgent> = {
    my_agent: new HttpAgent({ url }), // the name the docs register
    default: new HttpAgent({ url }), // what the RN app uses
  };
  for (const id of SECTION_IDS[section] ?? []) agents[id] = new HttpAgent({ url });
  return agents;
}

serveSections({
  agentsFor,
  description: `${agentUrl} (+ /tool-rendering, /shared-state, /readonly, /use-interrupt)`,
});
