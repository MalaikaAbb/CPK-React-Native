// Copilot Runtime for the React Native app (MyCopilotApp). From
// docs.copilotkit.ai/ag2/quickstart — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (backends/sections.ts), at
// http://<host>:8200/api/copilotkit/<section>. Each section's agent ids point at
// that section's agent on the one AG2 server (run_ag_ui.py, :8000):
//   /chat               -> plain quickstart agent (plain sections, and sections
//                          with no AG2 backend code: agent-readonly, whose
//                          context AG2 adds to any agent's prompt, and
//                          governed-actions, whose tool-call half is a frontend tool)
//   /tool-rendering     -> get_weather (6.2, and headless-ui 3.2, whose page
//                          renders get_weather)
//   /shared-state       -> set_language, long_running_task
//   /human-in-the-loop  -> store_user_choice, save_favorite_city (8.1, 10.1)
import { HttpAgent } from "@ag-ui/client";
import { serveSections, type Section } from "../sections.js";

const agentUrl = process.env.AGENT_URL ?? "http://localhost:8000/chat";
// The section agents, on the same server.
const baseUrl = new URL(agentUrl).origin;

// HARNESS: the server path of each section this backend implements. Every
// other section uses the plain quickstart agent at agentUrl.
const SECTION_PATHS: Partial<Record<Section, string>> = {
  "headless-ui": "/tool-rendering", // page 3.2 registers a get_weather renderer
  "tool-rendering": "/tool-rendering",
  "shared-state": "/shared-state",
  "human-in-the-loop": "/human-in-the-loop",
};

// HARNESS: the agent ids each section's app pages use.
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
    support_bot: new HttpAgent({ url }), // the name the docs register
    default: new HttpAgent({ url }), // what the RN app uses
  };
  for (const id of SECTION_IDS[section] ?? []) agents[id] = new HttpAgent({ url });
  return agents;
}

serveSections({
  agentsFor,
  description: `${agentUrl} (+ /tool-rendering, /shared-state, /human-in-the-loop)`,
});
