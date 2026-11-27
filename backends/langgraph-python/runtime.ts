// Copilot Runtime for the React Native app (MyCopilotApp). From
// docs.copilotkit.ai/langgraph-python/quickstart (FastAPI tab) — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (backends/sections.ts), at
// http://<host>:8200/api/copilotkit/<section>. Each section's agent ids point at
// that section's agent on the one FastAPI server (main.py, :8123):
//   /                   -> plain agent (plain sections, agent-app-context's
//                          prebuilt option, state-rendering, and sections this
//                          backend doesn't implement)
//   /tool-rendering     -> get_weather (also headless-ui, 3.2)
//   /streaming          -> write_document -> state.document
//   /agent-readonly     -> the read-only context prompt
//   /governed-actions   -> send_email (approval interrupt)
//   /guardrails         -> PIIMiddleware + firewalls
//   /interrupt          -> interrupt_agent.py (gen-ui-interrupt, interrupt-headless)
//   /app-context-graph  -> app_context_graph.py (7.4, ?impl=graph)
import { HttpAgent } from "@ag-ui/client";
import { serveSections, type Section } from "../sections.js";

const baseUrl = process.env.LANGGRAPH_DEPLOYMENT_URL || "http://localhost:8123";

const makeAgent = (path = "") =>
  new HttpAgent({
    url: `${baseUrl}${path}`,
  });

// HARNESS: the server path of each section this backend implements. Every
// other section uses the plain agent at "/".
const SECTION_PATHS: Partial<Record<Section, string>> = {
  "tool-rendering": "/tool-rendering",
  // 3.2: the headless-ui page renders the agent's get_weather (useWeatherCard),
  // so it shares the tool-rendering agent.
  "headless-ui": "/tool-rendering",
  streaming: "/streaming",
  "agent-readonly": "/agent-readonly",
  "governed-actions": "/governed-actions",
  guardrails: "/guardrails",
};

// HARNESS: the agent ids each section's app pages use (besides "default").
const SECTION_IDS: Partial<Record<Section, string[]>> = {
  quickstart: ["home"], // generative UI HomeScreen
  "state-rendering": ["sharedStateReadWriteAgent"], // 9.1: CopilotKitMiddleware only = plain
  "shared-state": ["sharedStateReadWriteAgent"], // not implemented: plain
  streaming: ["sharedStateStreamingAgent"], // 9.3
  "agent-readonly": ["colleaguesContactAgent"], // 9.4
  "use-interrupt": ["accessAgent", "interruptAgent"], // 9.6 / 9.7: not implemented, plain
};

function agentsFor(section: Section) {
  const path = SECTION_PATHS[section] ?? "";
  const agents: Record<string, HttpAgent> = {
    sample_agent: makeAgent(path), // the name the docs register
    default: makeAgent(path), // what the RN app uses
  };
  for (const id of SECTION_IDS[section] ?? []) agents[id] = makeAgent(path);

  if (section === "use-interrupt") {
    // 8.4 (useInterrupt in chat). "default" (8.2) stays on the plain agent:
    // the code keeps the interrupt graph separate, because a frontend
    // schedule_meeting (8.1, 11.1, 13.1) must not meet the backend one.
    agents["gen-ui-interrupt"] = makeAgent("/interrupt");
  }
  if (section === "headless-interrupt") {
    agents["interrupt-headless"] = makeAgent("/interrupt"); // 9.5
  }
  if (section === "agent-app-context") {
    // 7.4: "default" is the prebuilt option (the plain agent's code);
    // the custom-graph option uses its own graph.
    agents["app-context-graph"] = makeAgent("/app-context-graph");
  }
  return agents;
}

serveSections({
  agentsFor,
  description: `${baseUrl} (/, ${[...new Set([...Object.values(SECTION_PATHS), "/interrupt", "/app-context-graph"])].join(", ")})`,
});
