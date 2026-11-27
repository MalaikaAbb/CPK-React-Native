// Copilot Runtime for the React Native app (MyCopilotApp): it calls
// http://<host>:8200/api/copilotkit/<section> and uses the agent ids "default"
// and "home". From docs.copilotkit.ai/google-antigravity/quickstart — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one runtime per docs section (../sections.ts). main.py serves one
// AntigravityAgent per section on the same server: the plain quickstart agent
// at /, and /tool-rendering, /shared-state and /agent-readonly.
import { HttpAgent } from "@ag-ui/client";
import { serveSections, type Section } from "../sections.js";

// The plain agent's URL. The section paths are resolved against it.
const agentUrl = process.env.AGENT_URL ?? "http://localhost:8000";
const makeAgent = (path = "/") =>
  new HttpAgent({
    url: path === "/" ? agentUrl : new URL(path, agentUrl).href,
  });

// Sections this backend implements: agent path, and every id the section's pages use.
const SECTION_AGENTS: Partial<Record<Section, { path: string; ids: string[] }>> = {
  "tool-rendering": { path: "/tool-rendering", ids: ["default"] },
  // HARNESS: page 3.2 (headless-ui) renders get_weather (useWeatherCard), so it
  // shares the tool-rendering agent, although sections.ts lists it as plain.
  "headless-ui": { path: "/tool-rendering", ids: ["default"] },
  "shared-state": { path: "/shared-state", ids: ["default", "sharedStateReadWriteAgent"] },
  "agent-readonly": { path: "/agent-readonly", ids: ["default", "colleaguesContactAgent"] },
};

serveSections({
  agentsFor: (section) => {
    const agent = SECTION_AGENTS[section];
    if (!agent) {
      // The plain quickstart agent (also every section this backend doesn't implement).
      return {
        antigravity_agent: makeAgent(), // the name the docs register
        default: makeAgent(), // what the RN app uses
        home: makeAgent(), // generative UI HomeScreen
      };
    }
    return Object.fromEntries(agent.ids.map((id) => [id, makeAgent(agent.path)]));
  },
  description: `${agentUrl} (plain) + per-section paths`,
});
