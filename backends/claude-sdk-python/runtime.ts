// Copilot Runtime for the React Native app (MyCopilotApp): it calls
// http://<host>:8200/api/copilotkit/<section> and uses the agent ids "default"
// and "home". From docs.copilotkit.ai/claude-sdk-python/quickstart — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one runtime per docs section (../sections.ts). main.py serves one
// ClaudeAgentAdapter per section on the same server: the plain quickstart
// agent at /, and /tool-rendering, /shared-state, /streaming, /use-interrupt.
import { HttpAgent } from "@ag-ui/client";
import { serveSections, type Section } from "../sections.js";

// The plain agent's URL. The section paths are resolved against it.
const agentUrl = process.env.AGENT_URL ?? "http://localhost:8000";
const at = (path: string) => new HttpAgent({ url: new URL(path, agentUrl).href });

// Sections this backend implements: agent path, and every id the section's pages use.
const SECTION_AGENTS: Partial<Record<Section, { path: string; ids: string[] }>> = {
  "tool-rendering": { path: "/tool-rendering", ids: ["default"] },
  // HARNESS: page 3.2 (headless-ui) renders get_weather (useWeatherCard), so it
  // shares the tool-rendering agent, although sections.ts lists it as plain.
  "headless-ui": { path: "/tool-rendering", ids: ["default"] },
  "shared-state": { path: "/shared-state", ids: ["default", "sharedStateReadWriteAgent"] },
  // Page 9.3 (DocumentView, same frontend as the Claude streaming docs).
  streaming: { path: "/streaming", ids: ["sharedStateStreamingAgent"] },
  // Page 11.1 (MeetingChat, schedule_meeting); the section's other pages
  // use these ids too.
  "use-interrupt": {
    path: "/use-interrupt",
    ids: ["default", "gen-ui-interrupt", "accessAgent", "interruptAgent"],
  },
};

serveSections({
  agentsFor: (section) => {
    const agent = SECTION_AGENTS[section];
    if (!agent) {
      // The plain quickstart agent (also every section this backend doesn't implement).
      return {
        claude_agent: new HttpAgent({ url: agentUrl }), // the name the docs register
        default: new HttpAgent({ url: agentUrl }), // what the RN app uses
        home: new HttpAgent({ url: agentUrl }), // generative UI HomeScreen
      };
    }
    return Object.fromEntries(agent.ids.map((id) => [id, at(agent.path)]));
  },
  description: `${agentUrl} (plain) + per-section paths`,
});
