// docs.copilotkit.ai/langgraph-typescript/quickstart (bring your own) — TypeScript tab.
// Model: gpt-5 instead of the docs' gpt-6-luna.
//
// PREBUILT BASE (/api/copilotkit). This is the docs' TypeScript `createAgent` +
// `copilotkitMiddleware` agent from
// /react-native/langgraph-typescript/agent-app-context?impl=prebuilt. It
// replaces the quickstart's single-node `mock_llm` graph.
//
// HARNESS: split per docs section (see runtime.ts). This file builds two graphs:
//   - `graph` (langgraph.json `sample_agent`): the plain agent, exactly the
//     prebuilt page's code with `tools: []`. It serves the plain sections and
//     every section this base doesn't implement. Its copilotkitMiddleware
//     forwards the app's frontend tools (frontend-tools, human-in-the-loop,
//     governed-actions' approval card) and adds the useAgentContext entries
//     to the prompt (shared-state/agent-readonly, agent-app-context?impl=prebuilt).
//   - `toolRenderingGraph` (langgraph.json `tool_rendering_agent`): the same
//     agent plus generative-ui/tool-rendering's `getWeather`
//     (src/agent/tool-rendering.ts). The tool-rendering and headless-ui
//     sections use it (page 3.2 renders get_weather too).
// The custom-graph base (src/custom-graph.ts) holds the pages' custom-node
// code. The app's menu switch picks between the two bases.
//
// NOT FROM THE DOCS / CHANGED (harness):
//   - Tool rendering: only `getWeather` from its file. The concierge
//     SYSTEM_PROMPT names tools the page never defines (flights, stocks,
//     d20), and the page builds no graph with them, so they are left out
//     along with the file's unused imports and state annotation.
//   - No checkpointer: the LangGraph API server (langgraph-cli) supplies
//     persistence, as the prebuilt page says for LangSmith deployments.
import { z } from "zod";
import { tool } from "@langchain/core/tools";
import { createAgent } from "langchain";
import { copilotkitMiddleware } from "@copilotkit/sdk-js/langgraph";

// --- generative-ui/tool-rendering: src/agent/tool-rendering.ts -------------
const getWeather = tool(
  async ({ location }) => ({
    city: location,
    temperature: 68,
    humidity: 55,
    wind_speed: 10,
    conditions: "Sunny",
  }),
  {
    name: "get_weather",
    description: "Get the current weather for a given location.",
    schema: z.object({
      location: z.string().describe("City name"),
    }),
  },
);

// --- agent-app-context?impl=prebuilt: agent-js/src/agent.ts ---------------
// HARNESS: the plain agent (`sample_agent`), with the page's `tools: []`.
export const graph = createAgent({
  model: "openai:gpt-5",
  tools: [],  // Backend tools go here
  middleware: [copilotkitMiddleware],
  systemPrompt: "You are a helpful assistant.",
});

// HARNESS: the tool-rendering section's agent (`tool_rendering_agent`): the
// same createAgent, with the tool-rendering page's backend tool.
export const toolRenderingGraph = createAgent({
  model: "openai:gpt-5",
  tools: [getWeather],
  middleware: [copilotkitMiddleware],
  systemPrompt: "You are a helpful assistant.",
});
