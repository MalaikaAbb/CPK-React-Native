// Copilot Runtime for the React Native app (MyCopilotApp). From
// docs.copilotkit.ai/ms-agent-python/quickstart (bring your own) — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (../sections.ts), at
// http://<host>:8200/api/copilotkit/<section>. Each section's ids point at that
// section's agent path on the one agent server (main.py, :8000). Plain and
// unimplemented sections use the quickstart agent on "/".
import { HttpAgent } from "@ag-ui/client";
import { isPlain, serveSections, type Section } from "../sections.js";

const makeAgent = (path = "/") =>
  new HttpAgent({ url: `http://localhost:8000${path}` });

// HARNESS: the agent path for each section this backend implements.
const SECTION_PATHS: Partial<Record<Section, string>> = {
  "tool-rendering": "/tool-rendering", // 6.2 get_weather
  // HARNESS: 3.2 renders the agent's get_weather (useWeatherCard), so headless-ui
  // shares the tool-rendering agent.
  "headless-ui": "/tool-rendering",
  "shared-state": "/shared-state", // 7.1, 9.2 set_notes + state schema
  "agent-readonly": "/agent-context", // 7.3, 9.4 ContextAwareAgent
  "agent-app-context": "/agent-context", // 7.4 (same code as agent-readonly)
  streaming: "/shared-state-streaming", // 9.3 write_document
  "use-interrupt": "/interrupt", // 13.1 schedule_meeting picker
};

function agentsFor(section: Section) {
  const path = SECTION_PATHS[section] ?? "/";
  return {
    // Every section's pages use "default".
    default: makeAgent(path),
    ...(isPlain(section) && {
      my_agent: makeAgent(), // the name the docs register
    }),
    ...(section === "quickstart" && { home: makeAgent() }), // generative UI HomeScreen
    // HARNESS: the other ids the section's app pages use.
    ...(section === "state-rendering" && { sharedStateReadWriteAgent: makeAgent(path) }),
    ...(section === "shared-state" && { sharedStateReadWriteAgent: makeAgent(path) }),
    ...(section === "streaming" && { sharedStateStreamingAgent: makeAgent(path) }),
    ...(section === "agent-readonly" && { colleaguesContactAgent: makeAgent(path) }),
    ...(section === "agent-app-context" && { "app-context-graph": makeAgent(path) }),
    ...(section === "use-interrupt" && {
      "gen-ui-interrupt": makeAgent(path),
      accessAgent: makeAgent(path),
      interruptAgent: makeAgent(path),
    }),
    ...(section === "headless-interrupt" && { "interrupt-headless": makeAgent(path) }),
  };
}

serveSections({ agentsFor, description: "http://localhost:8000/<section path>" });
