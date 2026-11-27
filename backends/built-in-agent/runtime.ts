// Copilot Runtime for the React Native app (MyCopilotApp): it calls
// http://<host>:8200/api/copilotkit/<section> and uses the agent ids "default"
// and "home". From docs.copilotkit.ai/quickstart — the docs' Next.js route with the
// BuiltInAgent, served with createCopilotNodeListener instead. The BuiltInAgent
// runs inside this process and calls the model directly: there is no separate
// agent server. The docs' route has no Intelligence options.
// Model: openai:gpt-5 instead of the docs' openai:gpt-6-luna.
//
// Plus, from the React Native Built-in Agent docs:
//   generative-ui/tool-rendering -> get_weather server tool (defineTool, as on
//                                   /react-native/built-in-agent/server-tools)
//   shared-state                 -> prompt: SYSTEM_PROMPT (state tools are automatic)
//   model-selection and
//   advanced-configuration       -> maxSteps, providerOptions, temperature,
//                                   overridableProperties
// HARNESS: each of these is its own BuiltInAgent, served only in its docs
// section (serveSections, one Copilot Runtime per section). The plain sections
// share the docs' quickstart BuiltInAgent.
import { BuiltInAgent, defineTool } from "@copilotkit/runtime/v2";
import { z } from "zod";
import { serveSections, type Section } from "../sections.js";

// ---- shared-state: the docs pass `prompt: SYSTEM_PROMPT` but never define it.
// A generic prompt, as you chose (not from the docs).
const SYSTEM_PROMPT = "You are a helpful assistant.";

// ---- tool-rendering: "The matching backend must expose a tool named
// `get_weather` and return structured data." The page's own sample is a TanStack
// AI `toolDefinition` named "weather"; as you chose, this follows the
// server-tools page's `defineTool` getWeather instead (same body), named
// `get_weather` so the app's useRenderTool("get_weather") card matches it.
const getWeather = defineTool({
  name: "get_weather",
  description: "Get the current weather for a location",
  parameters: z.object({
    location: z.string().describe("The location's name"),
  }),
  execute: async ({ location }) => {
    // Your implementation here
    return { temperature: 72, condition: "sunny", location };
  },
});

const model = process.env.BUILT_IN_AGENT_MODEL ?? "openai:gpt-5";

// HARNESS: one agent per docs section (../sections.ts). These used to be one
// merged BuiltInAgent on every page, so the weather tool, the shared-state
// prompt and the advanced options reached the plain chat pages too.

// ---- quickstart: the docs' BuiltInAgent config, as written. The one plain
// agent behind every plain section and every section this backend doesn't
// implement.
const builtInAgent = new BuiltInAgent({
  model,
});

// ---- tool-rendering: get_weather.
const toolRenderingAgent = new BuiltInAgent({
  model,
  tools: [getWeather],
  // HARNESS: advanced-configuration's multi-step tool calling, kept here so the
  // agent answers after the tool result (the default stops after one step).
  maxSteps: 5,
});

// ---- shared-state: `prompt: SYSTEM_PROMPT`. Config mode adds the
// AGUISendStateSnapshot / AGUISendStateDelta tools on every run.
const sharedStateAgent = new BuiltInAgent({
  model,
  prompt: SYSTEM_PROMPT,
  // HARNESS: advanced-configuration's maxSteps, kept so the agent still replies
  // after a state tool call.
  maxSteps: 5,
});

// ---- model-selection: "model" in overridableProperties (the app's 12.1 page
// sends `properties={{ model }}`), with the rest of the advanced-configuration
// page's options, which the model-selection page builds on.
const modelSelectionAgent = new BuiltInAgent({
  model,
  // ---- advanced-configuration: multi-step tool calling
  maxSteps: 5,
  // ---- advanced-configuration: provider-specific options (OpenAI reasoning effort)
  providerOptions: {
    openai: { reasoningEffort: "high" },
  },
  // ---- advanced-configuration: overridable properties. "model" is what the
  // model-selection page needs.
  temperature: 0.5,
  overridableProperties: ["model", "temperature", "prompt"],
});

function agentsFor(section: Section): Record<string, BuiltInAgent> {
  switch (section) {
    case "tool-rendering":
    // HARNESS: headless-ui (page 3.2) renders the agent's get_weather tool
    // (useWeatherCard), so it shares the tool-rendering agent.
    case "headless-ui":
      return { default: toolRenderingAgent };
    case "shared-state":
      // 7.1 uses `default`; 9.2 (the same NotesCard + language page) uses
      // sharedStateReadWriteAgent.
      return { default: sharedStateAgent, sharedStateReadWriteAgent: sharedStateAgent };
    case "model-selection":
      return { default: modelSelectionAgent };
    default:
      // Plain sections, and the sections this backend doesn't implement.
      return {
        default: builtInAgent, // the name the docs register (and what the RN app uses)
        home: builtInAgent, // generative UI HomeScreen
      };
  }
}

serveSections({
  agentsFor,
  description: `BuiltInAgent (in-process, ${model})`,
});
