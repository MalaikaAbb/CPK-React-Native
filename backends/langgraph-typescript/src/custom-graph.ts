// CUSTOM-GRAPH BASE (/api/copilotkit-custom). The app's menu switch
// "LangGraph TS base: Custom graph" points every page at this path.
//
// Built from the LangGraph TypeScript React Native pages' custom-node code.
// HARNESS: split per docs section (see runtime.ts) into three graphs that
// share one chat node:
//   - `graph` (langgraph.json `custom_graph`): human-in-the-loop/useInterrupt
//     + headless, frontend-tools.ts only (runChatNode binding
//     `state.copilotkit.actions`, chatNode, compileGraph). The custom base's
//     plain agent: the plain sections and every section without its own
//     custom variant.
//   - `sharedStateGraph` (`custom_shared_state_graph`): shared-state +
//     generative-ui/state-rendering, shared-state-read-write.ts: `Preferences`
//     and the state annotation (`preferences`, `notes`).
//   - `readonlyGraph` (`custom_readonly_graph`): shared-state/agent-readonly,
//     readonly-state.ts: the "App Context" system message built from
//     `state.copilotkit.context`. Also `default` for agent-app-context here.
//
// NOT FROM THE DOCS / CHANGED (harness):
//   - The two pages' `runChatNode` functions are one function: the
//     frontend-tools.ts tool binding, plus readonly-state.ts's context message
//     when `withAppContext` is set (only `readonlyGraph`).
//   - SYSTEM_PROMPT: frontend-tools.ts's. readonly-state.ts uses a
//     `SYSTEM_PROMPT` it never defines.
//   - Model: gpt-5, with `reasoning_effort: "none"` and `temperature: 0`
//     removed (gpt-5 rejects both).
//   - Not integrated: the shared-state page's `set_notes` and its
//     preferences-injecting node ("See src/agent/shared-state-read-write.ts",
//     never shown). So `preferences` and `notes` are kept in state, but
//     nothing writes `notes` or shows `preferences` to the model.
//   - Not integrated: backend tools such as `get_weather`. No page shows this
//     graph's ToolNode loop, so a bound backend tool would never run. The
//     runtime uses the prebuilt `tool_rendering_agent` for tool-rendering.
//   - Not integrated: the streaming fragment (`copilotkitCustomizeConfig` with
//     `write_document`). Its tool, `systemMessage` and `modelWithTools` are
//     never shown for TypeScript.
import type { RunnableConfig } from "@langchain/core/runnables";
import { SystemMessage } from "@langchain/core/messages";
import { Annotation, MemorySaver, START, StateGraph } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import {
  convertActionsToDynamicStructuredTools,
  CopilotKitStateAnnotation,
} from "@copilotkit/sdk-js/langgraph";

// --- shared-state / state-rendering: shared-state-read-write.ts ------------
export interface Preferences {
  name?: string;
  tone?: "formal" | "casual" | "playful";
  language?: string;
  interests?: string[];
}

const SharedStateAnnotation = Annotation.Root({
  ...CopilotKitStateAnnotation.spec,
  preferences: Annotation<Preferences | undefined>,
  notes: Annotation<string[]>,
});

// HARNESS: the frontend-tools.ts / readonly-state.ts graphs keep only the
// CopilotKit state (no `preferences` / `notes`).
const AgentStateAnnotation = Annotation.Root({
  ...CopilotKitStateAnnotation.spec,
});

export type AgentState = typeof AgentStateAnnotation.State;

// --- frontend-tools.ts -----------------------------------------------------
// CopilotKit forwards frontend tools to the agent via
// `state.copilotkit.actions`. `CopilotKitStateAnnotation` adds that
// channel to your graph's state; `convertActionsToDynamicStructuredTools`
// turns the forwarded action schemas into LangChain tools you can bind
// at model-invocation time.
const SYSTEM_PROMPT = "You are a helpful, concise assistant.";

async function runChatNode(
  state: AgentState,
  config: RunnableConfig,
  model: ChatOpenAI,
  withAppContext = false, // HARNESS: only readonlyGraph adds the context message
) {
  const modelWithTools = model.bindTools!([
    ...convertActionsToDynamicStructuredTools(state.copilotkit?.actions ?? []),
  ]);

  // --- readonly-state.ts ---------------------------------------------------
  // Inject read-only context from useAgentContext / useCopilotReadable.
  // Mirrors the `createAppContextBeforeAgent` logic in CopilotKitMiddleware:
  // context may be a string or an object — stringify it and prepend as a
  // system message right after the main system prompt.
  const appContext = withAppContext ? state.copilotkit?.context : undefined;
  const isEmptyContext =
    !appContext ||
    (typeof appContext === "string" && appContext.trim() === "") ||
    (typeof appContext === "object" && Object.keys(appContext).length === 0);

  const systemMessages: SystemMessage[] = [
    new SystemMessage({ content: SYSTEM_PROMPT }),
  ];
  if (!isEmptyContext) {
    const contextContent =
      typeof appContext === "string"
        ? appContext
        : JSON.stringify(appContext, null, 2);
    systemMessages.push(
      new SystemMessage({ content: `App Context:\n${contextContent}` }),
    );
  }

  const response = await modelWithTools.invoke(
    [...systemMessages, ...state.messages],
    config,
  );
  return { messages: response };
}

async function chatNode(state: AgentState, config: RunnableConfig) {
  return runChatNode(
    state,
    config,
    new ChatOpenAI({
      model: "gpt-5",
    }),
  );
}

function compileGraph(node: typeof chatNode) {
  return new StateGraph(AgentStateAnnotation)
    .addNode("chat_node", node)
    .addEdge(START, "chat_node")
    .addEdge("chat_node", "__end__")
    .compile({ checkpointer: new MemorySaver() });
}

export const graph = compileGraph(chatNode);

// HARNESS: the shared-state / state-rendering graph: the same node on the
// shared-state-read-write.ts annotation.
export const sharedStateGraph = new StateGraph(SharedStateAnnotation)
  .addNode("chat_node", chatNode)
  .addEdge(START, "chat_node")
  .addEdge("chat_node", "__end__")
  .compile({ checkpointer: new MemorySaver() });

// HARNESS: the agent-readonly graph: the same node plus readonly-state.ts's
// "App Context" message.
export const readonlyGraph = compileGraph((state, config) =>
  runChatNode(state, config, new ChatOpenAI({ model: "gpt-5" }), true),
);
