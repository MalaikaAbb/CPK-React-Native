// docs.copilotkit.ai/react-native/langgraph-typescript/agent-app-context?impl=graph
// ("Custom graph" option), TypeScript tabs — agent-js/src/agent.ts, steps
// "Set up your agent state" and "Consume the data in your LangGraph agent".
//
// Graph `app_context_graph`, registered by the runtime as `app-context-graph`.
// The ?impl=prebuilt option is src/agent.ts (`default`). App page 7.4 switches
// between the two.
//
// NOT FROM THE DOCS / CHANGED (harness):
//   - The `RunnableConfig` import. The page uses the type without importing it.
//   - The graph wiring, which the page doesn't show. It's the quickstart's
//     (START -> chat_node -> END). No checkpointer: the LangGraph API server
//     supplies one.
//   - Model: gpt-5 instead of gpt-6-luna, with `reasoning_effort: "none"`
//     removed.
import type { RunnableConfig } from "@langchain/core/runnables";
import { SystemMessage } from "@langchain/core/messages";
import { ChatOpenAI } from "@langchain/openai";
import { END, START, StateGraph, StateSchema } from "@langchain/langgraph";
import { CopilotKitStateSchema } from "@copilotkit/sdk-js/langgraph";

// This is the state of the agent.
// It inherits from the CopilotKitState properties from CopilotKit.
export const AgentStateSchema = new StateSchema({
  // ... Your defined state properties
  ...CopilotKitStateSchema.fields,
});
export type AgentState = typeof AgentStateSchema.State;

async function chat_node(state: AgentState, config: RunnableConfig) {
  // Extract the colleagues from CopilotKit context
  const copilotKitContext = state.copilotkit.context
  const colleaguesContextItem = copilotKitContext.find(contextItem => contextItem.description === "The current user's colleagues")

  // The value is a JSON string, so parse it to read the fields
  const colleagues = colleaguesContextItem ? JSON.parse(colleaguesContextItem.value) : [];

  // Now each entry is an object, so colleague.name works
  const colleagueList = colleagues.map((c) => `${c.name} (${c.role})`).join(", ");

  // Provide the list of colleagues to the LLM
  const systemMessage = new SystemMessage({
    content: `
      You are a helpful assistant that can help emailing colleagues.
      The user's colleagues are: ${colleagueList}
    `,
  });

  const response = await new ChatOpenAI({ model: "gpt-5" }).invoke(
    [systemMessage, ...state.messages],
    config
  );

  return {
    ...state,
    messages: response,
  };
}

// HARNESS: graph wiring (not on the page), the same shape as the quickstart's.
export const graph = new StateGraph(AgentStateSchema)
  .addNode("chat_node", chat_node)
  .addEdge(START, "chat_node")
  .addEdge("chat_node", END)
  .compile();
