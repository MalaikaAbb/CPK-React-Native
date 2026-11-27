// docs.copilotkit.ai/deepagents/quickstart — TypeScript tab (LangGraph CLI).
// Model: openai:gpt-5 instead of the docs' openai:gpt-6-luna (in every snippet below).
//
// Plus the TypeScript snippets of the React Native Deep Agents docs.
// HARNESS: split per docs section (see runtime.ts). Each docs page gets its own
// Deep Agent, a separate graph in langgraph.json on the one LangGraph CLI server:
//   agent               (sample_agent)          quickstart, as the docs write it:
//                                               the plain agent for every section
//                                               without its own agent
//   toolRenderingAgent  (tool_rendering_agent)  generative-ui/tool-rendering (and
//                                               headless-ui, page 3.2) ->
//                                               its getWeather (70 degrees)
//   sharedStateAgent    (shared_state_agent)    shared-state and
//                                               generative-ui/state-rendering ->
//                                               languageStateMiddleware +
//                                               createCopilotkitMiddleware({ exposeState })
//                                               (the same code on both pages)
//   streamingAgent      (streaming_agent)       shared-state/streaming -> searches
//                                               state, report_research_progress,
//                                               stateStreamingMiddleware
// Every agent keeps the Deep Agents built-ins (file tools, write_todos, task):
// createDeepAgent adds them, as in the quickstart.
// useInterrupt is skipped, as you chose.
import { ToolMessage } from "@langchain/core/messages";
import { tool as coreTool, type ToolRuntime } from "@langchain/core/tools";
import { Command } from "@langchain/langgraph";
import {
    copilotkitMiddleware,
    createCopilotkitMiddleware,
    zodState,
} from "@copilotkit/sdk-js/langgraph";
import {
    stateItem,
    stateStreamingMiddleware,
} from "@copilotkit/sdk-js/langgraph-middlewares";
import { createDeepAgent } from "deepagents";
import { createMiddleware, tool } from "langchain";
import { z } from "zod";

// ---- quickstart
const quickstartGetWeather = tool(
    async ({ location }) => `The weather in ${location} is sunny.`,
    {
        name: "get_weather",
        description: "Get the weather for a given location.",
        schema: z.object({ location: z.string().describe("The location to get the weather for") }),
    }
);

export const agent = createDeepAgent({
    model: "openai:gpt-5",
    tools: [quickstartGetWeather],
    middleware: [copilotkitMiddleware],
    systemPrompt: "You are a helpful research assistant.",
});

// ---- tool-rendering
// (HARNESS: the quickstart's tool is renamed `quickstartGetWeather` above, so
// both can live in this file. Each agent gets one `get_weather`.)
const getWeather = tool(
    (args) => {
        return `The weather for ${args.location} is 70 degrees.`;
    },
    {
        name: "get_weather",
        description: "Get the weather for a given location.",
        schema: z.object({
            location: z.string().describe("The location to get weather for"),
        }),
    }
);

// ---- state-rendering / shared-state
// Define the state as a middleware. The default flows through automatically.
export const languageStateMiddleware = createMiddleware({
    name: "AgentState",
    stateSchema: z.object({
        language: zodState(z.enum(["english", "spanish"]).default("english")),
    }),
});

// ---- shared-state/streaming
// (`tool` from @langchain/core/tools is imported as `coreTool`, because the
// tool-rendering snippet imports `tool` from "langchain" into the same file.)
const SearchSchema = z.object({
    query: z.string(),
    done: z.boolean(),
});
type Search = z.infer<typeof SearchSchema>;

const SearchesStateSchema = z.object({
    searches: z.array(SearchSchema),
});

const searchesStateMiddleware = createMiddleware({
    name: "SearchesState",
    stateSchema: z.object({
        searches: zodState(z.array(SearchSchema).default(() => [])),
    }),
});

const reportResearchProgress = coreTool(
    (
        input: { searches: Search[] },
        runtime: ToolRuntime<typeof SearchesStateSchema>,
    ) =>
        new Command({
            update: {
                searches: input.searches,
                messages: [
                    new ToolMessage({
                        content: "Research progress saved.",
                        tool_call_id: runtime.toolCallId,
                    }),
                ],
            },
        }),
    {
        name: "report_research_progress",
        description:
            "Report the current research tasks and completion status.",
        schema: z.object({ searches: z.array(SearchSchema) }),
    },
);

// HARNESS: the tool-rendering section's agent: the quickstart agent with the
// tool-rendering page's get_weather in place of the quickstart's.
export const toolRenderingAgent = createDeepAgent({
    model: "openai:gpt-5",
    tools: [getWeather],
    middleware: [copilotkitMiddleware],
    systemPrompt: "You are a helpful research assistant.",
});

// HARNESS: the shared-state / state-rendering agent. Its prompt is the
// quickstart's sentence plus the shared-state page's sentences.
export const sharedStateAgent = createDeepAgent({
    model: "openai:gpt-5",
    middleware: [
        languageStateMiddleware,
        createCopilotkitMiddleware({ exposeState: ["language"] }),
    ],
    systemPrompt:
        "You are a helpful research assistant. Current agent state contains " +
        "language. Always answer in that language.",
});

// HARNESS: the streaming agent. Its prompt is the quickstart's sentence plus
// the streaming page's sentence. The quickstart's copilotkitMiddleware sits
// where the merged agent had the shared-state page's exposeState one.
export const streamingAgent = createDeepAgent({
    model: "openai:gpt-5",
    tools: [reportResearchProgress],
    middleware: [
        searchesStateMiddleware,
        copilotkitMiddleware,
        stateStreamingMiddleware(
            stateItem({
                stateKey: "searches",
                tool: "report_research_progress",
                toolArgument: "searches",
            }),
        ),
    ],
    systemPrompt:
        "You are a helpful research assistant. Use report_research_progress " +
        "to show each task and mark it done when complete.",
});
