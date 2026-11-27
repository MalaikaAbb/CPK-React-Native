// docs.copilotkit.ai/strands-typescript/quickstart (bring your own) — TypeScript tab.
// Model: gpt-5 instead of the docs' gpt-6-luna.
//
// Plus, from /react-native/strands-typescript/generative-ui/tool-rendering:
// the get_weather tool (src/agent/tools.ts), passed to the agent.
// Plus, from /react-native/strands-typescript/shared-state: set_notes, the
// toolBehaviors config and ShowcaseStrandsAgent (src/agent/agent.ts, state.ts).
// Plus, from /react-native/strands-typescript/human-in-the-loop/useInterrupt:
// the dedicated interrupt agent (src/agent/interrupt-agent.ts) at /interrupt.
// HARNESS: each of these is its own agent at its own path (below); the
// quickstart agent at "/" has none of them.
import { Agent } from "@strands-agents/sdk";
import { OpenAIModel } from "@strands-agents/sdk/models/openai";
import {
  addStrandsExpressEndpoint,
  createStrandsApp,
} from "@ag-ui/aws-strands/server";
import { StrandsAgent } from "@ag-ui/aws-strands";
import { getWeather, setNotes } from "./src/agent/tools.js";
import { ShowcaseStrandsAgent, config } from "./src/agent/agent.js";
import { interruptAguiAgent } from "./src/agent/interrupt-agent.js";

// Setup your Strands agent
const model = new OpenAIModel({
  apiKey: process.env.OPENAI_API_KEY ?? "",
  modelId: "gpt-5",
});

// HARNESS: one Strands agent per docs section, each on its own path of this
// server (runtime.ts points each section at its path). They used to be one
// merged agent at "/", so every page got get_weather, set_notes and the
// shared-state prompt.
//   /                the quickstart agent (plain sections)
//   /tool-rendering  get_weather (also headless-ui)
//   /shared-state    set_notes, toolBehaviors, ShowcaseStrandsAgent
//   /interrupt       the dedicated interrupt agent (gen-ui-interrupt)

const agent = new Agent({
  model,
  systemPrompt: "You are a helpful AI assistant.",
});

await agent.initialize();

// Wrap with AG-UI integration
const aguiAgent = new StrandsAgent({
  agent,
  name: "strands_agent",
});

// ---- /react-native/strands-typescript/generative-ui/tool-rendering
const toolRenderingAgent = new Agent({
  model,
  systemPrompt: "You are a helpful AI assistant.",
  tools: [getWeather],
});

await toolRenderingAgent.initialize();

const toolRenderingAguiAgent = new StrandsAgent({
  agent: toolRenderingAgent,
  name: "strands_agent_tool_rendering",
});

// ---- /react-native/strands-typescript/shared-state
const sharedStateAgent = new Agent({
  model,
  // HARNESS ADDITION: the shared-state page says to explain the copied state in
  // the system prompt (same wording as the Python strands backend).
  systemPrompt:
    "You are a helpful AI assistant. " +
    "A context entry named 'Current user preferences' holds settings the " +
    "user chose in the app (for example tone: concise means keep answers " +
    "short); follow them. The app shows a notes panel: to remember " +
    "something, call set_notes with the full updated list of notes.",
  tools: [setNotes],
});

await sharedStateAgent.initialize();

const sharedStateAguiAgent = new ShowcaseStrandsAgent({
  agent: sharedStateAgent,
  name: "strands_agent_shared_state",
  config,
});

// Create the Express app
const app = await createStrandsApp(aguiAgent, { path: "/" });

// HARNESS WIRING: the section agents and the dedicated interrupt agent on the
// same server. The runtime serves /interrupt as "gen-ui-interrupt".
// createStrandsApp already parses JSON app-wide, so no route body parser is needed.
addStrandsExpressEndpoint(app, toolRenderingAguiAgent, { path: "/tool-rendering" });
addStrandsExpressEndpoint(app, sharedStateAguiAgent, { path: "/shared-state" });
addStrandsExpressEndpoint(app, interruptAguiAgent, { path: "/interrupt" });

app.listen(8000, () => {
  console.log("Agent listening on http://localhost:8000");
});
