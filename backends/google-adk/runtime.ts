// Copilot Runtime for the React Native app (MyCopilotApp): it calls
// http://<host>:8200/api/copilotkit/<section> and uses the agent ids "default"
// and "home". From docs.copilotkit.ai/google-adk/quickstart — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one runtime per docs section (../sections.ts). main.py mounts one
// ADKAgent per section on the same server: the plain quickstart agent at /,
// and /tool-rendering, /streaming and /agent-app-context.
import { HttpAgent } from "@ag-ui/client";
import { serveSections, type Section } from "../sections.js";

const makeAgent = (path = "/") =>
  new HttpAgent({ url: `http://localhost:8000${path}` });

// Sections this backend implements: agent path, and every id the section's pages use.
const SECTION_AGENTS: Partial<Record<Section, { path: string; ids: string[] }>> = {
  "tool-rendering": { path: "/tool-rendering", ids: ["default"] },
  // HARNESS: page 3.2 (headless-ui) renders get_weather (useWeatherCard), so it
  // shares the tool-rendering agent, although sections.ts lists it as plain.
  "headless-ui": { path: "/tool-rendering", ids: ["default"] },
  // Page 9.3 (DocumentView, /shared-state/streaming).
  streaming: { path: "/streaming", ids: ["sharedStateStreamingAgent"] },
  // Page 7.4: "default" is its Prebuilt agent option. app-context-graph (its
  // Custom graph option, a LangGraph graph in the docs) gets the same agent.
  "agent-app-context": { path: "/agent-app-context", ids: ["default", "app-context-graph"] },
};

serveSections({
  agentsFor: (section) => {
    const agent = SECTION_AGENTS[section];
    if (!agent) {
      // The plain quickstart agent (also every section this backend doesn't implement).
      return {
        my_agent: makeAgent(), // the name the docs register
        default: makeAgent(), // what the RN app uses
        home: makeAgent(), // generative UI HomeScreen
      };
    }
    return Object.fromEntries(agent.ids.map((id) => [id, makeAgent(agent.path)]));
  },
  description: "http://localhost:8000/ (plain) + per-section paths",
});
