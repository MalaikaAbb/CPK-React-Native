// Copilot Runtime for the React Native app (MyCopilotApp). From
// docs.copilotkit.ai/llamaindex/quickstart — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (backends/sections.ts), at
// http://<host>:8200/api/copilotkit/<section>. Each section's agent ids point at
// that section's router on the one LlamaIndex server (main.py, :8000):
//   /run                 -> plain quickstart router (plain sections, and every
//                           section this backend doesn't implement)
//   /tool-rendering/run  -> get_weather (6.2, and headless-ui 3.2, whose page
//                           renders get_weather)
//   /shared-state/run    -> set_notes + initial_state (7.1, 9.2)
import { LlamaIndexAgent } from "@ag-ui/llamaindex";
import { serveSections, type Section } from "../sections.js";

// HARNESS: the router prefix of each section this backend implements.
const SECTION_PREFIXES: Partial<Record<Section, string>> = {
  "headless-ui": "/tool-rendering", // page 3.2 registers a get_weather renderer
  "tool-rendering": "/tool-rendering",
  "shared-state": "/shared-state",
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
  const url = `http://localhost:8000${SECTION_PREFIXES[section] ?? ""}/run`;
  const makeAgent = () => new LlamaIndexAgent({ url });
  const agents: Record<string, LlamaIndexAgent> = {
    my_agent: makeAgent(), // the name the docs register
    default: makeAgent(), // what the RN app uses
  };
  for (const id of SECTION_IDS[section] ?? []) agents[id] = makeAgent();
  return agents;
}

serveSections({
  agentsFor,
  description: "http://localhost:8000/run (+ /tool-rendering/run, /shared-state/run)",
});
