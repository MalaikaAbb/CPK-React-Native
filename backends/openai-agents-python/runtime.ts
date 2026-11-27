// Copilot Runtime for the React Native app (MyCopilotApp): it calls
// http://<host>:8200/api/copilotkit/<section> and uses the agent ids "default"
// and "home". From docs.copilotkit.ai/openai-agents-python/quickstart — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one runtime per docs section (../sections.ts). main.py mounts one
// agent per section on the same server: the plain quickstart agent at /agent,
// and /tool-rendering, /state-rendering, /shared-state and /streaming.
import { HttpAgent } from "@ag-ui/client";
import { serveSections, type Section } from "../sections.js";

// The plain agent's URL. The section paths are resolved against it.
const agentUrl = process.env.AGENT_URL ?? "http://localhost:8000/agent";
const at = (path: string) => new HttpAgent({ url: new URL(path, agentUrl).href });

// Sections this backend implements, and the agent path for each.
const SECTION_PATHS: Partial<Record<Section, string>> = {
  "tool-rendering": "/tool-rendering",
  // HARNESS: page 3.2 (headless-ui) renders get_weather (useWeatherCard), so it
  // shares the tool-rendering agent, although sections.ts lists it as plain.
  "headless-ui": "/tool-rendering",
  "state-rendering": "/state-rendering",
  "shared-state": "/shared-state",
  streaming: "/streaming",
};

serveSections({
  agentsFor: (section) => {
    const path = SECTION_PATHS[section];
    if (!path) {
      // The plain quickstart agent (also every section this backend doesn't implement).
      return {
        openai_agent: new HttpAgent({ url: agentUrl }), // the name the docs register
        default: new HttpAgent({ url: agentUrl }), // what the RN app uses
        home: new HttpAgent({ url: agentUrl }), // generative UI HomeScreen
      };
    }
    // Every id this section's pages use: 9.1 / 9.2 (ResearchProgress,
    // NotesCard) use sharedStateReadWriteAgent, 9.3 (DocumentView)
    // sharedStateStreamingAgent.
    const ids: Record<string, string[]> = {
      "tool-rendering": ["default"],
      "headless-ui": ["default"],
      "state-rendering": ["sharedStateReadWriteAgent"],
      "shared-state": ["default", "sharedStateReadWriteAgent"],
      streaming: ["sharedStateStreamingAgent"],
    };
    return Object.fromEntries(ids[section].map((id) => [id, at(path)]));
  },
  description: `${agentUrl} (plain) + per-section paths on ${new URL("/", agentUrl).href}`,
});
