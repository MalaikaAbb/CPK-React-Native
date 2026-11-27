// Copilot Runtime for the React Native app (MyCopilotApp): it calls
// http://<host>:8200/api/copilotkit and uses the agent ids "default" and
// "home". From docs.copilotkit.ai/langgraph-typescript/quickstart (TypeScript / LangSmith tab) — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (backends/sections.ts), on two
// base paths. The app's menu switch "LangGraph TS base" picks the base:
//   /api/copilotkit/<section>         -> prebuilt base (createAgent, src/agent.ts)
//   /api/copilotkit-custom/<section>  -> custom base (chat_node, src/custom-graph.ts)
// Each section's ids point at that section's graph on the one LangGraph CLI
// server (langgraph.json, :8123):
//   prebuilt: tool-rendering, headless-ui (3.2 renders get_weather) ->
//             tool_rendering_agent; every other section ->
//             sample_agent (plain; its copilotkitMiddleware already covers
//             agent-readonly and agent-app-context?impl=prebuilt)
//   custom:   tool-rendering, headless-ui -> tool_rendering_agent (no custom
//             variant);
//             shared-state, state-rendering -> custom_shared_state_graph;
//             agent-readonly, agent-app-context -> custom_readonly_graph;
//             every other section -> custom_graph (plain)
//   both:     gen-ui-interrupt / interrupt-headless -> interrupt_agent,
//             app-context-graph -> app_context_graph
import { serveSections, type Section } from "../sections.js";

// HARNESS: this folder's package.json says "type": "commonjs", but
// ../sections.ts is an ES module and gets @copilotkit/runtime's ESM build. A
// static import here would load the CommonJS build, whose LangGraphAgent is a
// different class (tsc rejects it as an AbstractAgent). import() loads the
// ESM build (CommonJS files can't use top-level await, hence the .then).
const langgraph = import("@copilotkit/runtime/langgraph");

const deploymentUrl = process.env.LANGGRAPH_DEPLOYMENT_URL || "http://localhost:8123";

// HARNESS: each base's graph per section. Sections not listed use the base's
// plain graph.
const PREBUILT_GRAPHS: Partial<Record<Section, string>> = {
  "tool-rendering": "tool_rendering_agent",
  // headless-ui (page 3.2) renders the agent's get_weather (useWeatherCard).
  "headless-ui": "tool_rendering_agent",
};
const CUSTOM_GRAPHS: Partial<Record<Section, string>> = {
  "tool-rendering": "tool_rendering_agent",
  "headless-ui": "tool_rendering_agent",
  "state-rendering": "custom_shared_state_graph",
  "shared-state": "custom_shared_state_graph",
  "agent-readonly": "custom_readonly_graph",
  "agent-app-context": "custom_readonly_graph",
};

// HARNESS: the agent ids each section's app pages use, next to "default".
// They point at the section's graph.
const SECTION_IDS: Partial<Record<Section, string[]>> = {
  quickstart: ["home"], // generative UI HomeScreen
  "state-rendering": ["sharedStateReadWriteAgent"],
  "shared-state": ["sharedStateReadWriteAgent"],
  streaming: ["sharedStateStreamingAgent"],
  "agent-readonly": ["colleaguesContactAgent"],
  "use-interrupt": ["accessAgent", "interruptAgent"],
};

langgraph.then(({ LangGraphAgent }) => {
  const makeAgent = (graphId: string) =>
    new LangGraphAgent({
      deploymentUrl,
      graphId,
      langsmithApiKey: process.env.LANGSMITH_API_KEY || "",
    });

  const agentsForBase =
    (plainGraph: string, graphs: Partial<Record<Section, string>>) => (section: Section) => {
      const graphId = graphs[section] ?? plainGraph;
      const agents: Record<string, ReturnType<typeof makeAgent>> = {
        sample_agent: makeAgent("sample_agent"), // the name the docs register
        default: makeAgent(graphId), // what the RN app uses
      };
      for (const id of SECTION_IDS[section] ?? []) agents[id] = makeAgent(graphId);

      // HARNESS: the separate graphs, in their own sections.
      if (section === "use-interrupt") agents["gen-ui-interrupt"] = makeAgent("interrupt_agent"); // 8.4
      if (section === "headless-interrupt") agents["interrupt-headless"] = makeAgent("interrupt_agent"); // 9.5
      if (section === "agent-app-context") agents["app-context-graph"] = makeAgent("app_context_graph"); // 7.4 (?impl=graph)
      return agents;
    };

  serveSections({
    agentsFor: agentsForBase("sample_agent", PREBUILT_GRAPHS),
    extraBases: { "/api/copilotkit-custom": agentsForBase("custom_graph", CUSTOM_GRAPHS) },
    description: `LangGraph API ${deploymentUrl}`,
  });
});
