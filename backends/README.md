# Quickstart agent backends for MyCopilotApp

Twenty quickstart backends, one folder per framework: nineteen "bring your own agent" ones, plus the built-in agent. Each one connects to the React Native app in `../MyCopilotApp` **without any frontend change**.

All twenty also include backend code for extra docs sections: tool rendering, components as tools, shared state, streaming, read-only context, agent app context, human-in-the-loop, guardrails and (built-in agent) model selection. See [Feature coverage](#feature-coverage) for which app pages to test on each.

The app calls `http://10.0.2.2:8200/api/copilotkit/<section>` (the emulator's address for the host's `localhost:8200`). `<section>` is the docs page of the open page, for example `markdown` or `streaming`. Most pages use the agent id `default`. So each folder contains two things:

1. **The agents:** the docs' quickstart agent as written, used by every page without backend tools, plus one agent per docs section with backend tools, each on its own path of the same agent server. See [Per-section agents](#per-section-agents).
2. **`runtime.ts`:** a Copilot Runtime on port **8200** that serves one runtime per section at `/api/copilotkit/<section>`, using the shared `sections.ts`. In each section, `default` (and that section's other ids) points at that section's agent. The bare `/api/copilotkit` path serves the quickstart section.

The runtimes use the same shape as `MyCopilotApp/src/api/copilotkit/server.ts` (`createCopilotNodeListener`, `cors: true`). They have two differences from the docs' Next.js route:

- **No Intelligence.** The `intelligence` and `identifyUser` options are dropped, following the docs' "Running without the Intelligence Platform?" callout. The runtime runs in SSE mode with an in-memory runner.
- **A plain Node server** instead of a Next.js route.

| Folder | Docs page | Agent server | Runtime → agent URL | Key needed |
| --- | --- | --- | --- | --- |
| `mastra/` | /mastra/quickstart | runs inside the runtime | `MastraAgent.getLocalAgents` (in-process) | `OPENAI_API_KEY` |
| `strands/` | /strands/quickstart (Python) | `uv run main.py` on :8000 | `http://localhost:8000` | `OPENAI_API_KEY` |
| `claude-sdk-python/` | /claude-sdk-python/quickstart | uvicorn on :8000 | `http://localhost:8000` | `ANTHROPIC_API_KEY` in `.env` |
| `pydantic-ai/` | /pydantic-ai/quickstart | `uv run main.py` on :8000 | `http://localhost:8000/` | `OPENAI_API_KEY` |
| `ag2/` | /ag2/quickstart ("Connect your own AG2 agent") | uvicorn on :8000 | `http://localhost:8000/chat` | `OPENAI_API_KEY` |
| `openai-agents-python/` | /openai-agents-python/quickstart | uvicorn on :8000 | `http://localhost:8000/agent` | `OPENAI_API_KEY` in `.env` |
| `langgraph-python/` | /langgraph-python/quickstart (Python, FastAPI tab) | `uv run main.py` on **:8123** | `HttpAgent` → `http://localhost:8123` | `OPENAI_API_KEY` in `.env` |
| `langgraph-typescript/` | /langgraph-typescript/quickstart (TypeScript tab) | `npm run dev` (LangGraph CLI) on **:8123** | `LangGraphAgent` → `http://localhost:8123`, graph `sample_agent` | `OPENAI_API_KEY` in `.env` |
| `deepagents/` | /deepagents/quickstart (Python, FastAPI tab) | `uv run main.py` on **:8123** | `HttpAgent` → `http://localhost:8123` | `OPENAI_API_KEY` in `.env` |
| `google-adk/` | /google-adk/quickstart | `uv run main.py` on :8000 | `HttpAgent` → `http://localhost:8000/` | `GOOGLE_API_KEY` |
| `claude-sdk-typescript/` | /claude-sdk-typescript/quickstart | `npm run dev` on :8000 | `HttpAgent` → `http://localhost:8000` | `ANTHROPIC_API_KEY` in `.env` |
| `ms-agent-harness-dotnet/` | /ms-agent-harness-dotnet/quickstart (.NET tab) | `dotnet run` in `AGUIServer/` on :8000 | `HttpAgent` → `http://localhost:8000/` | `OPENAI_API_KEY` (user-secrets) |
| `agno/` | /agno/quickstart | `uv run main.py` on :8000 | `AgnoAgent` → `http://localhost:8000/agui` | `OPENAI_API_KEY` |
| `llamaindex/` | /llamaindex/quickstart | `uv run main.py` on :8000 | `LlamaIndexAgent` → `http://localhost:8000/run` | `OPENAI_API_KEY` |
| `google-antigravity/` | /google-antigravity/quickstart | uvicorn on :8000 | `HttpAgent` → `http://localhost:8000` | `GEMINI_API_KEY` in `.env` |
| `built-in-agent/` | /quickstart (`BuiltInAgent`) | runs inside the runtime | `BuiltInAgent` (in-process) | `OPENAI_API_KEY` |
| `ms-agent-python/` | /ms-agent-python/quickstart (Python tab) | `uv run main.py` on :8000 | `HttpAgent` → `http://localhost:8000/` | `OPENAI_API_KEY` in `.env` |
| `ms-agent-dotnet/` | /ms-agent-dotnet/quickstart (.NET tab) | `dotnet run` in `AGUIServer/` on :8000 | `HttpAgent` → `http://localhost:8000/` | `OPENAI_API_KEY` (user-secrets) |
| `strands-typescript/` | /strands-typescript/quickstart (TypeScript tab) | `npm run dev` (`tsx main.ts`) on :8000 | `HttpAgent` → `http://localhost:8000` | `OPENAI_API_KEY` |
| `deepagents-typescript/` | /deepagents/quickstart (TypeScript tab) | `npm run dev` (LangGraph CLI) on **:8123** | `LangGraphAgent` → `http://localhost:8123`, graph `sample_agent` | `OPENAI_API_KEY` in `.env` |

## Switching backends

Only one backend can run at a time.

- **Port 8200:** the app expects port 8200, so only one runtime can serve it. That's either one of these or `MyCopilotApp/src/api/copilotkit/server.ts`.
- **Port 8000:** most agents use port 8000, like the docs, as does the Agent Spec agent.
- **Port 8123:** the LangGraph Python, LangGraph TypeScript and both Deep Agents servers use 8123, as their docs do.

Before you start a backend here, stop the Agent Spec agent (`ag_ui_agentspec/main.py`) and `MyCopilotApp`'s `server.ts`.

To run a runtime on another port, set `PORT`. To point it at another agent URL, set `AGENT_URL`, or `LANGGRAPH_DEPLOYMENT_URL` for the LangGraph and Deep Agents runtimes. The Google ADK, MS Agent Harness, MS Agent (Python and .NET), Agno and LlamaIndex runtimes hard-code their URL, as their docs do.

Each backend uses two terminals: the agent, then the runtime. Mastra and the built-in agent are the exceptions: their agents run inside the runtime. Run each runtime with `npm run runtime:<folder>` from `backends/`. In the app, open any page from the menu and chat. The page's docs section picks the agent (see [Per-section agents](#per-section-agents)).

### Agent Spec (Python, the app's default backend)

This backend is not in `backends/`. The agent is in `ag-ui/integrations/agent-spec/python/ag_ui_agentspec`, and its runtime is `MyCopilotApp/src/api/copilotkit/server.ts`. Stop any runtime from `backends/` first, because both use :8000 and :8200.

```bash
cd ag-ui/integrations/agent-spec/python/ag_ui_agentspec
export OPENAI_API_KEY=sk-...       # optional: OPENAI_MODEL (default gpt-5), OPENAI_BASE_URL
uv run python main.py              # terminal 1: agent (uvicorn, reload) on :8000
cd ../../../../../MyCopilotApp && npx tsx src/api/copilotkit/server.ts   # terminal 2: runtime on :8200 ("default", "home")
```

To check the runtime, run `curl http://localhost:8200/api/copilotkit/info`. It should list `default` and `home`. This backend uses only the messages from a run: it ignores frontend tools, context and state. See [MyCopilotApp/README.md](../MyCopilotApp/README.md#agent-spec-backend-what-can-work) for which pages work.

### Mastra

```bash
cd backends/mastra
export OPENAI_API_KEY=sk-...
npm run runtime                    # one terminal: runtime on :8200, Mastra agents run inside it
```

The Mastra runtime uses `getLocalAgents` (in-process), so you don't need `npx mastra dev`. You can still run it to explore the agents in Mastra's playground.

### Strands (Python)

```bash
cd backends/strands
export OPENAI_API_KEY=sk-...
uv run main.py                     # terminal 1: agent on :8000
cd .. && npm run runtime:strands   # terminal 2: runtime on :8200
```

### Claude Agent SDK (Python)

```bash
cd backends/claude-sdk-python
cp .env.example .env               # then set ANTHROPIC_API_KEY (and ANTHROPIC_MODEL if you like)
uv run uvicorn main:app --reload --host 0.0.0.0 --port 8000   # terminal 1. Check: curl localhost:8000/health
cd .. && npm run runtime:claude-sdk-python                     # terminal 2
```

### Pydantic AI

```bash
cd backends/pydantic-ai
export OPENAI_API_KEY=sk-...
uv run main.py                         # terminal 1
cd .. && npm run runtime:pydantic-ai   # terminal 2
```

### AG2

```bash
cd backends/ag2
export OPENAI_API_KEY=sk-...
uv run uvicorn run_ag_ui:app --host 0.0.0.0 --port 8000   # terminal 1 (the docs give no run command)
cd .. && npm run runtime:ag2                               # terminal 2
```

### OpenAI Agents SDK (Python)

```bash
cd backends/openai-agents-python
cp .env.example .env               # then set OPENAI_API_KEY
uv run --env-file .env uvicorn main:app --reload --host 0.0.0.0 --port 8000   # terminal 1. Check: curl localhost:8000/agent/health
cd .. && npm run runtime:openai-agents-python                                  # terminal 2
```

### LangGraph (Python)

```bash
cd backends/langgraph-python
cp .env.example .env               # then set OPENAI_API_KEY
uv run main.py                     # terminal 1: agent on :8123
cd .. && npm run runtime:langgraph-python   # terminal 2
```

### LangGraph (TypeScript)

```bash
cd backends/langgraph-typescript
cp .env.example .env               # then set OPENAI_API_KEY (langgraph.json loads .env)
npm run dev                        # terminal 1: npx @langchain/langgraph-cli dev --port 8123 --no-browser
cd .. && npm run runtime:langgraph-typescript   # terminal 2
```

The runtime serves two base graphs for `default`. Pick one with the app menu's **LangGraph TypeScript base graph** switch: *Prebuilt (createAgent)* or *Custom graph (chat_node)*. See the [LangGraph TypeScript section](#langgraph-typescript-extra-sections-integrated).

### Deep Agents (Python)

```bash
cd backends/deepagents
cp .env.example .env               # then set OPENAI_API_KEY
uv run main.py                     # terminal 1: agent on :8123
cd .. && npm run runtime:deepagents   # terminal 2
```

### Google ADK

```bash
cd backends/google-adk
export GOOGLE_API_KEY=...
uv run main.py                     # terminal 1: agent on :8000
cd .. && npm run runtime:google-adk   # terminal 2
```

### Claude Agent SDK (TypeScript)

```bash
cd backends/claude-sdk-typescript
cp .env.example .env               # then set ANTHROPIC_API_KEY (and CLAUDE_MODEL if you like)
npm run dev                        # terminal 1: tsx src/agent-server.ts on :8000. Check: curl localhost:8000/health
cd .. && npm run runtime:claude-sdk-typescript   # terminal 2
```

Without a valid `ANTHROPIC_API_KEY`, this backend seems to fall back to the machine's Claude login, through the `claude` CLI that the SDK runs.

### MS Agent Harness (.NET)

```bash
cd backends/ms-agent-harness-dotnet/AGUIServer
dotnet user-secrets set OPENAI_API_KEY "<your-openai-api-key>"   # once
dotnet run                         # terminal 1: agent on :8000
cd ../.. && npm run runtime:ms-agent-harness-dotnet   # terminal 2
```

### Agno

```bash
cd backends/agno
export OPENAI_API_KEY=sk-...
uv run main.py                     # terminal 1: AgentOS on :8000, AG-UI at /agui
cd .. && npm run runtime:agno      # terminal 2
```

### LlamaIndex

```bash
cd backends/llamaindex
export OPENAI_API_KEY=sk-...
uv run main.py                     # terminal 1: agent on :8000, AG-UI at /run. Check: curl localhost:8000/health
cd .. && npm run runtime:llamaindex   # terminal 2
```

### Google Antigravity

```bash
cd backends/google-antigravity
cp .env.example .env               # then set GEMINI_API_KEY (not GOOGLE_API_KEY)
uv run --env-file .env uvicorn main:app --reload --host 0.0.0.0 --port 8000   # terminal 1. Check: curl localhost:8000/health
cd .. && npm run runtime:google-antigravity   # terminal 2
```

The harness works only inside `/srv/agents/w1`, the docs' workspace, which already exists on this machine.

### Built-in agent (no agent framework)

```bash
export OPENAI_API_KEY=sk-...
cd backends && npm run runtime:built-in-agent   # one terminal: runtime on :8200, BuiltInAgent runs inside it
```

Set `BUILT_IN_AGENT_MODEL` to use another model string, for example `anthropic:...` (with that provider's key).

### Microsoft Agent Framework (Python)

```bash
cd backends/ms-agent-python
cp .env.example .env               # then set OPENAI_API_KEY (or the AZURE_OPENAI_* variables)
uv run main.py                     # terminal 1: agent on :8000
cd .. && npm run runtime:ms-agent-python   # terminal 2
```

### Microsoft Agent Framework (.NET)

```bash
cd backends/ms-agent-dotnet/AGUIServer
dotnet user-secrets set OPENAI_API_KEY "<your-openai-api-key>"   # once
dotnet run                         # terminal 1: agent on :8000
cd ../.. && npm run runtime:ms-agent-dotnet   # terminal 2
```

### Strands (TypeScript)

```bash
cd backends/strands-typescript
export OPENAI_API_KEY=sk-...
npm run dev                        # terminal 1: npx tsx main.ts on :8000
cd .. && npm run runtime:strands-typescript   # terminal 2
```

### Deep Agents (TypeScript)

```bash
cd backends/deepagents-typescript
cp .env.example .env               # then set OPENAI_API_KEY (langgraph.json loads .env)
npm run dev                        # terminal 1: npx @langchain/langgraph-cli dev --port 8123 --no-browser
cd .. && npm run runtime:deepagents-typescript   # terminal 2
```

A shell `OPENAI_API_KEY` takes precedence over the one in `.env`.

Once a runtime is up, check it with:

```bash
curl http://localhost:8200/api/copilotkit/info
```

The response should list the docs' agent name, `default` and `home`, plus any extra routes the backend's feature sections add.

## Per-section agents

Each backend used to merge every docs section's tools, state and prompts into one agent behind `default`, so prompts leaked between pages. For example, LangGraph Python's streaming rule ("always call `write_document` ... never paste the document into a chat message") made the Markdown page (3.1) send its reply into `state.document` instead of the chat.

Now the app adds the page's docs section to the runtime URL: `/api/copilotkit/<section>`, or `/api/copilotkit-custom/<section>` for the LangGraph TS custom base. The mapping is in `MyCopilotApp/src/harness/sections.ts`. Each `runtime.ts` uses `sections.ts`'s `serveSections` to run one Copilot Runtime per section. The rules:

- **Plain sections share one plain agent.** These are quickstart, prebuilt-components, markdown, multimodal-attachments and frontend-tools. The plain agent is the docs' quickstart agent with no tools, state or prompt from other sections. Frontend tools still come from the app.
- **Each section with backend tools gets its own agent,** on its own path of the same agent server process (no new ports or terminals). headless-ui (3.2) uses the tool-rendering agent, because that docs page renders the `get_weather` card.
- **Sections a backend doesn't implement use the plain agent.**
- **Every section registers the ids its pages use.** Ids that once failed with "agent not found" on some backends (for example `colleaguesContactAgent` or `sharedStateStreamingAgent`) now reach that section's agent, or the plain agent.

Check a section with `curl localhost:8200/api/copilotkit/<section>/info`.

| Backend | Plain agent | Separate agents (path → sections) |
| --- | --- | --- |
| `langgraph-python/` | `/` (prebuilt `create_agent`, no tools) | `/tool-rendering` → tool-rendering, headless-ui · `/streaming` (`write_document`) → streaming · `/agent-readonly` → agent-readonly · `/governed-actions` (`send_email`) → governed-actions · `/guardrails` → guardrails · `/interrupt` → `gen-ui-interrupt`, `interrupt-headless` · `/app-context-graph` → `app-context-graph` |
| `deepagents/` | `/` (quickstart Deep Agent, "sunny" `get_weather`) | `/tool-rendering` → tool-rendering, headless-ui · `/shared-state` (`language`) → shared-state · `/streaming` (`searches`, `write_document`, now registered) → streaming |
| `langgraph-typescript/` | graph `sample_agent` (prebuilt base) / `custom_graph` (custom base) | `tool_rendering_agent` → tool-rendering, headless-ui (both bases) · custom base: `custom_shared_state_graph` → shared-state, state-rendering; `custom_readonly_graph` → agent-readonly, agent-app-context · `interrupt_agent` → `gen-ui-interrupt`, `interrupt-headless` · `app_context_graph` → `app-context-graph` |
| `deepagents-typescript/` | graph `sample_agent` (quickstart as written) | `tool_rendering_agent` → tool-rendering, headless-ui · `shared_state_agent` (`language`) → shared-state, state-rendering · `streaming_agent` (`searches`) → streaming |
| `mastra/` | `myAgent` (no tools) | `weatherAgent` (new) → tool-rendering, headless-ui · `sharedStateReadWriteAgent` → shared-state, state-rendering · `sharedStateStreamingAgent` → streaming · `colleaguesContactAgent` → agent-readonly · `interruptAgent` / `accessAgent` → use-interrupt, headless-interrupt |
| `built-in-agent/` | `BuiltInAgent({ model })` | `get_weather` → tool-rendering, headless-ui · `SYSTEM_PROMPT` → shared-state · advanced configuration + `overridableProperties` → model-selection |
| `claude-sdk-typescript/` | `/` | `/tool-rendering` → tool-rendering, headless-ui · `/shared-state` (`set_notes`) → shared-state, state-rendering · `/streaming` (`write_document`) → streaming · `/use-interrupt` (schedule_meeting prompt) → use-interrupt |
| `strands-typescript/` | `/` | `/tool-rendering` → tool-rendering, headless-ui · `/shared-state` (`set_notes`) → shared-state · `/interrupt` → `gen-ui-interrupt`, `interruptAgent` |
| `strands/` | `/` | `/tool-rendering` → tool-rendering, headless-ui · `/shared-state` (`set_notes`) → shared-state · `/interrupt` → `gen-ui-interrupt`, `interrupt-headless` |
| `pydantic-ai/` | `/` ("Be fun!") | `/tool-rendering` → tool-rendering, headless-ui · `/shared-state` → shared-state (7.1 now works) · `/readonly` → agent-readonly · `/use-interrupt` (`SCHEDULE_MEETING_PROMPT`) → use-interrupt |
| `ag2/` | `/chat` (also agent-readonly, governed-actions, use-interrupt) | `/tool-rendering` → tool-rendering, headless-ui · `/shared-state` (`set_language`, `long_running_task`) → shared-state · `/human-in-the-loop` (`store_user_choice`, `save_favorite_city`) → human-in-the-loop (8.1, 10.1) |
| `agno/` | `/agui` | `/tool-based/agui` (`render_bar_chart`, SQLite db) → tool-based · `/tool-rendering/agui` → tool-rendering, headless-ui |
| `llamaindex/` | `/run` | `/tool-rendering/run` → tool-rendering, headless-ui · `/shared-state/run` (the docs' `shared_state_read_write_router`) → shared-state |
| `openai-agents-python/` | `/agent` | `/tool-rendering` → tool-rendering, headless-ui · `/state-rendering`, `/shared-state` (`set_notes`) → state-rendering, shared-state · `/streaming` (`write_document`) → streaming |
| `claude-sdk-python/` | `/` (also governed-actions) | `/tool-rendering` → tool-rendering, headless-ui · `/shared-state` (`set_notes`) → shared-state · `/streaming` (`write_document`) → streaming · `/use-interrupt` → use-interrupt |
| `google-adk/` | `/` (keeps `AGUIToolset()`, which frontend tools need) | `/tool-rendering` → tool-rendering, headless-ui · `/streaming` (`SharedStateStreamingAgent`) → streaming · `/agent-app-context` (`colleagues_agent`) → agent-app-context, both options |
| `google-antigravity/` | `/` | `/tool-rendering` → tool-rendering, headless-ui · `/shared-state` → shared-state · `/agent-readonly` → agent-readonly |
| `ms-agent-python/` | `/` | `/tool-rendering` → tool-rendering, headless-ui · `/shared-state` (`set_notes`) → shared-state · `/agent-context` → agent-readonly, agent-app-context · `/shared-state-streaming` (`write_document`) → streaming · `/interrupt` → use-interrupt |
| `ms-agent-dotnet/` | `/` | `/tool-rendering` → tool-rendering, headless-ui · `/shared-state` → shared-state, state-rendering · `/agent-context` → agent-readonly, agent-app-context · `/shared-state-streaming` → streaming · `/interrupt` → use-interrupt |
| `ms-agent-harness-dotnet/` | `/` | `/tool-rendering` → tool-rendering, headless-ui · `/shared-state` → shared-state · `/agent-context` → agent-readonly, agent-app-context · `/interrupt` (new; `schedule_meeting` line) → use-interrupt, human-in-the-loop |

The Agent Spec runtime (`MyCopilotApp/src/api/copilotkit/server.ts`) accepts the section paths but keeps its one agent. Its runner ignores tools and state, so a split would change nothing.

Visible changes compared with the merged agents:
- Page 3.1 (Markdown) answers in the chat.
- Plain pages no longer see weather, notes, language, document or meeting tools, nor those prompts.
- Pages that used to fail with "agent not found" now reach an agent: 9.2 and 9.4 on several backends, and 9.3 on the TS LangGraph backends. Where the backend doesn't implement the section, that is the plain agent.

## Feature coverage

Every backend works with the app's plain chat pages (1.1, 2.x, 3.x). Most of the nine backends added last are plain quickstart agents, and work only with those pages. Agno, Deep Agents, Claude SDK TypeScript, MS Agent Harness (.NET), LlamaIndex, LangGraph Python and TypeScript, Google ADK, Google Antigravity and the built-in agent are the exceptions.

The twenty backends below also have extra docs sections integrated. Use these app pages to test them:

| Backend | Tool rendering | Shared state | State streaming | Read-only context | Human in the loop | Details |
| --- | --- | --- | --- | --- | --- | --- |
| `strands/` | 6.2 | 7.1 | — | — | 8.1, 8.4 (`gen-ui-interrupt`), 9.5 (`interrupt-headless`) | [Strands section](#strands-extra-sections-integrated) |
| `mastra/` | 6.2 | 9.1, 9.2 | 9.3 | 9.4 (no colleagues sent) | 8.1, 8.4, 9.5, 9.6, 9.7 | [Mastra section](#mastra-extra-sections-integrated) |
| `claude-sdk-python/` | 6.2 | 7.1 | 9.3 | — | 8.3 (tool-call half), **11.1** (`schedule_meeting`) | [Claude SDK section](#claude-agent-sdk-python-extra-sections-integrated) |
| `pydantic-ai/` | 6.2 | 9.2 | — | 9.4 (no colleagues sent) | 8.3 (tool-call half), **11.1** (`schedule_meeting`) | [Pydantic AI section](#pydantic-ai-extra-sections-integrated) |
| `ag2/` | 6.2 | 7.1 | — | 7.3 | 8.1, 8.3, 10.1 | [AG2 section](#ag2-extra-sections-integrated) |
| `openai-agents-python/` | 6.2 | 7.1, 9.1, 9.2 | 9.3 | — | — | [OpenAI Agents section](#openai-agents-sdk-python-extra-sections-integrated) |
| `agno/` | 6.2 (+ components as tools: 6.1) | — | — | — | — | [Agno section](#agno-extra-sections-integrated) |
| `deepagents/` | 6.2 | 7.1 (`language`, shown in the raw `agent.state` line) | **9.3** (`document`, harness `write_document`). `searches` is backend only | — | — | [Deep Agents section](#deep-agents-python-extra-sections-integrated) |
| `claude-sdk-typescript/` | 6.2 | 7.1, 9.1, 9.2 | 9.3 | — | **11.1** (`schedule_meeting`) | [Claude SDK TypeScript section](#claude-agent-sdk-typescript-extra-sections-integrated) |
| `ms-agent-harness-dotnet/` | 6.2 | 7.1 (read path only: the UI's state is echoed back) | — | 7.3 (+ agent-app-context, backend only) | **11.1** (`schedule_meeting`), 8.1 | [MS Agent Harness section](#ms-agent-harness-net-extra-sections-integrated) |
| `llamaindex/` | 6.2 (string result, no 70° card) | 7.1 | — | — | — | [LlamaIndex section](#llamaindex-extra-sections-integrated) |
| `built-in-agent/` | 6.2 | 7.1 | — | — | — | [Built-in agent section](#built-in-agent-extra-sections-integrated) (+ model selection: **12.1**) |
| `langgraph-python/` | 6.2 | 9.1 (status line only) | 9.3 | 7.3, **7.4** (both options) | 8.3 (both halves), 8.4, 9.5 | [LangGraph Python section](#langgraph-python-extra-sections-integrated) (+ guardrails) |
| `langgraph-typescript/` | 6.2 (*Prebuilt* base) | 7.1, 9.1 (*Custom graph* base: state is kept, nothing writes `notes`) | — | 7.3 (both bases), **7.4** (both options) | 8.1, 8.3 (tool-call half), 8.4, 9.5 | [LangGraph TypeScript section](#langgraph-typescript-extra-sections-integrated) (+ menu switch: **base graph**) |
| `google-adk/` | 6.2 | — | 9.3 | **7.4** (*Prebuilt agent* option) | — | [Google ADK section](#google-adk-extra-sections-integrated) |
| `google-antigravity/` | 6.2 | 7.1 | — | 7.3 | — | [Google Antigravity section](#google-antigravity-extra-sections-integrated) |
| `ms-agent-python/` | 6.2 | 7.1 | 9.3 | 7.3, 7.4 | **13.1** (`schedule_meeting`, `gen-ui-interrupt`) | [MS Agent Python section](#ms-agent-framework-python-extra-sections-integrated) |
| `ms-agent-dotnet/` | 6.2 (20° card) | 7.1, 9.1 (read path only: the UI's state is echoed back) | 9.3 route (`observed_steps`; the page shows nothing) | 7.3, 7.4 | **13.1** (`schedule_meeting`, `gen-ui-interrupt`) | [MS Agent .NET section](#ms-agent-framework-net-extra-sections-integrated) |
| `strands-typescript/` | 6.2 | — | — | — | — | [Strands TypeScript section](#strands-typescript-extra-sections-integrated) |
| `deepagents-typescript/` | 6.2 (string result, no 70° card) | 7.1 (`language`), 9.1 (shows "Idle") | `searches`, backend only | — | — | [Deep Agents TypeScript section](#deep-agents-typescript-extra-sections-integrated) |

A dash means that section wasn't requested for that backend.

## How this differs from the docs

These are integration changes, not changes to the agent code.

- **Runtime:** a Node `createCopilotNodeListener` server on :8200 replaces the Next.js `app/api/copilotkit` route, and there is no Intelligence (see above). The Next.js frontend steps are skipped, because the React Native app is the frontend.
- **Agent ids:** `default` and `home` are registered next to the docs' name, because the RN app uses those ids.
- **`@ag-ui/client` / `@ag-ui/core` at 1.0.5, not the docs' 1.0.2.** `@copilotkit/runtime@1.89.0` bundles 1.0.5. With 1.0.2 installed alongside it, there are two `AbstractAgent` types and the Mastra `runtime.ts` fails to type-check.
- **Mastra agent key:** the docs' callout says the agent is keyed by its registration name (`myAgent`). `@mastra/core` 1.85 lists it under its `id` (`my-agent`) instead, in both `/api/agents` and `getRemoteAgents`. That mattered for the original `getRemoteAgents` setup; the runtime now uses `getLocalAgents`, which keys by the registration name (`myAgent`).
- **Mastra project setup:** `npx create-mastra@latest` failed on a network reset during its `npm install`. The project was set up by hand, as the equivalent of `--empty`: `package.json` and `tsconfig.json`, then the docs' two files under `src/mastra/`.
- **AG2:** the docs only define the agent. The runtime name `support_bot` (from the agent's `name`) and the uvicorn command are this harness's choices. This uses the first variant (`@app.post("/chat")` with `stream.dispatch`), not `build_asgi()`.
- **Python:** each project is a `uv` project named `<folder>-agent`; the name `ag2` alone would shadow the `ag2` package. Each requires Python `>=3.12`. Every venv actually runs **3.14.5**, because `uv init --bare` wrote no `.python-version` file, so uv used the newest Python it had.
- **Strands:** this is the Python tab. `create_strands_app` prints a FutureWarning about implicit wildcard CORS. It's harmless, and the code is left as the docs have it.
- **Models:**
  - The OpenAI-based agents use `gpt-5` instead of the docs' `gpt-6-luna`. In LangGraph Python and TypeScript, MS Agent Harness, Agno and LlamaIndex, the docs' `reasoning_effort: "none"` is also removed, because `gpt-5` rejects it.
  - The OpenAI Agents SDK uses its default model.
  - The Claude SDK backends use `claude-haiku-5-5` (`ANTHROPIC_MODEL` / `CLAUDE_MODEL`).
  - Google ADK and Antigravity keep the docs' Gemini models.
- **Install fixes from the newer backends:**
  - **Agno:** `python-multipart` added. The docs leave it out, and AgentOS fails without it.
  - **Claude SDK TypeScript:** installed with `@anthropic-ai/claude-agent-sdk@0.3.306` instead of `^0.2.58`, because the docs' pin conflicts with `@ag-ui/claude-agent-sdk`'s peer.

## Verified

The following was tested with dummy API keys, so no model was billed:

- Every agent imports and starts.
- Every runtime's `/info` lists `<docs name>`, `default` and `home`.
- An AG-UI run reaches each agent and streams `RUN_STARTED` … `RUN_ERROR` with the provider's "invalid API key" error.
- For Mastra, the run went end to end through the runtime's `default` route.
- `tsc` passes for the Mastra project and for the runtime files.

Real answers need your API keys.

For the nine plain chat backends added later, see the testing notes under [More quickstart backends](#more-quickstart-backends-plain-chat-agents):
- **MS Agent Harness:** the quickstart was only built. The extra sections were run against a fake OpenAI server (see its section).
- **Claude SDK TypeScript:** answered using the machine's Claude login.

The harness pages that depend on frontend tools, context, state or interrupts were marked ❌ for the Agent Spec backend. With these frameworks they may behave differently, because several of them forward frontend tools and context. That hasn't been tested yet.

## Strands: extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/strands/` also includes backend code from five Strands React Native docs pages.

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/strands/generative-ui/tool-rendering | `get_weather` tool in `main.py` | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **72°** |
| /react-native/strands/shared-state | `with_state_context`, `_StateContextWrapper`, `set_notes` and `shared_state_config` in `main.py` | **7.1**: tap **Prefer short answers**, then *"Remember that I like hiking."* A note appears under NotesCard, and later replies are short |
| /react-native/strands/human-in-the-loop | Pattern 1 (`useHumanInTheLoop`) needs no backend code: Strands forwards the frontend tool | **8.1**: *"Book a meeting with Alex about the launch."* |
| /react-native/strands/human-in-the-loop/useInterrupt | Interrupt-based `schedule_meeting` on a **separate agent**, `interrupt_agent.py`, mounted at `/interrupt` and served by the runtime as `gen-ui-interrupt` | **8.4** (new page, the docs' `MeetingChat`): *"Book a call about the roadmap."* A picker appears; tap **Tomorrow at 09:00** |
| /react-native/strands/human-in-the-loop/headless | No backend code in the docs. The runtime also serves the `/interrupt` agent as `interrupt-headless`, the id the docs' `HeadlessInterruptPanel` uses. Its `schedule_meeting` already reads `chosen_label` / `chosen_time` and the cancel envelope | **9.5**: tap **Book call** ("Book a call with sales."). A panel "Pick a slot for a call:" appears; tap **Tue 3 PM** or **Cancel**. The title says "a call" because Strands puts `{topic, attendee}` in `metadata.reason` and leaves `message` empty |

Not from the docs (marked in the code):
- **Dummy `get_weather_impl`:** returns fixed data with `temperature: 72`. The docs import it from a showcase package that isn't here.
- **`_format_preferences_block` and `notes_state_from_args`:** written from the docs' one-line descriptions.
- **Wiring:** `tools=[get_weather, set_notes]`, a system prompt that explains the preferences context and the notes tool, the interrupt agent's model, prompt and tools, and the `/interrupt` mount.

The interrupt agent is separate because the docs say a pausing backend tool can't share its name with the frontend `useHumanInTheLoop` tool (`schedule_meeting` on page 8.1).

Only the Strands runtime registers `gen-ui-interrupt`. On any other backend, page 8.4 can't find its agent. `interrupt-headless` (page 9.5) is registered by the Strands and Mastra runtimes.

## Mastra: extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/mastra/` also includes backend code from the Mastra React Native docs pages listed below. The runtime now uses **`MastraAgent.getLocalAgents`**, which the shared-state and streaming pages require ("does not work through `getRemoteAgents`").

It registers each Mastra key, plus these app routes:
- `default` and `home` → `myAgent`
- `gen-ui-interrupt` and `interrupt-headless` → `interruptAgent`

| Docs page | Backend code | App page |
| --- | --- | --- |
| /react-native/mastra/generative-ui/tool-rendering | `weatherTool` (`get_weather`) in `src/mastra/tools/index.ts`, on `myAgent` | **6.2**: *"What's the weather in San Francisco?"* shows a card with **72°** |
| /react-native/mastra/generative-ui/state-rendering | `SharedStateRWAgentState`, `sharedStateReadWriteAgent` and `setNotesTool` | **9.1** (new) |
| /react-native/mastra/shared-state | Same agent and tool | **9.2** (new) |
| /react-native/mastra/shared-state/streaming | `SharedStateStreamingAgentState` and `sharedStateStreamingAgent` (built-in `updateWorkingMemory`) | **9.3** (new) |
| /react-native/mastra/shared-state/agent-readonly | `colleaguesContactAgent` in `src/mastra/agents/colleagues-agent.ts` | **9.4** (new) |
| /react-native/mastra/human-in-the-loop | Pattern 1 needs no backend code. Pattern 2: `scheduleMeetingInterruptTool` (`suspend()`) in `src/mastra/tools/interrupt.ts`, and `storage` on the Mastra instance | **8.1** (frontend tool), **8.4** (interrupt in chat) |
| /react-native/mastra/human-in-the-loop/useInterrupt | `interruptAgent` | **8.4** |
| /react-native/mastra/human-in-the-loop/headless | Same `interruptAgent`, via `interrupt-headless` | **9.5** (new) |

Not from the docs (flagged in the code):
- **`getWeatherImpl`:** a dummy that always returns 72°F and Sunny.
- **`writeNotesToWorkingMemory`:** reads the run's thread working memory through the agent's `Memory` and writes `notes` back into it, best-effort.
- **`WORKING_MEMORY_DB_URL`:** `file:./mastra-memory.db`. The file is created on the first run.
- **`AgentState`:** `z.object({})`.
- **Wiring:** `weatherTool` is added to `myAgent`, and all agents are registered on the Mastra instance.
- **Models:** `gpt-5` instead of `gpt-6-luna`.
- **One agent for useInterrupt:** the docs' separate `interrupt_agent.py` agent becomes a second system prompt on the `default` agent, because page 11.1 uses `default`.
- **Agent ids on the new pages:** the docs' RN snippets use `agentId: "default"` (or `"researcher"`). The new pages use the Mastra key instead, because the docs require `agentId` to match it.

Known broken, left as the docs have them:
- **`colleagues-agent.ts` fails strict `tsc`.** The docs' snippet is untyped: `requestContext.get("ag-ui")?.context` and implicit `any` parameters. It still runs under `tsx`.
- **Page 9.4: the agent sees no colleagues.** `colleaguesContactAgent` reads a context entry described as "The current user's colleagues", which the docs' `ProfileScreen` never sends.
- **Page 9.1 shows "Idle / 0 of ? complete" and no draft.** `ResearchProgress` reads `status`, `draft`, `completed` and `total`, which the Read+Write agent's state doesn't have.
- **"Prefer short answers" (9.2) may be rejected.** It writes `tone: "concise"`, which isn't in the schema's `formal | casual | playful` enum.
- **8.4 and 9.5 may not show the topic in the picker.** For Mastra the payload is in `interrupt.metadata.mastra.suspendPayload`, but `MeetingChat` reads `interrupt.metadata.topic` and the headless panel shows `interrupt.message`.

Skipped, as you asked: background tasks, Observational Memory, and an extra colleagues context. React Native also has no activity-message renderer, which the background-task card needs.

### Mastra: useInterrupt extras

From /react-native/mastra/human-in-the-loop/useInterrupt:
- **Preprocess with `handler`:** the docs show only the frontend, so the backend is a harness addition. `src/mastra/tools/access.ts` holds `request_access`, a `suspend()` tool with payload `{ accessDepartment, resource }` that resumes on `{ code }`. It runs on a new `accessAgent`, shaped like `interruptAgent`. App page: **9.6**.
- **Approve / Cancel and multi-interrupt panels:** a Mastra copy routed to `interruptAgent`. App page: **9.7**.
- **Skipped:** "Multiple interrupts? Gate with `enabled`", as you chose.

## Claude Agent SDK (Python): extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/claude-sdk-python/` also includes backend code from five Claude SDK React Native docs pages. As you asked, this is the minimal version:
- **Tools:** the docs' tool schemas and handlers, copied into `tools.py`.
- **Server:** one in-process MCP server (`create_sdk_mcp_server`) plus `allowed_tools`, on the existing module-level `ClaudeAgentAdapter`.
- **Left out:** the docs' showcase adapter (`run_with_claude_agent_sdk`, `execute_tool`, state boxes) and its direct Messages-API loops.

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/claude-sdk-python/generative-ui/tool-rendering | `GET_WEATHER_TOOL` and `get_weather` (68°, Sunny) | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **68°** |
| /react-native/claude-sdk-python/shared-state | `SYSTEM_PROMPT` and `SET_NOTES_TOOL`. On `TOOL_CALL_END` for `set_notes`, the endpoint replaces `state.notes` and emits `STATE_SNAPSHOT` | **7.1**: *"Remember that I like hiking."* adds a note |
| /react-native/claude-sdk-python/shared-state/streaming | `WRITE_DOCUMENT_TOOL_SCHEMA` and `_partial_json_string_property`. On each `TOOL_CALL_ARGS` delta for `write_document`, the endpoint copies the growing `document` into state | **9.3**: *"Write a short poem about the sea."* The runtime adds the route `sharedStateStreamingAgent` → this agent |
| /react-native/claude-sdk-python/human-in-the-loop/useInterrupt | `SCHEDULE_MEETING_PROMPT` (the docs' `interrupt_agent.py` `SYSTEM_PROMPT`), appended to the agent's prompt. `schedule_meeting` is the app's frontend tool, which the adapter forwards | **11.1**: *"Book a call about the roadmap."* A picker appears; tap **Tomorrow at 09:00** |
| /react-native/claude-sdk-python/human-in-the-loop/governed-actions | No backend code. The interrupt half is a LangGraph `interrupt()` sample, and the Claude Agent SDK has no interrupt primitive. The tool-call half (`approve_governed_action`) is a frontend tool, which the adapter forwards | **8.3**: *"Send an email to sam@example.com saying we ship Friday. Ask me for approval first."* Use the `useHumanInTheLoop` card only |

Not from the docs, or changed from them:
- **Tool wiring:** the three MCP tool handlers are thin wrappers. `set_notes` and `write_document` only acknowledge the call. Their state writes happen in the endpoint's event loop, the same way the adapter's own `ag_ui_update_state` stub works. This replaces the showcase's `execute_tool` and `set_state` plumbing.
- **Name rewriting:** the endpoint strips `mcp__copilotkit__` from every event it sends. The adapter strips only its own `mcp__ag_ui__` prefix, so without this the app would see `mcp__copilotkit__get_weather`, and `useRenderTool("get_weather")` wouldn't match.
- **System prompt:** the docs' `SYSTEM_PROMPT`, plus one harness line telling Claude to use `write_document`. The docs show no prompt for streaming.
- **`build_preferences_block` and `_state_dict` are skipped.** The adapter already adds the current shared state, and any `useAgentContext` entries, to Claude's prompt.
- **Runtime:** a `sharedStateStreamingAgent` route, so page 9.3 works on this backend.

Tested without a model call: a fake adapter stream checked that `document` streams into state, `set_notes` replaces the notes, the UI's preferences are kept, and no prefix leaks to the app. The real adapter was also run with a dummy key: the options are accepted, and the run fails only with a 401.

## Pydantic AI: extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/pydantic-ai/` also includes backend code from five Pydantic AI React Native docs pages. The docs' agents have different `deps` types, so each runs on its own route on the same server.

| Docs page | Backend code | Route | App page to test |
| --- | --- | --- | --- |
| /react-native/pydantic-ai/generative-ui/tool-rendering | `get_weather` on the quickstart agent (`main.py`). Only this tool is taken from the docs' showcase `agent.py` | `/` → `default` | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **72°** |
| /react-native/pydantic-ai/shared-state | `Preferences`, `SharedStateRWState`, the `StateDeps` agent, `_inject_preferences` and `set_notes`, which returns a `StateSnapshotEvent`. Fresh `StateDeps` are built per request (`shared_state_read_write.py`) | `/shared-state` → `sharedStateReadWriteAgent` | **9.2**: *"Remember that I like hiking."* adds a note. The language buttons write preferences the prompt reads |
| /react-native/pydantic-ai/shared-state/agent-readonly | `AppContextDeps`, the `colleagues` tool, and `from_request` → `run_stream(deps=...)` (`readonly_agent.py`) | `/readonly` → `colleaguesContactAgent` | **9.4**: *"Who are my colleagues?"* |
| /react-native/pydantic-ai/human-in-the-loop/governed-actions | No backend code. The interrupt half is a LangGraph `interrupt()` sample. The tool-call half (`approve_governed_action`) is a frontend tool, which the adapter forwards | `/` → `default` | **8.3**, approval card only |
| /react-native/pydantic-ai/human-in-the-loop/useInterrupt | `SCHEDULE_MEETING_PROMPT` (the docs' `interrupt_agent.py` `SYSTEM_PROMPT`), added to the quickstart agent's `system_prompt`. No backend tool: `schedule_meeting` is the app's frontend tool, which the adapter forwards | `/` → `default` | **11.1**: *"Book a call about the roadmap."* A picker appears; tap **Tomorrow at 09:00** |

Not from the docs (flagged in the code):
- **Helpers:**
  - `get_weather_impl` is a dummy that returns 72°F and Sunny.
  - `_BASE_SYSTEM_PROMPT` and `_build_prefs_block` are minimal versions. The docs use both but don't show them.
- **Models:** `gpt-5` instead of `gpt-6-luna`.
- **Routing:** the `/shared-state` and `/readonly` routes, and runtime routes reusing the Mastra page ids `sharedStateReadWriteAgent` and `colleaguesContactAgent`. Pages 9.2 and 9.4 have the same frontend code as the Pydantic AI docs.

Known gaps, left as is:
- **Page 7.1:** shared state isn't on `default`, so use **9.2**.
- **Page 7.3:** Pydantic AI drops `useAgentContext` entries unless the agent reads them, as the docs warn. The `default` agent doesn't read them.
- **Page 9.4:** `colleagues` returns `[]`. It looks for an entry described as "The current user's colleagues", which the docs' `ProfileScreen` never sends.

Tested without an API key, using pydantic-ai's `TestModel` through the real Starlette routes:
- `get_weather` returns 72°.
- `set_notes` emits `STATE_SNAPSHOT`, keeping the UI's preferences and replacing the notes.
- `colleagues` returns the parsed context entry.
- `schedule_meeting` (sent as a frontend tool) streams `TOOL_CALL_START`/`ARGS`/`END`, then `RUN_FINISHED`, so the run waits for the app's answer.

## AG2: extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/ag2/run_ag_ui.py` also includes backend code from five AG2 React Native docs pages. The docs serve one standalone agent per page. Here every tool is on the one quickstart agent at `/chat` (`default`), as you chose, and the docs' prompts are joined.

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/ag2/generative-ui/tool-rendering | `get_weather` (returns a JSON string) | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **72°** |
| /react-native/ag2/shared-state | `set_language`, which writes `context.variables`. `AGUIStream` sends `STATE_SNAPSHOT` at the end of the run. `long_running_task` sends intermediate snapshots with `context.send` | **7.1**: *"Switch to Spanish."* sets `language: "spanish"` in `agent.state`. *"Run the long running task."* shows `progress` 0→1→2 |
| /react-native/ag2/shared-state/agent-readonly | No code. AG2 1.3.2 (≥ 1.1.2) adds every `useAgentContext` entry to the system prompt automatically | **7.3**: *"What is my name?"* answers with the current name |
| /react-native/ag2/human-in-the-loop | Pattern 1: `store_user_choice`, plus the docs' prompt naming the frontend tool `offerOptions`. Pattern 2: `save_favorite_city` wrapped in `ApprovalRequired`, which sends a standard `tool_call` interrupt | **8.1**: the frontend `schedule_meeting` is forwarded. **10.1** (new): *"Save Lisbon to my favorites."* |
| /react-native/ag2/human-in-the-loop/governed-actions | No backend code. The interrupt half is a LangGraph `interrupt()` sample. The tool-call half (`approve_governed_action`) is a frontend tool, which `AGUIStream` forwards | **8.3**, approval card only |

Not from the docs (flagged in the code):
- **`get_weather_impl`:** a dummy that returns 72°F and Sunny, with the keys the docs' tool reads.
- **One agent:** all tools on one agent, with the docs' prompts joined.
- **Model:** `gpt-5`.
- **Page 10.1:** an RN port of the docs' web `page.tsx`, using `View`, `Text` and `Button`, and the docs' `resolve(true)` / `resolve(false)`. Plus a line that shows `favorites` from shared state.

Known gaps, left as the docs have them:
- **`offerOptions`:** the HITL prompt names a frontend tool no page registers, so that flow can't run. `store_user_choice` is only reached through it.
- **Page 8.2 errors on this backend:** its `resolve({ approved: true })` fails with `RUN_ERROR: … asked for a string answer, got dict`. AG2 reads a boolean, so use **10.1** instead.
- **Page 7.1's NotesCard stays empty:** the AG2 docs have no notes tool.

Tested without an API key, using `ag2.testing.TestConfig` (scripted model turns) through `stream.dispatch`:
- `save_favorite_city` ends run 1 with an interrupt whose message is "Save this city to your favorites?". Resuming with `true` sends `STATE_SNAPSHOT {favorites: ["Lisbon"]}` and a successful finish.
- `set_language` and `long_running_task` send their snapshots, and the UI's state is kept.
- An object answer is rejected, as described above.

## More quickstart backends (plain chat agents)

Nine more folders follow the same layout. Each has the quickstart's agent, kept as simple as the docs show it, plus a `runtime.ts` that serves it on **:8200/api/copilotkit**. The runtime registers the docs' agent name, plus `default` and `home`, so every chat page in the app works with no frontend change.

| Folder | Docs page / tab | Agent server | Runtime agent → URL | Key |
| --- | --- | --- | --- | --- |
| `langgraph-python/` | /langgraph-python/quickstart, Python FastAPI tab | `uv run main.py` → **:8123** | `HttpAgent` → `http://localhost:8123` (`sample_agent`) | `OPENAI_API_KEY` (`.env`) |
| `langgraph-typescript/` | /langgraph-typescript/quickstart, TypeScript tab | `npm run dev` (`npx @langchain/langgraph-cli dev --port 8123 --no-browser`) → **:8123** | `LangGraphAgent` (`graphId: "sample_agent"`) | `OPENAI_API_KEY` (`.env`, named in `langgraph.json`) |
| `deepagents/` | /deepagents/quickstart, Python FastAPI tab | `uv run main.py` → **:8123** | `HttpAgent` → `http://localhost:8123` (`sample_agent`) | `OPENAI_API_KEY` |
| `google-adk/` | /google-adk/quickstart | `uv run main.py` → **:8000** | `HttpAgent` → `http://localhost:8000/` (`my_agent`) | `GOOGLE_API_KEY` |
| `claude-sdk-typescript/` | /claude-sdk-typescript/quickstart | `npm run dev` (`tsx src/agent-server.ts`) → **:8000** | `HttpAgent` → `http://localhost:8000` (`default`) | `ANTHROPIC_API_KEY` (`.env`) |
| `ms-agent-harness-dotnet/` | /ms-agent-harness-dotnet/quickstart, .NET tab | `cd AGUIServer && dotnet user-secrets set OPENAI_API_KEY "<key>" && dotnet run` → **:8000** | `HttpAgent` → `http://localhost:8000/` (`my_agent`) | `OPENAI_API_KEY` (user-secrets) |
| `agno/` | /agno/quickstart | `uv run main.py` → **:8000** | `AgnoAgent` (`@ag-ui/agno`) → `http://localhost:8000/agui` (`my_agent`) | `OPENAI_API_KEY` |
| `llamaindex/` | /llamaindex/quickstart | `uv run main.py` → **:8000** | `LlamaIndexAgent` (`@ag-ui/llamaindex`) → `http://localhost:8000/run` (`my_agent`) | `OPENAI_API_KEY` |
| `google-antigravity/` | /google-antigravity/quickstart | `uv run uvicorn main:app --reload --host 0.0.0.0 --port 8000` → **:8000** | `HttpAgent` → `http://localhost:8000` (`antigravity_agent`) | `GEMINI_API_KEY` |

To start a runtime, run `npm run runtime:<folder>` from `backends/`, for example `npm run runtime:agno`. The shared `backends/package.json` now also has `@ag-ui/agno` and `@ag-ui/llamaindex`.

Ports, as before: only one runtime can use :8200 at a time. Most of these agents use :8000, like the Agent Spec agent. The LangGraph and Deep Agents servers use :8123.

Changes from the docs:
- **Models:** `gpt-5` instead of `gpt-6-luna`, in LangGraph Python and TypeScript, Deep Agents, MS Agent Harness, Agno and LlamaIndex. `reasoning_effort: "none"` is removed where the docs set it, because `gpt-5` rejects `"none"`. The Gemini and Claude agents keep the docs' models.
- **Agno:** `python-multipart` was added, because AgentOS fails at import without it. The docs' `uv add` line leaves it out.
- **Claude SDK TypeScript:** installed with `@anthropic-ai/claude-agent-sdk@0.3.306` instead of the docs' `^0.2.58`. The current `@ag-ui/claude-agent-sdk` (0.0.9) requires 0.3.306 as a peer, so the docs' pin fails with `ERESOLVE`.
- **Tabs and setup:**
  - **LangGraph Python and Deep Agents:** the FastAPI tab, which serves plain AG-UI like the other folders.
  - **MS Agent Harness:** the .NET tab, because the folder is the .NET one.
  - **Not used:** Intelligence, and the Next.js frontend steps.
- **Antigravity:** keeps the docs' workspace, `/srv/agents/w1`. It already exists on this machine and you own it.

Verified with dummy keys, each failing only on the provider's auth error:
- `langgraph-python`, `deepagents`, `llamaindex` (`/run`) and `agno` (`/agui`): OpenAI 401.
- `google-adk` and `google-antigravity`: Google `API_KEY_INVALID`.
- `langgraph-typescript`: the LangGraph CLI registered `sample_agent`. A run through the runtime's `default` route finished.
- All nine `runtime.ts` files type-check.

Not fully verified:
- **`ms-agent-harness-dotnet`** builds with `dotnet build`. Its `Program.cs` hard-codes `http://localhost:8000`, as the docs do, and port 8000 was in use by another process. So the quickstart wasn't started there; a copy on a spare port was run against a fake OpenAI server for the extra sections.
- **`claude-sdk-typescript` answered for real despite a dummy `ANTHROPIC_API_KEY`.** The Claude Agent SDK runs the `claude` CLI, which appears to fall back to this machine's Claude login. Expect it to use that login when no valid key is set. The Python Claude SDK backend rejected the dummy key.

## OpenAI Agents SDK (Python): extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/openai-agents-python/main.py` also includes backend code from four OpenAI Agents React Native docs pages. As you chose, everything is on one agent: the quickstart `assistant` at `/agent`, wrapped in the docs' `DocumentStreamingAgent`. Only the code those sections need was taken from the snippets.

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/openai-agents-python/generative-ui/tool-rendering | `get_weather` as a `@function_tool` (68°, Sunny). The docs' other `TOOLS` aren't shown, so they're left out | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **68°** |
| /react-native/openai-agents-python/generative-ui/state-rendering | `with_state`, a dynamic-instructions function that adds `shared_state()` to the prompt. `READ_WRITE_PROMPT` and `set_notes` call `shared_state().update(notes=...)` | **9.1** (ResearchProgress). Its status line follows the run; the docs' backend has no status, draft or count fields |
| /react-native/openai-agents-python/shared-state | Same as state rendering | **7.1** or **9.2**: *"Remember that I like hiking."* adds a note. The preference and language buttons write state that the instructions show the model |
| /react-native/openai-agents-python/shared-state/streaming | `write_document` and `_document_so_far` (`pydantic_core.from_json(..., allow_partial="trailing-strings")`). `DocumentStreamingAgent` turns `TOOL_CALL_ARGS` into `STATE_DELTA` on `/document` | **9.3**: *"Write a short poem about the sea."* The text grows above the chat |

Not from the docs, or skipped:
- **One agent:** the three docs agents (`concierge`, `preferences_assistant` and the streaming agent) are merged into the quickstart agent. Its instructions are the quickstart's line plus `READ_WRITE_PROMPT`, passed through `with_state`.
- **Skipped:**
  - `MODEL`, `chat_settings()` and the tool-rendering `SYSTEM_PROMPT`. They aren't shown, and they aren't needed, so the agent keeps the quickstart's default model.
  - The undefined `search_flights`, `get_stock_price` and `roll_d20`.
- **Runtime:** the routes `sharedStateReadWriteAgent` and `sharedStateStreamingAgent`, both pointing at the same `/agent`, so pages 9.1, 9.2 and 9.3 work on this backend.

Tested without a model call:
- Faked tool-call events through the real endpoint: `DocumentStreamingAgent` emits `STATE_DELTA` for `/document` ("Roses " → "Roses are red").
- `set_notes` and `write_document`, run inside the adapter's shared-state context, merge into the state and keep the UI's `preferences`.
- `with_state`'s instructions include the current state.

## Agno: extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/agno/main.py` also includes backend code from two Agno React Native docs pages. Both are on the quickstart agent, which serves `/agui` (`default`). The app's frontend for both pages is identical to the docs, so no new pages were needed.

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/agno/generative-ui/tool-based | `render_bar_chart` as `@tool(external_execution=True)` with an empty body. Agno doesn't forward the request's frontend tools, so the component needs this matching declaration. Plus `db=SqliteDb(db_file="tmp/agno.db")`, so the paused run can resume | **6.1**: *"Show me a bar chart of quarterly sales: Q1 120, Q2 180, Q3 90, Q4 210."* |
| /react-native/agno/generative-ui/tool-rendering | `get_weather`, a `@tool` that returns JSON | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **72°** |

Not from the docs (flagged in the code):
- **`get_weather_impl`:** a dummy that returns 72°F and Sunny. The docs import it from a showcase package.
- **Instructions:** the quickstart's, because the docs' `SYSTEM_PROMPT` isn't shown.
- **Model:** `gpt-5`.
- **One agent:** both tools are on the quickstart agent. The docs' `chart_agent.py` is a separate agent.
- **Dependencies:** `sqlalchemy` (from the docs) and `greenlet`. AgentOS uses SQLAlchemy's asyncio mode, which fails without `greenlet`, the `sqlalchemy[asyncio]` extra.

Tested without a model call:
- `render_bar_chart` is registered with `external_execution=True` and the parameters `title` and `data`, which match page 6.1's `useComponent` schema.
- `get_weather` takes `location`.
- A dummy-key run through `/agui` creates `tmp/agno.db` and fails only with OpenAI's 401.
- The external pause-and-resume round trip hasn't run yet, because it needs a real model call.

## Deep Agents (Python): extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/deepagents/main.py` also includes the Python backend code from three Deep Agents React Native docs pages. The docs show one agent per page. As you chose, they're combined into the quickstart Deep Agent (`sample_agent` / `default` on :8123), with the docs' tools, middlewares and prompts. No frontend was added, as you chose: the docs' state frontends for these pages are web-only snippets.

| Docs page | Backend code | How to test |
| --- | --- | --- |
| /react-native/deepagents/generative-ui/tool-rendering | A LangChain `@tool get_weather` that returns "The weather for {location} is 70 degrees.". It replaces the quickstart's `get_weather`, since a tool name can only be used once | **6.2**: *"What's the weather in San Francisco?"* The card shows the raw string, because the result isn't JSON |
| /react-native/deepagents/shared-state | `LanguageAgentState` (`language: Literal["english", "spanish"]`) through `LanguageStateMiddleware`, and `CopilotKitMiddleware(expose_state=["language"])` so the model sees it. The prompt says to answer in that language | **7.1**: tap **Language: Spanish**. The `agent.state` line shows `language`, and the agent replies in Spanish. The page's **French** button writes a value outside the docs' `english`/`spanish` type, and nothing rejects it |
| /react-native/deepagents/shared-state/streaming | `Search`, `SearchesAgentState` and `SearchesStateMiddleware`. `report_research_progress` returns a `Command` that saves `searches`. `StateStreamingMiddleware(StateItem("searches", "report_research_progress", "searches"))` streams the partial argument | No RN page renders `searches`. Ask *"Research AI agent frameworks."* on any `default` page, such as 7.1, and look at the `agent.state` line |

Not from the docs, or changed:
- **One agent:**
  - Both docs `AgentState` classes are renamed, to `LanguageAgentState` and `SearchesAgentState`, so they can live in one file.
  - The prompts are joined.
  - The quickstart's `checkpointer=MemorySaver()` and FastAPI endpoint are kept.
- **Model:** `ChatOpenAI(model="gpt-5")`, with the docs' `reasoning_effort="none"` removed.

Tested without a model call, using a scripted LangChain chat model that streams a `report_research_progress` call in pieces through the real AG-UI endpoint:
- The tool runs and returns "Research progress saved.".
- `STATE_SNAPSHOT` carries `searches` and keeps the UI's `language: "spanish"`.
- The server sends `CUSTOM PredictState [{state_key: "searches", tool: "report_research_progress", tool_argument: "searches"}]` and streams the arguments as `TOOL_CALL_ARGS`. That's how the client fills `searches` while the model writes it.

### Deep Agents: state streaming on page 9.3

Page 9.3 (`DocumentView` and its chat) uses the agent ID `sharedStateStreamingAgent` and renders `state.document`. Before this fix, the Deep Agents runtime didn't register that ID, so the page failed with "agent not found". The docs' streaming example also streams `searches`, not `document`. Two changes fix it, both harness additions marked in the code:
- **`runtime.ts`:** a `sharedStateStreamingAgent` route to the same Deep Agent.
- **`main.py`:** `DocumentAgentState` (`document: str`) through `DocumentStateMiddleware`, plus a `write_document` tool that saves `document` with a `Command`, just as the docs' `report_research_progress` saves `searches`. A second `StateItem(state_key="document", tool="write_document", tool_argument="document")` goes on the same `StateStreamingMiddleware`, plus one prompt line telling the agent to use it. The docs' notes on that page use `write_document.document` as their example mapping.

Test: **9.3**, *"Write a short poem about the sea."* The text grows above the chat while the model writes it, and the final `STATE_SNAPSHOT` saves it.

Tested with a scripted model that streams a `write_document` call through the real AG-UI endpoint:
- `PredictState` now lists both mappings, `searches` and `document`.
- The arguments arrive as `TOOL_CALL_ARGS` chunks.
- The final `STATE_SNAPSHOT` has the full document.
- The runtime's `/info` lists `sharedStateStreamingAgent`.

## Claude Agent SDK (TypeScript): extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/claude-sdk-typescript/` also includes backend code from five Claude SDK TypeScript React Native docs pages. It uses the same tool format as `claude-sdk-python`, and only the minimal code from the docs:
- **`src/tools.ts`:** the docs' `GET_WEATHER_TOOL` and `getWeather`, `SHARED_STATE_READ_WRITE_BASE_SYSTEM`, `SET_NOTES_TOOL_SCHEMA`, `WRITE_DOCUMENT_TOOL_SCHEMA` and `partialJsonStringProperty`.
- **`src/agent-server.ts`:** one in-process MCP server (`createSdkMcpServer`) with the three tools, plus `allowedTools`, on the quickstart's `ClaudeAgentAdapter`.
- **Left out:** the docs' showcase adapter and agentic loop (`runAgenticLoop`, `claude-agent-sdk-adapter.ts`, `agent_server.ts` routes). Also left out: `coercePreferences` and `buildPreferencesPreamble`, because the adapter already adds "Current Shared State" and the app's context to Claude's prompt.

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/claude-sdk-typescript/generative-ui/tool-rendering | `get_weather` (68°, Sunny) | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **68°** |
| /react-native/claude-sdk-typescript/generative-ui/state-rendering | `set_notes` and the base prompt, the same agent as shared state | **9.1**: status follows the run. The backend has no status, draft or count fields |
| /react-native/claude-sdk-typescript/shared-state | `set_notes`. On its `TOOL_CALL_END`, the server replaces `state.notes` and emits `STATE_SNAPSHOT` | **7.1** or **9.2**: *"Remember that I like hiking."* adds a note |
| /react-native/claude-sdk-typescript/shared-state/streaming | `write_document` and `partialJsonStringProperty`. On each `TOOL_CALL_ARGS` delta, the server copies the growing `document` into state | **9.3**: *"Write a short poem about the sea."* |
| /react-native/claude-sdk-typescript/human-in-the-loop/useInterrupt | `SCHEDULE_MEETING_PROMPT`, appended to the agent's prompt. The TS page omits its backend prompt, so this is the Python page's `interrupt_agent.py` prompt. `schedule_meeting` is the app's frontend tool, which the adapter forwards | **11.1**: *"Book a call about the roadmap."* A picker appears; tap **Tomorrow at 09:00** |

Not from the docs, or changed:
- **Tool format:** the TypeScript SDK's `tool()` takes a zod raw shape, not a JSON schema. So each input mirrors the docs' `input_schema`, with the same fields and descriptions, and the names and descriptions come from the docs' schema constants.
- **Event handling:** `set_notes` and `write_document` only acknowledge the call. The state writes and the `mcp__copilotkit__` prefix stripping happen in the server's event loop, as in the Python backend.
- **System prompt:** one harness line telling Claude to use `write_document`.
- **Runtime:** the routes `sharedStateReadWriteAgent` and `sharedStateStreamingAgent`, both pointing at the same agent, so pages 9.1, 9.2 and 9.3 work.
- **Dependencies:** `@copilotkit/runtime@1.89.0` and `@ag-ui/client@1.0.5` are installed in this folder as well. The agent's own install brought a second copy of `@ag-ui/client`, and `runtime.ts` failed to type-check with two `AbstractAgent` types.

Tested without a model call, because this backend can fall back to the machine's Claude login:
- A temporary preload script replaced `ClaudeAgentAdapter.prototype.run` with scripted events, then loaded the real `agent-server.ts`.
- Tool names arrive unprefixed.
- `document` streams into state ("Roses " → "Roses are red"), `set_notes` replaces the notes, and the UI's `preferences` are kept.
- The runtime's `/info` lists the two new routes.
- The real MCP tool round trip hasn't run yet, because it needs a model call.

## MS Agent Harness (.NET): extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/ms-agent-harness-dotnet/AGUIServer/Program.cs` also includes backend code from five .NET React Native docs pages. It stays one agent (`MyAgent`) on `/`, so `runtime.ts` is unchanged (`default`):

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/ms-agent-harness-dotnet/generative-ui/tool-rendering | The docs' `GetWeather` (68°, Sunny), registered as `get_weather` with `AIFunctionFactory.Create` | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **68°** |
| /react-native/ms-agent-harness-dotnet/shared-state | `AGUIStreamOptions.MapContent` (JSON `DataContent` → `STATE_SNAPSHOT`) and the `StateStreamingAgent` wrapper, **read path only** | **7.1**: tapping the preference button and asking keeps the state. The agent never writes `notes`, so *"Remember…"* adds nothing |
| /react-native/ms-agent-harness-dotnet/shared-state/agent-readonly | `InjectContextMiddleware` (context → system message) | **7.3**: *"What is my name?"* |
| /react-native/ms-agent-harness-dotnet/agent-app-context | The same `InjectContextMiddleware`, plus the docs' sentence "Use the provided context about colleagues to answer questions." **Backend only:** you chose not to add its frontend (`YourComponent`, which imports the web `@copilotkit/react-core/v2`) | **7.3**, or any page that sends context |
| /react-native/ms-agent-harness-dotnet/human-in-the-loop/useInterrupt | One instruction line: call `schedule_meeting` when the user wants to book a meeting. The tool itself lives in the app | **11.1** (new page, the docs' `MeetingChat`): *"Book a call about the roadmap."* Also works on 8.1 |

Not from the docs, or changed:
- **Shared state, the elided step:** the docs' wrapper has `// ... run the inner agent and build the new state snapshot`, and the linked `SharedStateAgent.cs` is a sales-pipeline flow. As you chose, the gap is filled with the read path only: the wrapper runs the agent unchanged and yields the UI's state back as the snapshot. It skips the snapshot when the request has no state. Its constructor and `_jsonSerializerOptions` (`JsonSerializerOptions.Web`) are ours.
- **useInterrupt agent:** the docs' `InterruptAgent` (`AsLunaChatClient`, `AsHarnessAgent` with undefined token constants, undefined `SystemPrompt`, the sales `SharedStateAgent`) is left out. As you chose, the instruction line is on the one agent; its wording is ours.
- **useInterrupt page, the Approve/Cancel and multi-interrupt snippets:** not added. The .NET agent sends no standard interrupts, and the same snippets are already on 9.7.
- **`GetWeather`:** wrapped in a `static class D5ParityAgents` and made `internal`, so `Program.cs` can register it.
- **Order:** `StateStreamingAgent` wraps the base agent, and the context middleware wraps that. `app.Run("http://localhost:8000")` is kept from the quickstart, not the docs' `await app.RunAsync()`.

Tested without a model call: a copy of `Program.cs` pointed at a local fake OpenAI server, on spare ports.
- The model received the `get_weather` tool, the instructions and the context system message.
- The `get_weather` result was `{"city":"San Francisco","temperature":68,…}`.
- `STATE_SNAPSHOT` echoed `{"notes":["a"],"preferences":{"tone":"concise"}}`.
- A frontend `schedule_meeting` tool reached the model next to `get_weather`.
- A real gpt-5 round trip hasn't run.

## LlamaIndex: extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/llamaindex/main.py` also includes backend code from two LlamaIndex React Native docs pages. It stays one router on the quickstart's `gpt-5` LLM, so `runtime.ts` is unchanged (`default`):

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/llamaindex/generative-ui/tool-rendering | The docs' simple `agent.py` `get_weather`, in `backend_tools` | **6.2** (also 3.2): *"What's the weather in San Francisco?"* The tool returns a sentence, not JSON, so the card shows the location and "The weather in San Francisco is sunny and 70 degrees." instead of a temperature |
| /react-native/llamaindex/shared-state | The docs' `set_notes` (writes `state["notes"]` in `ctx.store`), `frontend_tools=[]` and `initial_state` | **7.1**: *"Remember that I like hiking."* adds a note. The router puts the UI's state in a `<state>` block on the latest user message, so the preference button is visible to the model |

Not from the docs, or changed:
- **One router:** the docs' separate `shared_state_read_write_router` is merged into the quickstart router, as you chose (both would mount at `/run`).
- **System prompt:** the page's `SYSTEM_PROMPT` is never defined, so the quickstart prompt is kept, as you chose.
- **LLM:** the quickstart's `OpenAILike(model="gpt-5")`, not the docs' `OpenAI(model="gpt-6-luna")`.
- **Imports:** `Annotated`, `Any` and `Context` (`llama_index.core.workflow`), which the docs' excerpt uses without showing.
- **Left out:** the page's second, showcase `src/agents/agent.py` (the JSON `get_weather` with `get_weather_impl` from an unshown `tools` package, plus unrelated frontend tools).
- **`initial_state`:** used only when the request has no state. The RN app always sends a state object, so the seed preferences usually don't appear.

Tested without a model call: uvicorn on a spare port, with `OPENAI_API_BASE` pointed at a local fake OpenAI server.
- The model received `get_weather` and `set_notes`, and the `<state>` block.
- `get_weather` streamed as `TOOL_CALL_CHUNK`. Its result ("…sunny and 70 degrees.") arrived as a tool message in `MESSAGES_SNAPSHOT`.
- `set_notes` produced `STATE_SNAPSHOT` `{"preferences":{"tone":"concise"},"notes":["likes hiking"]}`.
- A real gpt-5 round trip hasn't run.

## Five more quickstart backends (plain chat agents)

Five more folders follow the same layout, with only the quickstart code and no extra sections. Every chat page (1.1, 2.x, 3.x) works with no frontend change.

| Folder | Docs page / tab | Runtime ids |
| --- | --- | --- |
| `built-in-agent/` | /quickstart: the docs' `BuiltInAgent` route. There's only a `runtime.ts`, because the agent runs in the runtime and calls the model directly | `default`, `home` |
| `ms-agent-python/` | /ms-agent-python/quickstart, bring your own, Python tab | `my_agent`, `default`, `home` |
| `ms-agent-dotnet/` | /ms-agent-dotnet/quickstart, bring your own, .NET tab | `my_agent`, `default`, `home` |
| `strands-typescript/` | /strands-typescript/quickstart, bring your own, TypeScript tab | `strands_agent`, `default`, `home` |
| `deepagents-typescript/` | /deepagents/quickstart, TypeScript tab, "Deep Agent" runtime tab (`LangGraphAgent`) | `sample_agent`, `default`, `home` |

Changes from the docs:
- **Models:** `gpt-5` instead of `gpt-6-luna` in every backend: `openai:gpt-5` for the built-in agent and Deep Agents. The .NET agent also drops the `ConfigureOptions` block that set `ReasoningEffortLevel = "none"`, because `gpt-5` rejects it. In MS Agent Python, `gpt-5` is the default for `OPENAI_CHAT_MODEL_ID` and `AZURE_OPENAI_CHAT_DEPLOYMENT_NAME`.
- **MS Agent Python: `single_user=True`** on `add_agent_framework_fastapi_endpoint`. `agent-framework-ag-ui` 1.8.1 won't start unless one authorization mode is set, and the docs' code sets none. This is a local, one-user backend.
- **MS Agent Python: `requires-python = ">=3.12"`**, like the other uv projects (`uv init` wrote `>=3.14`).
- **Strands TypeScript:** `@copilotkit/runtime@1.89.0` and `@ag-ui/client@1.0.5` are also installed in this folder. `@ag-ui/aws-strands` brought its own copy of `@ag-ui/client`, and `runtime.ts` failed to type-check with two `AbstractAgent` types, the same problem as in `claude-sdk-typescript`.
- **`npm run dev` scripts** were added to `strands-typescript` and `deepagents-typescript`. They run the docs' start commands.
- **Built-in agent:** `BUILT_IN_AGENT_MODEL` is a harness option. The docs hard-code the model string.
- **`ms-agent-dotnet` and `ms-agent-harness-dotnet`** have the same quickstart code. This folder keeps it plain, without the harness folder's extra sections.

Verified:
- All five `runtime.ts` files and the Strands `main.ts` type-check, and `ms-agent-dotnet` builds.
- Each backend was started, its runtime's `/info` listed the ids above, and a run through `default` reached the model:
  - **Built-in agent, MS Agent Python, MS Agent .NET and Strands TypeScript:** run with a dummy `OPENAI_API_KEY`. Each failed only with OpenAI's 401.
  - **Deep Agents TypeScript:** answered for real. The shell's `OPENAI_API_KEY` took precedence over the dummy `.env`. *"What is the weather in Paris?"* called `get_weather` and replied "The weather in Paris is sunny."

## Built-in agent: extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/built-in-agent/runtime.ts` also includes backend code from four Built-in Agent React Native docs pages, all on the one `BuiltInAgent` (`default` and `home`):

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/built-in-agent/generative-ui/tool-rendering | `get_weather`, a `defineTool` server tool that returns `{ temperature: 72, condition: "sunny", location }` | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **72°** |
| /react-native/built-in-agent/shared-state | `prompt: SYSTEM_PROMPT`. Nothing else is needed: config mode adds the `AGUISendStateSnapshot` and `AGUISendStateDelta` tools on every run | **7.1**: *"Remember that I like hiking."* adds a note. The preference buttons write state that's added to the prompt |
| /react-native/built-in-agent/model-selection | `"model"` in `overridableProperties`. The model string stays `openai:gpt-5` by default | **12.1** (new): pick OpenAI, Anthropic or Gemini, then chat |
| /react-native/built-in-agent/advanced-configuration | `maxSteps: 5`, `providerOptions: { openai: { reasoningEffort: "high" } }`, `temperature: 0.5` and `overridableProperties: ["model", "temperature", "prompt"]` | Every page |

Keys, in the runtime's environment, for whichever providers you pick on 12.1: `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` and `GOOGLE_API_KEY`.

```bash
export OPENAI_API_KEY=sk-... ANTHROPIC_API_KEY=sk-ant-... GOOGLE_API_KEY=...
cd backends && npm run runtime:built-in-agent
```

Not from the docs, or changed, as you chose:
- **Weather tool:** the tool-rendering page's sample is a TanStack AI `toolDefinition` named `weather`, and the page doesn't show how it attaches to the agent. This uses the server-tools page's `defineTool` `getWeather` instead, with the same body, named `get_weather`. The tool-rendering page says the backend must expose that name, and the app's `useRenderTool` card matches it.
- **`SYSTEM_PROMPT`:** the shared-state page uses it but never defines it, so it's the generic prompt "You are a helpful assistant.".
- **Advanced configuration:** only the three options above. The `maxSteps` example's `searchDocs` and `createTicket` aren't defined, so `tools` holds only `get_weather`.
- **Page 12.1:** the docs show only `properties={{ model: "anthropic:claude-sonnet-4-6" }}` on the provider. The three-way picker and the rendered `CopilotChat` are harness additions. The model strings are the docs' Anthropic and Google examples (`anthropic:claude-sonnet-4-6` and `google:gemini-3.8-flash`), plus `openai:gpt-5` in place of `openai:gpt-6-luna`.
- **Dependencies:** `zod` (3.25.76, as in the app) added to `backends/package.json`. It was only there indirectly.

Tested without a model call. `OPENAI_BASE_URL` pointed at a local fake server that recorded the request and answered 401:
- The OpenAI request was `POST /v1/responses` with `model: gpt-5` and `reasoning: { effort: "high" }`.
- It carried the tools `get_weather`, `AGUISendStateSnapshot` and `AGUISendStateDelta`.
- The system prompt was "You are a helpful assistant." followed by the request's state, under "Application State".
- **`temperature` was not sent.** It isn't in the gpt-5 request, so the AI SDK drops it for this reasoning model. It may still apply to the Anthropic and Gemini models.
- With `forwardedProps.model` set to `anthropic:claude-sonnet-4-6` or `google:gemini-3.8-flash`, the run went to Anthropic or Google. Each rejected the dummy key (`invalid x-api-key` / `API key not valid`).
- Both `tsc` runs pass: the app and `runtime.ts`.
- A real tool call, then the reply after it (`maxSteps`), hasn't run yet, because it needs a real model call.

## LangGraph Python: extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/langgraph-python/` also includes backend code from ten LangGraph Python React Native docs pages. As you chose, the sections are merged into the one `default` agent where they can be. Two graphs run on their own paths on the same server (:8123).

`default` is now the docs' `create_agent` FastAPI server, from agent-app-context `?impl=prebuilt`. It replaces the quickstart's one-node `mock_llm` graph, because the middleware below works only with `create_agent`.

| Docs page | Backend code | Path → runtime ids | App page to test |
| --- | --- | --- | --- |
| /react-native/langgraph-python/generative-ui/tool-rendering | `get_weather` `@tool` (68°, Sunny) | `/` → `default` | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **68°** |
| /react-native/langgraph-python/generative-ui/state-rendering | `CopilotKitMiddleware` only. See the gaps below | `/` → `sharedStateReadWriteAgent` | **9.1**: the status line follows the run ("Working..." / "Idle") |
| /react-native/langgraph-python/shared-state/streaming | `AgentState` (`document`), `write_document` (`Command`), `StateStreamingMiddleware(StateItem("document", "write_document", "document"))` and its prompt | `/` → `sharedStateStreamingAgent` | **9.3**: *"Write a short poem about the sea."* The text grows above the chat |
| /react-native/langgraph-python/shared-state/agent-readonly | Its system prompt. `CopilotKitMiddleware` adds the entries to the prompt | `/` → `default` | **7.3**: *"What is my name?"* |
| /react-native/langgraph-python/human-in-the-loop/useInterrupt | `interrupt_agent.py`: `SYSTEM_PROMPT`, `_candidate_slots` and `schedule_meeting` with `interrupt()` | `/interrupt` → `gen-ui-interrupt` | **8.4**: *"Book a call about the roadmap."* Tap **Tomorrow at 09:00** |
| /react-native/langgraph-python/human-in-the-loop/headless | Same interrupt agent (the page's backend is only `CopilotKitMiddleware` plus "use `interrupt()`") | `/interrupt` → `interrupt-headless` | **9.5**: tap **Book call**, then a slot |
| /react-native/langgraph-python/human-in-the-loop/governed-actions | `send_email` `@tool`: builds the action envelope and calls `interrupt({"action": ...})`. It sends only on an approved answer with a matching id and reference | `/` → `default` | **8.3**: *"Send an email to sam@example.com saying we ship Friday."* The interrupt card appears. The tool-call card (`approve_governed_action`) is a frontend tool, which the middleware forwards |
| /react-native/langgraph-python/agent-app-context?impl=prebuilt | `create_agent` + `CopilotKitMiddleware` + `MemorySaver`, served with FastAPI (`main.py`) | `/` → `default` | **7.4** (new), *Prebuilt agent*: *"Who are my colleagues?"* |
| /react-native/langgraph-python/agent-app-context?impl=graph | `app_context_graph.py`: `AgentState(CopilotKitState)` and `chat_node`, which reads `state["copilotkit"]["context"]` and `json.loads` the colleagues | `/app-context-graph` → `app-context-graph` | **7.4** (new), *Custom graph*: *"Who are my colleagues?"* |
| /react-native/langgraph-python/guardrails | `guardrails.py`: `InputFirewall`, `OutputFirewall` and `ToolFirewall`, plus the three `PIIMiddleware` entries. All come before `CopilotKitMiddleware`, as the ordering section says | `/` → `default` | Any `default` page: *"My email is jane@example.com"*. The model sees `[REDACTED_EMAIL]` |

Not from the docs (flagged in the code):
- **Stand-ins for the "your own" functions**, as you asked:
  - `deliver_email`, in `main.py`, only logs the email.
  - `screen_input`, `redact_sensitive` and `tool_call_allowed`, in `guardrails.py`, allow and change nothing.
  - So the three firewalls run but never block or rewrite anything. `PIIMiddleware` does the real screening.
- **One agent:** the docs' per-page graphs are merged into one `create_agent`. The system prompts the features need are joined: the quickstart's, the streaming one and the read-only one.
- **`state_schema`:** the streaming page's `AgentState`. `CopilotKitMiddleware` adds the `copilotkit` keys itself, which the prebuilt page's `state_schema=CopilotKitState` would otherwise supply.
- **The interrupt graph:** the docs' `interrupt_agent.py` imports `create_agent`, but never calls it. The `graph = create_agent(...)` at its end is ours, with `MemorySaver` so the run can resume. It has its own path, because page 8.1's frontend `schedule_meeting` would clash with it on `default`. `CopilotKitMiddleware` doesn't dedupe tool names.
- **The custom graph:** its wiring isn't on the page. It's the quickstart's (START → `chat_node` → END, `MemorySaver`). `pass` replaces the `# ... Your defined state properties` body.
- **Model:** `gpt-5` everywhere, with `reasoning_effort="none"` removed.
- **Dependency:** `langchain>=1`, added explicitly, as the agent-app-context page asks. It was only installed indirectly.
- **Runtime:** the routes `sharedStateReadWriteAgent`, `sharedStateStreamingAgent`, `gen-ui-interrupt`, `interrupt-headless` and `app-context-graph`.

Not integrated: the code is missing, or only half shown on the page:
- **State rendering:** `set_notes`, `PreferencesInjectorMiddleware` and `AgentState` are used but never shown, and its prompt depends on them. So page 9.1 shows "Idle / 0 of ? complete", as on Mastra. `ResearchProgress` reads `status`, `draft`, `completed` and `total`, which no LangGraph page writes.
- **Tool rendering:** the concierge `SYSTEM_PROMPT`, which names tools the page doesn't define (flights, stocks, `roll_d20`), and the unused imports. The page builds no agent with them.
- **The custom-graph alternatives with elided bodies:**
  - state rendering's `language` node (`# ...`)
  - streaming's `copilotkit_customize_config` node (undefined `model`, `tools` and `step_progress_tool`) and its `copilotkit_emit_state` loop
  - useInterrupt's `agent_node` (`# ...`)
- **Guardrails, `OutputFirewall.awrap_model_call`:** kept as the docs have it (`# ...same scrubbing as above`). It only awaits the handler. CopilotKit runs the async path, so `redact_sensitive` never runs.

Known gaps:
- **Page 8.2 stays on `default`:** its `MeetingChat` has no `agentId`, and `default` has no `schedule_meeting` interrupt. Use **8.4**.
- **Page 9.5 shows "Pick a slot for a call":** the LangGraph adapter sends a custom `on_interrupt` event, so `interrupt` is `null` and the docs' panel never reads `event.value`.
- **The docs' dates are in the past:** the fixed `chosen_time` on 8.4 and the slots on 9.5. The tool only echoes the label back.

Tested without a model call. A scripted LangChain chat model replaced `ChatOpenAI`, and the runs went through the real FastAPI endpoints:
- `get_weather` returned 68°.
- `write_document` sent `CUSTOM PredictState [{state_key: "document", tool: "write_document", tool_argument: "document"}]`, then the arguments in `TOOL_CALL_ARGS` chunks. The final `STATE_SNAPSHOT` had the full document.
- `send_email` paused with `on_interrupt` and the action envelope. Resuming with the matching `approved` / `actionId` / `reference` ran the `deliver_email` stand-in and returned "Email sent to sam@example.com.".
- *"My email is jane@example.com"* reached the model as `My email is [REDACTED_EMAIL]`.
- A read-only context entry reached the `default` system prompt.
- `/interrupt` paused with the topic and four slots dated from today. Resuming returned "Meeting scheduled for Tomorrow: roadmap".
- `/app-context-graph` put "John Doe (Developer), Jane Smith (Designer), Bob Wilson (Product Manager)" into the system message.
- The runtime's `/info` lists all eight ids. A real gpt-5 round trip hasn't run.

## Google ADK: extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/google-adk/main.py` also includes backend code from three Google ADK React Native docs pages. As you chose, everything is merged into the quickstart `LlmAgent` (`assistant`) on `/` (`default`).

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/google-adk/generative-ui/tool-rendering | `get_weather(tool_context, location)` (68°, Sunny), from `tool_rendering_common.py` | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **68°** |
| /react-native/google-adk/shared-state/streaming | `write_document` (writes `tool_context.state["document"]`), `_INSTRUCTION`, `AGUIToolset()`, `SHARED_STATE_STREAMING_PREDICT_STATE`, and `predict_state` + `streaming_function_call_arguments=True` on `ADKAgent` | **9.3**: *"Write a short poem about the sea."* The runtime adds the route `sharedStateStreamingAgent` |
| /react-native/google-adk/agent-app-context | `BASE_INSTRUCTION`, `render_context` and `build_instruction`. The agent's `instruction` is now an `InstructionProvider` that reads `ctx.state[CONTEXT_STATE_KEY]` | **7.4** (new), *Prebuilt agent* option: *"Who are my colleagues?"* The *Custom graph* option is LangGraph only, and fails here with "agent not found" |

Not from the docs, or changed:
- **One agent:** the docs' `SharedStateStreamingAgent` and `colleagues_agent` are merged into the quickstart agent. The quickstart's line, `_INSTRUCTION` and the docs' `BASE_INSTRUCTION` text are joined into one `BASE_INSTRUCTION`. So `default` is told to answer only about the colleagues the page sent, and pages without them get "the page sent no colleagues" for colleague questions.
- **Model:** the quickstart's `gemini-3.8-flash`, in place of the streaming page's undefined `get_model()`.
- **Not integrated:**
  - `after_model_callback=stop_on_terminal_text`. The page imports it from `agents.shared_chat`, which it only links on GitHub. The docs say it stops Gemini repeating a tool call after its final text, so expect that on 9.3.
  - The "Or read it inside a tool" `find_colleague`. Its body is elided (`# ...`).
  - The unused `random` imports.
- **Streaming granularity:** per-token argument streaming needs Vertex AI. With a `GOOGLE_API_KEY` (AI Studio), the page says the middleware logs a `UserWarning` and streams in larger chunks.

Tested without a model call:
- `build_instruction` puts the colleagues entry and the `write_document` rule into the prompt.
- `write_document` stores `document` in the tool state.
- `get_weather` returns 68.
- A dummy-key run on `/` streams `RUN_STARTED` … `RUN_ERROR` with Google's `API_KEY_INVALID`.
- The runtime's `/info` lists `sharedStateStreamingAgent`.

## Google Antigravity: extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/google-antigravity/main.py` also includes backend code from three Google Antigravity React Native docs pages. As you chose, all of it is on the quickstart `AntigravityAgent` (`default`), so `runtime.ts` is unchanged.

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/google-antigravity/generative-ui/tool-rendering | `get_weather` (68°, Sunny), passed in `tools=[...]` | **6.2** (also 3.2): *"What's the weather in San Francisco?"* shows a card with **68°**. The arguments arrive in one piece, as the page notes |
| /react-native/google-antigravity/shared-state | `READ_WRITE_PROMPT`, `set_notes` (`experimental_set_state({**experimental_get_state(), "notes": notes})`) and `experimental_app_state=True` | **7.1**: tap **Prefer short answers**, then *"Remember that I like hiking."* A note appears under NotesCard. The model reads state through the silent `get_shared_state` tool |
| /react-native/google-antigravity/shared-state/agent-readonly | `SYSTEM_PROMPT` and `experimental_app_context=True`. The model reads context through the silent `get_app_context` tool | **7.3**: *"What is my name?"*, then **Change name** and ask again |

Not from the docs, or changed:
- **One agent:** the docs' three `build(...)` agents call a `build` helper that the docs don't show. Their arguments are put on the quickstart's `AntigravityAgent` instead. The instructions are joined: the quickstart line, `READ_WRITE_PROMPT` and `SYSTEM_PROMPT`.
- **Import:** `experimental_get_state` and `experimental_set_state` from `ag_ui_antigravity`. The shared-state page uses them without showing the import.
- **Not integrated:**
  - Tool rendering's `SYSTEM_PROMPT`, `search_flights`, `get_stock_price` and `roll_d20`. They're never shown, so `TOOLS` holds only `get_weather`.
  - The read-only page's `upcoming_events` server tool. Its body is elided (`...`).

Tested without a model call: the app imports, and a dummy-key run on `/` streams `RUN_STARTED` … `RUN_ERROR` with Google's `API_KEY_INVALID`. A real Gemini round trip hasn't run.

## LangGraph TypeScript: extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/langgraph-typescript/` also includes backend code from eleven LangGraph TypeScript React Native docs pages. As in the Python backend, the code goes into `default` where it can. Here, though, the pages show two complete base graphs, and neither can hold everything. So both are served, as you chose, and the app picks one:

| Base | Graph (`langgraph.json`) | Runtime path | App menu switch |
| --- | --- | --- | --- |
| Prebuilt: `createAgent` + `copilotkitMiddleware` (agent-app-context `?impl=prebuilt`, TS tab) | `sample_agent` (`src/agent.ts`) | `/api/copilotkit` | *Prebuilt (createAgent)*, the default |
| Custom `chat_node` graph (`frontend-tools.ts` from the useInterrupt / headless pages) | `custom_graph` (`src/custom-graph.ts`) | `/api/copilotkit-custom` | *Custom graph (chat_node)* |

The switch is at the top of the app menu. It changes `runtimeUrl` (`src/runtimeUrl.ts`), so every page opened afterwards talks to that path. Both paths register the same ids. Only `default`, `home` and `sharedStateReadWriteAgent` change graph. Two more graphs are shared by both paths: `interrupt_agent` and `app_context_graph`.

| Docs page | Backend code | Base / graph → ids | App page to test |
| --- | --- | --- | --- |
| /react-native/langgraph-typescript/generative-ui/tool-rendering | `getWeather` (`get_weather`, 68°, Sunny) | Prebuilt → `default` | **6.2**: *"What's the weather in San Francisco?"* shows a card with **68°** |
| /react-native/langgraph-typescript/generative-ui/state-rendering | `Preferences` and the state annotation (`preferences`, `notes`) | Custom → `sharedStateReadWriteAgent` | **9.1**: the status line follows the run |
| /react-native/langgraph-typescript/shared-state | Same annotation | Custom → `default` | **7.1**: the preference button's `preferences` and any `notes` stay in `agent.state` through a run |
| /react-native/langgraph-typescript/shared-state/streaming | Not integrated (see below) | — | — |
| /react-native/langgraph-typescript/shared-state/agent-readonly | `readonly-state.ts`: the "App Context" system message built from `state.copilotkit.context` | Custom → `default`. On Prebuilt, `copilotkitMiddleware` does the same | **7.3** on either base: *"What is my name?"* |
| /react-native/langgraph-typescript/human-in-the-loop/useInterrupt | `frontend-tools.ts` (the custom base). `interrupt-agent.ts`: `candidateSlots`, `SYSTEM_PROMPT` and `scheduleMeeting` with `interrupt()` | `interrupt_agent` → `gen-ui-interrupt` | **8.4**: *"Book a call about the roadmap."* Also **8.1** (frontend tool), on either base |
| /react-native/langgraph-typescript/human-in-the-loop/headless | Same `frontend-tools.ts` and interrupt agent | `interrupt_agent` → `interrupt-headless` | **9.5**: tap **Book call**, then a slot |
| /react-native/langgraph-typescript/human-in-the-loop/governed-actions | No backend code: the page shows only the Python `send_email`. As you chose, the interrupt half is skipped. The tool-call half (`approve_governed_action`) is a frontend tool, which both bases forward | Either → `default` | **8.3**, approval card only |
| /react-native/langgraph-typescript/agent-app-context?impl=prebuilt | `createAgent({ model, tools, middleware: [copilotkitMiddleware], systemPrompt })` | Prebuilt → `default` | **7.4**, *Prebuilt agent*: *"Who are my colleagues?"* |
| /react-native/langgraph-typescript/agent-app-context?impl=graph | `AgentStateSchema` (`StateSchema` + `CopilotKitStateSchema.fields`) and `chat_node`, which `JSON.parse`s the colleagues entry | `app_context_graph` → `app-context-graph` | **7.4**, *Custom graph* |
| /react-native/langgraph-typescript/configurable | Nothing to integrate: its TS snippet sets `context` and `recursionLimit` where your own backend calls `graph.invoke(...)`. Here the LangGraph CLI server calls the graph, and `verifiedTenantId` isn't defined | — | — |

The `?impl=graph` and `?impl=prebuilt` URLs serve the same page as the Python ones, which has TypeScript tabs. Those tabs are what's used here.

Not from the docs, or changed (flagged in the code):
- **Quickstart graph replaced:** `default`'s one-node `mock_llm` graph is replaced by the prebuilt `createAgent`, as in Python.
- **Interrupt graph:** `interrupt-agent.ts` imports `ToolNode` and `StateGraph` but never builds a graph. As you chose, the `createAgent({ tools: [scheduleMeeting], middleware: [copilotkitMiddleware], systemPrompt: SYSTEM_PROMPT })` at its end is ours. The file's `Annotation.Root` state isn't passed, because `createAgent` drops `Annotation.Root` keys (tested) and the middleware adds the CopilotKit state.
- **Custom base:**
  - `frontend-tools.ts`'s and `readonly-state.ts`'s two `runChatNode` functions are merged into one: tool binding plus the context message.
  - `SYSTEM_PROMPT` is frontend-tools.ts's, because readonly-state.ts never defines its own.
- **App-context custom graph:** the `RunnableConfig` import (used, not shown), and the START → `chat_node` → END wiring (not shown).
- **Models:** `gpt-5` / `openai:gpt-5`. `reasoning_effort: "none"` and `temperature: 0` are removed, because gpt-5 rejects both.
- **Checkpointers:** the createAgent graphs and the app-context graph have none, because the LangGraph API server supplies persistence, as the prebuilt page says. `frontend-tools.ts`'s `MemorySaver` is kept as the docs have it.
- **Unused lines left out:** tool rendering's concierge `SYSTEM_PROMPT` (it names tools the page never defines), its state annotation and its unused imports, and the interrupt file's unused imports.
- **Dependencies:** `@copilotkit/sdk-js` and `langchain`, as the pages ask, plus **`zod@3.25.76`**. `@copilotkit/sdk-js` 1.90.0 needs zod 3 as a peer, and this folder had resolved zod 4, so `npm install` failed with `ERESOLVE`. 3.25.76 also satisfies `@langchain/langgraph`, and it's the app's version.
- **Runtime:** two `CopilotRuntime`s on one port, routed by path. The extra ids are `sharedStateReadWriteAgent`, `gen-ui-interrupt`, `interrupt-headless` and `app-context-graph`.

Not integrated: the code is missing, or only half shown:
- **State streaming:** the TS pages show only the `copilotkitCustomizeConfig({ emitIntermediateState: [...] })` + `modelWithTools.invoke(...)` fragment. `write_document`, `systemMessage` and `modelWithTools` are never defined for TS. Its `copilotkitEmitState` loop uses undefined `steps`. So page 9.3 doesn't stream on this backend, and no `sharedStateStreamingAgent` route is registered.
- **Shared state:**
  - `set_notes` and the preferences-injecting node ("See `src/agent/shared-state-read-write.ts`", never shown). So on the custom base `notes` is never written, and the model doesn't see `preferences`.
  - On the prebuilt base, `createAgent` drops the annotation, so 7.1 / 9.1 hold no agent-side state there.
- **Custom base, backend tools:** no page shows the custom graph's ToolNode loop, so `get_weather` isn't bound there. Use the prebuilt base for 6.2.
- **Governed actions, interrupt half:** only Python code is shown.

Known gaps, left as the docs have them:
- **`custom-graph.ts` fails strict `tsc`** at `appContext.trim()`. The docs' `readonly-state.ts` checks `typeof appContext === "string"` on a value the SDK types as an array, so TypeScript narrows it to `never`. The LangGraph CLI doesn't type-check, so the graph runs.
- **Page 9.5 shows "Pick a slot for a call"**, as on Python. The adapter sends a custom `on_interrupt` event, so `interrupt` is `null`.
- **The "Custom graph" menu switch only works with this backend.** Every other runtime serves only `/api/copilotkit`. Leave it on *Prebuilt* for them.

Tested without a model call. A local fake OpenAI server answered both the Responses API (used by `createAgent`) and Chat Completions (used by the custom graphs), with scripted tool calls. The LangGraph CLI ran on a spare port, and the runtime pointed at it. Every run went through the runtime's AG-UI `/agent/<id>/run` route:
- The LangGraph CLI registered `sample_agent`, `custom_graph`, `interrupt_agent` and `app_context_graph`. Both runtime paths' `/info` list the same seven ids.
- **Prebuilt `default`:** `get_weather` ran and returned 68°. A read-only context entry reached the model request. A frontend tool was sent to the model next to `get_weather`.
- **Custom `default`:** the model got a second system message, "App Context", with the entry. The UI's `preferences` and `notes` came back in `STATE_SNAPSHOT`. A frontend tool was bound.
- **`gen-ui-interrupt`:** `schedule_meeting` paused with `on_interrupt` (topic plus four slots dated from today). Resuming returned "Meeting scheduled for Tomorrow: roadmap".
- **`app-context-graph`:** the system message named John Doe (Developer), Jane Smith (Designer) and Bob Wilson (Product Manager).
- The app and `runtime.ts` type-check. A real gpt-5 round trip hasn't run.

## MS Agent Framework (Python): extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/ms-agent-python/` also includes backend code from six MS Agent Python React Native docs pages. As you chose, everything that can share goes on the quickstart agent (`/`, `default`), and the streaming and interrupt agents each get their own path. Each docs file keeps its name: `agent.py`, `shared_state_read_write_agent.py`, `readonly_state_agent_context.py`, `shared_state_streaming.py`, `interrupt_agent.py`. `main.py` puts them together.

| Docs page | Backend code | Path → runtime id | App page to test |
| --- | --- | --- | --- |
| /react-native/ms-agent-python/generative-ui/tool-rendering | `get_weather` only (`agent.py`) | `/` → `default` | **6.2**: *"What's the weather in San Francisco?"* shows a card with **72°** |
| /react-native/ms-agent-python/shared-state | `STATE_SCHEMA`, `PREDICT_STATE_CONFIG` and `set_notes`, passed to the default agent | `/` → `default` | **7.1**: *"Remember that I like hiking."* adds a note. The preference button writes state the model sees |
| /react-native/ms-agent-python/shared-state/agent-readonly | `ContextAwareAgent` wraps the default agent | `/` → `default` | **7.3**: *"What is my name?"* |
| /react-native/ms-agent-python/agent-app-context | The same code as agent-readonly | `/` → `default` | **7.4**: *"Who are my colleagues?"* |
| /react-native/ms-agent-python/shared-state/streaming | `write_document`, `SharedStateStreamingFrameworkAgent` and `create_shared_state_streaming_agent` | `/shared-state-streaming` → `sharedStateStreamingAgent` | **9.3**: *"Write a short poem about the sea."* |
| /react-native/ms-agent-python/human-in-the-loop/useInterrupt | `create_interrupt_agent`, with the docs' scheduling prompt and no backend tools | `/interrupt` → `gen-ui-interrupt` | **13.1** (new): *"Book a call about the roadmap."* |

Not from the docs, or changed, as you chose:
- **`get_weather_impl` (`tools.py`):** a dummy that returns `{"city", "temperature": 72, "conditions": "Sunny"}`. The page imports it from a `tools` module it doesn't show. That snippet's sales-todo tools, `STATE_SCHEMA` and `PREDICT_STATE_CONFIG` are left out.
- **`SYSTEM_PROMPT`:** both pages use it without defining it. Shared state: "You are a helpful assistant. When the user tells you something to remember, call `set_notes` with the FULL list of notes." Streaming: "You are a helpful assistant. When the user asks you to write or draft text, call `write_document`."
- **One default agent:** the quickstart `Agent` gets that prompt and the tools `get_weather` and `set_notes`. It's wrapped in `ContextAwareAgent`, with the shared-state page's `state_schema` and `predict_state_config` and `require_confirmation=False`. The docs' `create_shared_state_read_write_agent` and `create_agent` aren't used.
- **Imports:** added to `interrupt_agent.py`, whose snippet uses `dedent`, `Agent`, `BaseChatClient` and `AgentFrameworkAgent` without importing them. The two streaming snippets are merged into one file.
- **`single_user=True`** on every endpoint, as on the quickstart.
- **Page 13.1:** the docs' `MeetingChat` with `<CopilotChat agentName="gen-ui-interrupt" />`, so the chat runs on the scheduling agent. The frontend tool has no `agentId`, so that agent gets it too.
- **Model:** the quickstart reads `OPENAI_CHAT_MODEL_ID` first and falls back to `gpt-5`. On this machine the shell profile sets `OPENAI_CHAT_MODEL_ID`, so the test runs used `gpt-4o-mini`.

Tested without a model call. `OPENAI_BASE_URL` pointed at a local fake server that recorded each request and answered 401:
- **`default`:** the request had the tools `get_weather`, `set_notes` and the app's `schedule_meeting`, and the shared-state prompt. The UI's state was added to the prompt, and the colleagues context arrived as a "## Context from the application" system message. The run first sent `STATE_SNAPSHOT {preferences}`.
- **`sharedStateStreamingAgent`:** the request had `write_document` and the streaming prompt. The seed `STATE_SNAPSHOT` came right after `RUN_STARTED`.
- **`gen-ui-interrupt`:** the request had only the app's `schedule_meeting` tool and the docs' scheduling prompt.
- A real tool round trip hasn't run yet, because it needs a model call.

## MS Agent Framework (.NET): extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/ms-agent-dotnet/AGUIServer/Program.cs` also includes backend code from seven MS Agent .NET React Native docs pages, combined as you chose:

| Docs page | Backend code | Path → runtime id | App page to test |
| --- | --- | --- | --- |
| /react-native/ms-agent-dotnet/generative-ui/tool-rendering | `GetWeather` only, registered as `get_weather` | `/` → `default` | **6.2**: *"What's the weather in San Francisco?"* shows a card with **20°** |
| /react-native/ms-agent-dotnet/generative-ui/state-rendering | `MapContent` and `StateStreamingAgent`, read path only | `/` → `default`, `sharedStateReadWriteAgent` | **9.1**: shows "Idle". The agent never writes `status`, `draft` or counts |
| /react-native/ms-agent-dotnet/shared-state | The same code as state rendering | `/` → `default` | **7.1**: the preference button's state is echoed back. *"Remember…"* adds nothing |
| /react-native/ms-agent-dotnet/shared-state/agent-readonly | `InjectContextMiddleware` and the page's instructions | `/` → `default` | **7.3**: *"What is my name?"* |
| /react-native/ms-agent-dotnet/agent-app-context | The same code as agent-readonly | `/` → `default` | **7.4**: *"Who are my colleagues?"* |
| /react-native/ms-agent-dotnet/shared-state/streaming | The docs' `AGUIAssistant` with `step_progress`, and `MapCall` → `observed_steps` (`.WithMetadata(streamOptions)`) | `/shared-state-streaming` → `sharedStateStreamingAgent` | **9.3** shows nothing, because `DocumentView` reads `document` and this agent writes `observed_steps`. Left as the docs have it |
| /react-native/ms-agent-dotnet/human-in-the-loop/useInterrupt | The docs' `InterruptAgent` instructions, with no tools | `/interrupt` → `gen-ui-interrupt` | **13.1** (new): *"Book a call about the roadmap."* |

Not from the docs, or changed, as you chose:
- **Tool rendering:** the page is the showcase's whole `Program.cs`. Only `GetWeather` is taken, wrapped in a static class, without the showcase factory's `_logger` line. **`WeatherInfo` isn't shown**, so it's a record with the six properties `GetWeather` sets. It serializes camelCase (`temperature`).
- **Shared state, the elided step:** read path only, as in `ms-agent-harness-dotnet`. The wrapper runs the agent unchanged and sends the UI's state back as the snapshot. Its constructor and `_jsonSerializerOptions` (`JsonSerializerOptions.Web`) are ours.
- **useInterrupt:** a plain agent from the quickstart's chat client, without the docs' undefined `_openAiClient`, `AsLunaChatClient()` and `SharedStateAgent` wrapper.
- **Streaming:** the page's separate program is mapped on its own path in the same `Program.cs`.
- **Instructions on `/`:** the agent-readonly and app-context pages' text, "You are a helpful assistant. Use the provided context about colleagues to answer questions.".
- **Model:** `gpt-5` everywhere, without `ReasoningEffortLevel = "none"`. `app.Run("http://localhost:8000")` is kept from the quickstart.

Tested without a model call. A scratchpad copy of `Program.cs`, with only the OpenAI endpoint changed to a local fake chat server, ran behind the real runtime:
- **`default`:** the request had `get_weather` and the app's `schedule_meeting`, the instructions, and "The following context from the user's application is available: - The current user's colleagues: …". The run ended with `STATE_SNAPSHOT` echoing `{"notes":["a"],"preferences":{"tone":"concise"}}`.
- **`get_weather`'s result** was `{"city":"San Francisco","temperature":20,"conditions":"sunny","humidity":50,"windSpeed":10,"feelsLike":25}`.
- **`sharedStateStreamingAgent`:** the fake's `step_progress` call produced `STATE_SNAPSHOT {"observed_steps":["plan","build"]}`, then the tool result and a reply.
- **`gen-ui-interrupt`:** the request had the scheduling instructions and the app's `schedule_meeting`.
- The real project builds with 0 warnings. With a dummy key, all three paths reach OpenAI and fail only with a 401.

## Strands (TypeScript): extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/strands-typescript/` also includes the backend code from /react-native/strands-typescript/generative-ui/tool-rendering. The shared-state and useInterrupt pages are skipped, as you chose.

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/strands-typescript/generative-ui/tool-rendering | `getWeather` (`get_weather`) in `src/agent/tools.ts`, passed to the agent's `tools` in `main.ts` | **6.2**: *"What's the weather in San Francisco?"* shows a card with **72°** |

Not from the docs, as you chose:
- **`getWeatherImpl`:** a dummy that returns `{ city, temperature: 72, conditions: "Sunny" }`.
- **Imports:** the `tool` and `z` imports, which the snippet doesn't show.
- **Dependencies:** `zod@4.6.7` added to `package.json`. It's the version `@strands-agents/sdk` already brought in.

Tested without a model call: the request to a local fake server carried `get_weather` (plus the app's frontend tool) and the quickstart prompt. `tsc` passes.

## Deep Agents (TypeScript): extra sections integrated

> **Per-section agents:** this section describes the docs code that was integrated. Where it says the pages share one merged agent, that is superseded: each section with backend tools now has its own agent. See [Per-section agents](#per-section-agents).


`backends/deepagents-typescript/agent.ts` also includes the TypeScript snippets from four Deep Agents React Native docs pages, all on the quickstart agent (`sample_agent`, `default`). useInterrupt is skipped, as you chose.

| Docs page | Backend code | App page to test |
| --- | --- | --- |
| /react-native/deepagents/generative-ui/tool-rendering | `getWeather`, which replaces the quickstart's tool of the same name | **6.2**: the card shows the sentence "The weather for San Francisco is 70 degrees.", not a temperature, because the result isn't JSON |
| /react-native/deepagents/shared-state | `languageStateMiddleware` and `createCopilotkitMiddleware({ exposeState: ["language"] })`, which replaces the quickstart's `copilotkitMiddleware` | **7.1**: tap **Language: Spanish**, and the agent answers in Spanish |
| /react-native/deepagents/generative-ui/state-rendering | The same code as shared state. The runtime adds the route `sharedStateReadWriteAgent` | **9.1** shows "Idle", because this agent has no `status`, `draft` or counts. Left as the docs have it |
| /react-native/deepagents/shared-state/streaming | `SearchSchema`, `searchesStateMiddleware`, `report_research_progress` (returns a `Command`) and `stateStreamingMiddleware(stateItem(searches))` | Backend only, as you chose. Ask *"Research AI agent frameworks."* and check `searches` in agent state |

Not from the docs, or changed:
- **One agent:**
  - The pages' prompts are joined: the quickstart's sentence, then the state sentences, then the streaming sentence.
  - The tools are `getWeather` and `reportResearchProgress`.
  - The middleware runs in this order: language state, searches state, CopilotKit (`exposeState: ["language"]`), state streaming.
- **Imports:** the streaming snippet's `tool` from `@langchain/core/tools` is imported as `coreTool`, because the tool-rendering snippet imports `tool` from `langchain` into the same file.
- **Dependencies:** `@langchain/core@1.5.0` added to `package.json`. The streaming snippet imports it directly, and it was only there indirectly.
- **Model:** `openai:gpt-5`.

Tested without a model call. The LangGraph CLI ran with a dummy key and `OPENAI_BASE_URL` pointed at a local fake server:
- The request had `get_weather`, `report_research_progress`, the Deep Agents built-ins and the app's frontend tool, plus the joined prompt.
- The UI's `language: "spanish"` was added as "Current agent state".
- The stream carried the `predict_state` mapping `searches ← report_research_progress.searches`.
- The runtime's `/info` lists `sharedStateReadWriteAgent`.
- `agent.ts` and `runtime.ts` type-check.
- A real run hasn't happened yet: the fake can't answer in the Responses format, so those runs ended with "empty response".
