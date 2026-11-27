// TEST HARNESS (not from the docs): which menu pages to test on each backend.
// From backends/README.md, "Feature coverage". Pages are referenced by their id
// in App.tsx's SECTIONS. Nothing is duplicated: one page can be listed under
// many frameworks.
//
// COMMON_PAGE_IDS (the 1.x, 2.x and 3.x plain chat pages, 4.1 attachments,
// 5.1 frontend tools, 6.1 components as tools, 6.3-6.6 generative UI
// components (surfaces, catalogs, state and actions, transports), 7.1-7.3 shared state / render
// state / read-only context, and 8.1 / 8.3 human in the loop) are listed under
// every framework. A framework's own
// entry for one of them still adds its note.

export type FrameworkPage = {
  id: string;
  // Shown under the page title on that framework's screen only.
  note?: string;
};

export type Framework = {
  id: string;
  name: string;
  folder: string; // backends/<folder>
  // Replaces "Run backends/<folder> ..." at the top of the framework's screen,
  // for a backend that lives outside backends/ (Agent Spec).
  runText?: string;
  language: string;
  pages: FrameworkPage[];
  // Extra hint shown at the top of the framework's screen.
  hint?: string;
};

export const COMMON_PAGE_IDS = [
  "qs-chat",
  "qs-provider",
  "qs-compose",
  "qs-hooks",
  "qs-genui-chat",
  "qs-genui-home",
  "pb-dropin",
  "pb-styled",
  "pb-sheet",
  "pb-popup",
  "pb-sidebar",
  "laf-md",
  "laf-headless",
  "att",
  "ft",
  "gu-tool-based",
  "gu-surfaces",
  "gu-catalogs",
  "gu-state-actions",
  "gu-transports",
  "ss",
  "ss-app",
  "ss-ro",
  "hitl",
  "hitl-gov",
];

