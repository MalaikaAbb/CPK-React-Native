// Copilot Runtime for the React Native app (MyCopilotApp). From
// docs.copilotkit.ai/deepagents/quickstart (FastAPI tab) — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (backends/sections.ts), at
// http://<host>:8200/api/copilotkit/<section>. Each section's agent ids point at
// that section's Deep Agent on the one FastAPI server (main.py, :8123):
//   /                -> quickstart agent (plain sections, and sections this
//                       backend doesn't implement)
//   /tool-rendering  -> get_weather, 70 degrees (also headless-ui, 3.2)
//   /shared-state    -> `language` state + prompt (7.1, 9.2)
//   /streaming       -> searches + report_research_progress, and
//                       document + write_document (9.3)
import { HttpAgent } from "@ag-ui/client";
import { serveSections, type Section } from "../sections.js";

const baseUrl = process.env.LANGGRAPH_DEPLOYMENT_URL || "http://localhost:8123";

const makeAgent = (path = "") =>
  new HttpAgent({
    url: `${baseUrl}${path}`,
  });

// HARNESS: the server path of each section this backend implements. Every
// other section uses the quickstart agent at "/".
const SECTION_PATHS: Partial<Record<Section, string>> = {
  "tool-rendering": "/tool-rendering",
  // 3.2: the headless-ui page renders the agent's get_weather (useWeatherCard),
  // so it shares the tool-rendering agent.
  "headless-ui": "/tool-rendering",
  "shared-state": "/shared-state",
  streaming: "/streaming",
};

// HARNESS: the agent ids each section's app pages use (besides "default").
const SECTION_IDS: Partial<Record<Section, string[]>> = {
  quickstart: ["home"], // generative UI HomeScreen
  "state-rendering": ["sharedStateReadWriteAgent"], // not implemented: plain
  "shared-state": ["sharedStateReadWriteAgent"], // 9.2
  streaming: ["sharedStateStreamingAgent"], // 9.3 renders state.document
  "agent-readonly": ["colleaguesContactAgent"],
  "agent-app-context": ["app-context-graph"],
  "use-interrupt": ["gen-ui-interrupt", "accessAgent", "interruptAgent"],
  "headless-interrupt": ["interrupt-headless"],
};

function agentsFor(section: Section) {
  const path = SECTION_PATHS[section] ?? "";
  const agents: Record<string, HttpAgent> = {
    sample_agent: makeAgent(path), // the name the docs register
    default: makeAgent(path), // what the RN app uses
  };
  for (const id of SECTION_IDS[section] ?? []) agents[id] = makeAgent(path);
  return agents;
}

serveSections({
  agentsFor,
  description: `${baseUrl} (/, ${[...new Set(Object.values(SECTION_PATHS))].join(", ")})`,
});
