// Copilot Runtime for the React Native app (MyCopilotApp): it calls
// http://<host>:8200/api/copilotkit and uses the agent ids "default" and
// "home". From docs.copilotkit.ai/deepagents/quickstart (TypeScript tab, Deep Agent runtime tab) — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (backends/sections.ts), at
// http://<host>:8200/api/copilotkit/<section>. Each section's ids point at that
// section's graph on the one LangGraph CLI server (langgraph.json, :8123):
//   tool-rendering, headless-ui   -> tool_rendering_agent (3.2 renders get_weather)
//   shared-state, state-rendering -> shared_state_agent (language)
//   streaming                     -> streaming_agent (searches)
//   every other section           -> sample_agent (the plain quickstart agent)
import { serveSections, type Section } from "../sections.js";

// HARNESS: this folder's package.json says "type": "commonjs", but
// ../sections.ts is an ES module and gets @copilotkit/runtime's ESM build. A
// static import here would load the CommonJS build, whose LangGraphAgent is a
// different class (tsc rejects it as an AbstractAgent). import() loads the
// ESM build (CommonJS files can't use top-level await, hence the .then).
const langgraph = import("@copilotkit/runtime/langgraph");

const deploymentUrl = process.env.LANGGRAPH_DEPLOYMENT_URL || "http://localhost:8123";

// HARNESS: the graph of each section this backend implements.
const SECTION_GRAPHS: Partial<Record<Section, string>> = {
  "tool-rendering": "tool_rendering_agent",
  // headless-ui (page 3.2) renders the agent's get_weather (useWeatherCard).
  "headless-ui": "tool_rendering_agent",
  "state-rendering": "shared_state_agent",
  "shared-state": "shared_state_agent",
  streaming: "streaming_agent",
};

// HARNESS: the agent ids each section's app pages use, next to "default".
const SECTION_IDS: Partial<Record<Section, string[]>> = {
  quickstart: ["home"], // generative UI HomeScreen
  "state-rendering": ["sharedStateReadWriteAgent"], // 9.1 ResearchProgress
  "shared-state": ["sharedStateReadWriteAgent"],
  // 9.3 renders `document`, which this backend doesn't have; the page chats
  // with the searches agent.
  streaming: ["sharedStateStreamingAgent"],
  // Not implemented here: these ids reach the plain agent.
  "agent-readonly": ["colleaguesContactAgent"],
  "agent-app-context": ["app-context-graph"],
  "use-interrupt": ["gen-ui-interrupt", "accessAgent", "interruptAgent"],
  "headless-interrupt": ["interrupt-headless"],
};

langgraph.then(({ LangGraphAgent }) => {
  const makeAgent = (graphId: string) =>
    new LangGraphAgent({
      deploymentUrl,
      graphId,
      langsmithApiKey: process.env.LANGSMITH_API_KEY || "",
    });

  serveSections({
    agentsFor: (section) => {
      const graphId = SECTION_GRAPHS[section] ?? "sample_agent";
      const agents: Record<string, ReturnType<typeof makeAgent>> = {
        sample_agent: makeAgent("sample_agent"), // the name the docs register
        default: makeAgent(graphId), // what the RN app uses
      };
      for (const id of SECTION_IDS[section] ?? []) agents[id] = makeAgent(graphId);
      return agents;
    },
    description: `LangGraph API ${deploymentUrl}`,
  });
});