export const FRAMEWORKS: Framework[] = [
  // The app's default backend: ag-ui/integrations/agent-spec/python/ag_ui_agentspec
  // + src/api/copilotkit/server.ts. Docs: /react-native/agent-spec/*. Notes from
  // README.md, "Agent Spec backend: what can work" (the runner uses only the
  // messages: no undeclared frontend tools, context, state or interrupts).
  // Not linked: generative-ui/state-rendering and shared-state/streaming (9.1 /
  // 9.3 use Mastra agent ids); /agent-spec/langgraph and /wayflow pick the
  // runner in main.py (`runtime = "langgraph"  # or "wayflow"`), no app page.
  {
    id: "agent-spec",
    name: "Agent Spec",
    folder: "agent-spec",
    language: "Python",
    runText:
      "Run ag-ui/integrations/agent-spec/python/ag_ui_agentspec (uv run python main.py) and " +
      "MyCopilotApp/src/api/copilotkit/server.ts (see backends/README.md, \"Agent Spec\"), then open a page.",
    hint: "Runner: main.py's `runtime = \"langgraph\"` (or \"wayflow\").",
    pages: [
      { id: "qs-compose", note: "Expected broken: composeStage is not a ClientTool in main.py" },
      { id: "qs-hooks", note: "Expected broken: tool not declared in main.py" },
      { id: "qs-genui-chat", note: "Expected broken: frontend tools and context ignored" },
      { id: "qs-genui-home", note: "Expected broken: frontend tools and context ignored" },
      { id: "att", note: "Works if the model accepts images" },
      { id: "ft", note: "Expected broken: tools not declared in main.py" },
      { id: "gu-tool-based", note: "Expected broken: tool not declared in main.py" },
      { id: "gu-rendering", note: "get_weather is a server tool in main.py" },
      { id: "gu-surfaces", note: "Expected broken: render_ui is a frontend tool" },
      { id: "gu-catalogs", note: "Expected broken: render_ui is a frontend tool" },
      { id: "gu-state-actions", note: "Expected broken: render_ui is a frontend tool" },
      { id: "gu-transports", note: "Expected broken: render_ui is a frontend tool" },
      { id: "ss", note: "Expected broken: shared state ignored" },
      { id: "ss-app", note: "Board renders locally; the agent ignores state" },
      { id: "ss-ro", note: "Expected broken: context ignored" },
      { id: "hitl", note: "schedule_meeting is a ClientTool in main.py" },
      { id: "hitl-int", note: "Expected broken: the agent never emits an interrupt" },
      { id: "hitl-gov", note: "Expected broken: tool and interrupt not supported" },
    ],
  },
  {
    id: "langgraph-python",
    name: "LangGraph",
    folder: "langgraph-python",
    language: "Python",
    hint: "Guardrails (PII redaction) apply to every \"default\" page.",
    pages: [
      { id: "gu-rendering" },
      { id: "ss-ro" },
      { id: "ss-app-ctx", note: "Both options" },
      { id: "hitl-gov", note: "Both halves: interrupt card and tool-call card" },
      { id: "hitl-strands-int" },
      { id: "m-state-rendering", note: "Status line only" },
      { id: "m-streaming" },
      { id: "m-headless-int" },
    ],
  },
  {
    id: "langgraph-typescript",
    name: "LangGraph",
    folder: "langgraph-typescript",
    language: "TypeScript",
    hint: "Pick the base graph for \"default\" above, then open a page.",
    pages: [
      { id: "gu-rendering", note: "Prebuilt base" },
      { id: "ss", note: "Custom graph base: state is kept, nothing writes notes" },
      { id: "ss-ro", note: "Either base" },
      { id: "ss-app-ctx", note: "Both options" },
      { id: "hitl" },
      { id: "hitl-gov", note: "Tool-call card only" },
      { id: "hitl-strands-int" },
      { id: "m-state-rendering", note: "Custom graph base" },
      { id: "m-headless-int" },
    ],
  },
  {
    id: "deepagents",
    name: "Deep Agents",
    folder: "deepagents",
    language: "Python",
    pages: [
      { id: "gu-rendering" },
      { id: "ss", note: "language, shown in the raw agent.state line" },
      { id: "m-streaming" },
    ],
  },
  {
    id: "deepagents-typescript",
    name: "Deep Agents",
    folder: "deepagents-typescript",
    language: "TypeScript",
    pages: [
      { id: "gu-rendering", note: "String result, no temperature card" },
      { id: "ss", note: "language" },
      { id: "m-state-rendering", note: "Shows \"Idle\"" },
    ],
  },
  {
    id: "mastra",
    name: "Mastra",
    folder: "mastra",
    language: "TypeScript",
    pages: [
      { id: "gu-rendering" },
      { id: "hitl" },
      { id: "hitl-strands-int" },
      { id: "m-state-rendering" },
      { id: "m-shared-state" },
      { id: "m-streaming" },
      { id: "m-readonly", note: "No colleagues sent" },
      { id: "m-headless-int" },
      { id: "m-int-handler" },
      { id: "m-int-panels" },
    ],
  },
  {
    id: "built-in-agent",
    name: "Built-in agent",
    folder: "built-in-agent",
    language: "TypeScript",
    pages: [{ id: "gu-rendering" }, { id: "ss" }, { id: "bia-model" }],
  },
  {
    id: "google-adk",
    name: "Google ADK",
    folder: "google-adk",
    language: "Python",
    pages: [
      { id: "gu-rendering" },
      { id: "ss-app-ctx", note: "\"Prebuilt agent\" option" },
      { id: "m-streaming" },
    ],
  },
  {
    id: "google-antigravity",
    name: "Google Antigravity",
    folder: "google-antigravity",
    language: "Python",
    pages: [{ id: "gu-rendering" }, { id: "ss" }, { id: "ss-ro" }],
  },
  {
    id: "strands",
    name: "Strands",
    folder: "strands",
    language: "Python",
    pages: [
      { id: "gu-rendering" },
      { id: "ss" },
      { id: "hitl" },
      { id: "hitl-strands-int" },
      { id: "m-headless-int", note: 'Title shows "a call": the topic is in metadata, not message' },
    ],
  },
  {
    id: "strands-typescript",
    name: "Strands",
    folder: "strands-typescript",
    language: "TypeScript",
    pages: [{ id: "gu-rendering" }, { id: "hitl-strands-int" }],
  },
  {
    id: "claude-sdk-python",
    name: "Claude Agent SDK",
    folder: "claude-sdk-python",
    language: "Python",
    pages: [
      { id: "gu-rendering" },
      { id: "ss" },
      { id: "hitl-gov", note: "Tool-call card only" },
      { id: "m-streaming" },
      { id: "ms-meeting" },
    ],
  },
  {
    id: "claude-sdk-typescript",
    name: "Claude Agent SDK",
    folder: "claude-sdk-typescript",
    language: "TypeScript",
    pages: [
      { id: "gu-rendering" },
      { id: "ss" },
      { id: "m-state-rendering" },
      { id: "m-shared-state" },
      { id: "m-streaming" },
      { id: "ms-meeting" },
    ],
  },
  {
    id: "openai-agents-python",
    name: "OpenAI Agents SDK",
    folder: "openai-agents-python",
    language: "Python",
    pages: [
      { id: "gu-rendering" },
      { id: "ss" },
      { id: "m-state-rendering" },
      { id: "m-shared-state" },
      { id: "m-streaming" },
    ],
  },
  {
    id: "pydantic-ai",
    name: "Pydantic AI",
    folder: "pydantic-ai",
    language: "Python",
    pages: [
      { id: "gu-rendering" },
      { id: "hitl-gov", note: "Tool-call card only" },
      { id: "m-shared-state" },
      { id: "m-readonly", note: "No colleagues sent" },
      { id: "ms-meeting" },
    ],
  },
  {
    id: "ag2",
    name: "AG2",
    folder: "ag2",
    language: "Python",
    pages: [
      { id: "gu-rendering" },
      { id: "ss" },
      { id: "ss-ro" },
      { id: "hitl" },
      { id: "hitl-gov" },
      { id: "ag2-favorites" },
    ],
  },
  {
    id: "agno",
    name: "Agno",
    folder: "agno",
    language: "Python",
    pages: [{ id: "gu-tool-based" }, { id: "gu-rendering" }],
  },
  {
    id: "llamaindex",
    name: "LlamaIndex",
    folder: "llamaindex",
    language: "Python",
    pages: [
      { id: "gu-rendering", note: "String result, no temperature card" },
      { id: "ss" },
    ],
  },
  {
    id: "ms-agent-python",
    name: "MS Agent Framework",
    folder: "ms-agent-python",
    language: "Python",
    pages: [
      { id: "gu-rendering" },
      { id: "ss" },
      { id: "ss-ro" },
      { id: "ss-app-ctx" },
      { id: "m-streaming" },
      { id: "msa-meeting" },
    ],
  },
  {
    id: "ms-agent-dotnet",
    name: "MS Agent Framework",
    folder: "ms-agent-dotnet",
    language: ".NET",
    pages: [
      { id: "gu-rendering", note: "20° card" },
      { id: "ss", note: "Read path only: the UI's state is echoed back" },
      { id: "ss-ro" },
      { id: "ss-app-ctx" },
      { id: "m-state-rendering", note: "Read path only" },
      { id: "m-streaming", note: "observed_steps route; the page shows nothing" },
      { id: "msa-meeting" },
    ],
  },
  {
    id: "ms-agent-harness-dotnet",
    name: "MS Agent Harness",
    folder: "ms-agent-harness-dotnet",
    language: ".NET",
    pages: [
      { id: "gu-rendering" },
      { id: "ss", note: "Read path only: the UI's state is echoed back" },
      { id: "ss-ro" },
      { id: "hitl" },
      { id: "ms-meeting" },
    ],
  },
];
