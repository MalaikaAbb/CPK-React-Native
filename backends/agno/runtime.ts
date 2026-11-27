// Copilot Runtime for the React Native app (MyCopilotApp). From
// docs.copilotkit.ai/agno/quickstart — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (backends/sections.ts), at
// http://<host>:8200/api/copilotkit/<section>. Each section's agent ids point at
// that section's AG-UI interface on the one AgentOS server (main.py, :8000):
//   /agui                 -> plain quickstart agent (plain sections, and every
//                            section this backend doesn't implement)
//   /tool-based/agui      -> render_bar_chart (6.1)
//   /tool-rendering/agui  -> get_weather (6.2, and headless-ui 3.2, whose page
//                            renders get_weather)
import { AgnoAgent } from "@ag-ui/agno";
import { serveSections, type Section } from "../sections.js";

// HARNESS: the AgentOS prefix of each section this backend implements.
const SECTION_PREFIXES: Partial<Record<Section, string>> = {
  "tool-based": "/tool-based",
  "headless-ui": "/tool-rendering", // page 3.2 registers a get_weather renderer
  "tool-rendering": "/tool-rendering",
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
  const url = `http://localhost:8000${SECTION_PREFIXES[section] ?? ""}/agui`;
  const makeAgent = () => new AgnoAgent({ url });
  const agents: Record<string, AgnoAgent> = {
    my_agent: makeAgent(), // the name the docs register
    default: makeAgent(), // what the RN app uses
  };
  for (const id of SECTION_IDS[section] ?? []) agents[id] = makeAgent();
  return agents;
}

serveSections({
  agentsFor,
  description: "http://localhost:8000/agui (+ /tool-based/agui, /tool-rendering/agui)",
});
