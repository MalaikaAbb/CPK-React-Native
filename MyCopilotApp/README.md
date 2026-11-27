# CopilotKit React Native: docs test harness

This app holds the frontend snippets from the CopilotKit React Native docs, one page per snippet or group of snippets. Open a page from the menu and run its test prompts to check whether the docs code works.

The snippets are copied from the docs unchanged. Anything that isn't in the docs is marked **CUSTOM** or **DUMMY** in a comment in the code, and is listed under each page below. Pages that don't work are left broken on purpose.

> The previous `App.tsx`, `README.md` and `src/` are backed up in `/tmp/claude-1000/-workspace-copilotkit-react-native-agentspec/c39970f0-7990-4502-bc49-619776bdbd02/scratchpad/backup-before-harness/`. That folder is temporary, so copy it somewhere permanent if you want to keep it.

---

## 1. Run it

Use three terminals.

```bash
# 1) Agent Spec agent (port 8000)
cd ../ag-ui/integrations/agent-spec/python/ag_ui_agentspec
uv run python main.py                         # uvicorn "main:app" on 0.0.0.0:8000

# 2) Copilot Runtime (port 8200), exposes the routes "default" and "home"
cd MyCopilotApp
npx tsx src/api/copilotkit/server.ts

# 3) App
npx react-native start                        # Metro
npx react-native run-android --active-arch-only
```

To check that the runtime is up, run `curl http://localhost:8200/api/copilotkit/info`. The response should list `default` and `home`.

**Other backends:** steps 1 and 2 above run the Agent Spec backend. To test against another framework, stop both and start one from [`../backends/`](../backends/README.md) instead. Each runs its own runtime on the same `:8200`, so the app needs no change. There are fifteen:

- **With extra feature sections integrated:** Mastra, Strands, Claude Agent SDK (Python), Pydantic AI, AG2, OpenAI Agents SDK (Python).
- **Plain quickstart chat agents:** LangGraph (Python and TypeScript), Deep Agents, Google ADK, Claude Agent SDK (TypeScript), MS Agent Harness (.NET), Agno, LlamaIndex, Google Antigravity.

The [Feature coverage](../backends/README.md#feature-coverage) table shows which pages to test on each backend.

The app uses `src/runtimeUrl.ts`, which is the quickstart's URL constant: `10.0.2.2` on the Android emulator and `localhost` on iOS. Every docs snippet that hard-codes `http://localhost:8200/...` imports this constant instead.

### How the harness works

- The **menu** lists 10 sections and 32 pages. Tap a page to open it. **‹ Menu** or the Android back button returns to the menu.
- **Each page mounts its own `CopilotKitProvider`.** Opening a page starts a fresh conversation, with no tools, renderers, context or state from other pages. Leaving the page unmounts all of it. This is how the snippets are kept apart, including the three different `ChatScreen`s and the two `composeStage` tools.
- **Refresh:**
  - To reset a conversation, go back to the menu and open the page again.
  - After changing JS/TS, Metro hot-reloads. Press `r` in the Metro terminal to reload fully.
  - After changing `server.ts`, restart terminal 2. After changing `main.py`, restart terminal 1.

### Agent Spec backend: what can work

The Agent Spec LangGraph runner (`ag_ui_agentspec/runtimes/langgraph_runner.py`) uses only the **messages** from a run. It ignores:

| Ignored by the agent | Affects these pages |
| --- | --- |
| Frontend tools that `main.py` doesn't declare as a `ClientTool` | 1.3, 1.4, 1.5, 1.6, 5.1, 6.1, 8.3 |
| `useAgentContext` entries | 1.5, 1.6, 7.3 |
| Shared state (`agent.state` / `setState`) | 7.1, 7.2 (the board still renders locally) |
| Interrupts (the agent never emits one) | 8.2, 8.3 (the interrupt half) |

The agent only knows about the tools declared in `main.py`: `get_weather` (a server tool), plus `schedule_meeting` and `offerOptions` (client tools).

On any page, if the model calls `offerOptions`, the run can hang. No page registers a frontend handler for it. On page 6.2 the catch-all renderer shows it as a spinner card.

Each page below is tagged:
- ✅ expected to work
- ⚠️ partly works
- ❌ expected broken on this backend (left as is)

---

## 2. Pages and test prompts

### Quickstart — docs.copilotkit.ai/react-native

#### 1.1 Quickstart chat (headless) ✅
- **Files:** [src/quickstart/QuickstartApp.tsx](src/quickstart/QuickstartApp.tsx), [src/quickstart/ChatScreen.tsx](src/quickstart/ChatScreen.tsx)
- **Prompts:**
  - `Hi, who are you?`
  - `Give me three tips for writing clean React Native code.`
- **Expect:** your message, then the reply as plain text in the list. Markdown shows as raw characters, which is a documented limitation.

#### 1.2 Provider options ✅
- **Files:** [src/quickstart/ProviderOptionsApp.tsx](src/quickstart/ProviderOptionsApp.tsx). This combines the `headers` / `properties` snippet with the "Rotating auth tokens" `useState` snippet.
- **DUMMY:** `initialToken` and `userId`.
- **Harness addition:** a **Rotate token** button.
- **Prompt:** `Hello`. Tap **Rotate token**, then send `Hello again`.
- **Expect:** both messages get replies. The `Authorization` header and `properties.userId` are sent, but the agent ignores them.

#### 1.3 Frontend tool: composeStage ❌
- **Files:** [src/quickstart/useComposeStage.ts](src/quickstart/useComposeStage.ts) and [src/quickstart/ComposeStageApp.tsx](src/quickstart/ComposeStageApp.tsx), with the quickstart `ChatScreen`.
- **Prompt:** `Compose the stage in nearby mode with two panels: Coffee and Parks.`
- **Expect on a backend that supports it:** the handler runs and the agent gets `"rendered"`.
- **Here:** `composeStage` isn't declared in `main.py`, so the model can't call it and only replies with text.

#### 1.4 useFrontendTool render + useRenderTool ❌
- **Files:** [src/quickstart/ToolHooksApp.tsx](src/quickstart/ToolHooksApp.tsx). These are the two inline snippets from the "Choose the hook by who owns the tool" callout, drawn by the rendered `CopilotChat`.
- **CUSTOM:** [src/quickstart/StagePreview.tsx](src/quickstart/StagePreview.tsx). The docs use `<StagePreview>` but never define it.
- **Prompts:**
  - `Compose the stage in hotels mode.`
  - `Look up places in nearby mode.`
- **Expect on a backend that supports it:** a StagePreview card (a spinner, then ✓ Stage: hotels).
- **Here:** neither `composeStage` nor `lookupPlaces` exists on the agent, so no card appears.

#### 1.5 Generative UI: chat + named area ❌
- **Files:**
  - [src/genui/bankUI.tsx](src/genui/bankUI.tsx), [src/genui/agentTurns.ts](src/genui/agentTurns.ts) and [src/genui/ChatScreen.tsx](src/genui/ChatScreen.tsx)
  - [src/genui/GenUIChatApp.tsx](src/genui/GenUIChatApp.tsx), which is the "Errors on the device" App with `errorBoundary`
  - [src/genui/AccountsContext.tsx](src/genui/AccountsContext.tsx) (the `useAgentContext` accounts snippet)
  - [src/genui/InsightsSurface.tsx](src/genui/InsightsSurface.tsx) (the `GenerativeUISurface` snippet)
- **CUSTOM:** `InsightsPlaceholder`, the dashed box shown as the named surface's fallback.
- **Prompts:**
  - `Show my balances`
  - `add a tip about my savings`
  - `Put a spending insight in the insights area.`
- **Expect on a backend that supports it:**
  - A `Section` with Chequing $3,482.10 and Savings $6,150.00 `BalanceCard`s.
  - An `InsightCard` added to the same surface.
  - An `InsightCard` in the "insights" area at the top.
- **Here:** the runtime offers `render_ui`, but the Agent Spec runner ignores it and ignores the context, so you get text only. The insights area keeps showing its dashed fallback.

#### 1.6 Generative UI: home screen (no chat) ❌
- **Files:** [src/genui/HomeScreen.tsx](src/genui/HomeScreen.tsx) and [src/genui/GenUIHomeApp.tsx](src/genui/GenUIHomeApp.tsx) (the "Add the provider" App with `HomeScreen` in place of `ChatScreen`, plus `AccountsContext`).
- **Runtime:** a `home` route was added to `server.ts`. It points at the same Agent Spec agent.
- **Prompt:** none. The screen sends `Compose my home screen.` by itself when it mounts.
- **Expect on a backend that supports it:** balance cards and one insight.
- **Here:** a spinner, then *"Couldn't load your home screen (The agent rendered nothing for this screen.). Tap to try again."*. This is the docs' own error path.

### Prebuilt components — /react-native/prebuilt-components

#### 2.1 Drop-in CopilotChat ✅
- **Files:** [src/prebuilt/DropInApp.tsx](src/prebuilt/DropInApp.tsx)
- **Test:** tap the starter chip **What can you do?**, then type `Explain React hooks with a code example.`
- **Expect:**
  - The header "Assistant" and the empty state "How can I help?" with two chips.
  - Replies rendered as markdown.
  - If you ask `What's the weather in Paris?`, a "Called: get_weather" line, because this page has no renderer.

#### 2.2 CopilotChat style props ✅
- **Files:** [src/prebuilt/StyledChatApp.tsx](src/prebuilt/StyledChatApp.tsx)
- **Prompt:** `Hello`
- **Expect:** no header, a `#fafafa` background, a wider message padding (24) and no top border on the composer.

#### 2.3 CopilotModal bottom sheet ✅
- **Files:** [src/prebuilt/BottomSheetApp.tsx](src/prebuilt/BottomSheetApp.tsx)
- **Test:** tap **Ask the assistant**, drag the sheet between 50% and 90%, send `Hi`, then swipe down or tap the backdrop to close it.

#### 2.4 CopilotPopup + own chat ✅
- **Files:** [src/prebuilt/AssistantPopup.tsx](src/prebuilt/AssistantPopup.tsx) and [src/prebuilt/PopupApp.tsx](src/prebuilt/PopupApp.tsx). Per the docs, the popup is the last child of a `flex: 1` view.
- **Test:** tap the floating button at the bottom right, send `Hi`, then close it with the header button.
- **Expect:** a card 70% tall with plain-text messages. Tool calls aren't drawn, which is documented.

#### 2.5 CopilotSidebar + own chat ✅
- **Files:** [src/prebuilt/AssistantSidebar.tsx](src/prebuilt/AssistantSidebar.tsx) and [src/prebuilt/SidebarApp.tsx](src/prebuilt/SidebarApp.tsx).
- **Not a docs snippet:** the docs only say the sidebar "works the same way", so this is the popup snippet with `CopilotSidebar` and `width="85%"` swapped in.
- **Test:** tap the floating button, send `Hi`, then close the drawer.
- **Expect:** a drawer at 85% width that slides in from the right.

### Custom look and feel

#### 3.1 Markdown ✅ (/react-native/custom-look-and-feel/markdown)
- **Files:** [src/markdown/AssistantBubble.tsx](src/markdown/AssistantBubble.tsx)
- **CUSTOM:** [src/markdown/MarkdownChat.tsx](src/markdown/MarkdownChat.tsx). The docs give no message list, so this is a minimal live list with a toggle between `AssistantBubble` and `AssistantMessage`.
- **Prompt:** `Reply in markdown: an H2 heading, a bulleted list, **bold**, _italic_, a link to https://copilotkit.ai and a fenced code block.`
- **Expect:**
  - **AssistantBubble:** rendered markdown with 15/22 paragraph text and `#5057cc` links.
  - **AssistantMessage:** the library's bubble, with a typing indicator on the newest reply while it streams.

#### 3.2 Headless UI ✅ (/react-native/custom-look-and-feel/headless-ui)
- **Files:** [src/headless/ChatScreen.tsx](src/headless/ChatScreen.tsx) (the complete example) and [src/headless/HeadlessApp.tsx](src/headless/HeadlessApp.tsx). `HeadlessApp` adds the `useConfigureSuggestions` snippet and registers `useWeatherCard` from page 6.2, because the docs say to "register a renderer for one of your agent's tools".
- **Prompts:**
  - Tap **Plan my day** or **What's due?**. They show while the list is empty.
  - `What's the weather in Tokyo?`
  - `Write a 500-word story`, then tap **Stop** while it streams.
- **Expect:**
  - The suggestions send their message when tapped.
  - The weather renderer draws in your own list: first "Checking the weather in Tokyo", then a blue card with "The weather in Tokyo is sunny." (the result isn't JSON, so the raw string shows).
  - **Stop** ends the run.

### Multimodal attachments — /react-native/multimodal-attachments

#### 4.1 Attachments ⚠️ (works if the model accepts images)
- **Files:**
  - [src/attachments/ChatScreen.tsx](src/attachments/ChatScreen.tsx): the quick start. `Composer` is exported so the variants can reuse it.
  - [src/attachments/AttachmentVariants.tsx](src/attachments/AttachmentVariants.tsx): every `attachments` snippet on the page.
  - [src/attachments/AttachmentsApp.tsx](src/attachments/AttachmentsApp.tsx): the variant chips.
- **CUSTOM:**
  - [src/attachments/MessageList.tsx](src/attachments/MessageList.tsx) fills `{/* Your message list goes here. */}`.
  - The view around `useAttachments` in the **useAttachments** variant.
- **DUMMY:** `currentUserId`.
- **Getting an image onto the emulator:** `adb push ~/Downloads/some.png /sdcard/Download/`, then open the Files app once so it gets indexed.

| Chip | What to do | Expect |
| --- | --- | --- |
| Quick start | **Attach** a photo, type `What is in this image?`, **Send** | The thumbnail clears and the agent describes the photo. The default reader works because of the Metro `expo-file-system` → `/legacy` redirect. |
| Legacy reader | Same as above | Same result, using the docs' own `expo-file-system/legacy` `onUpload`. |
| Configuration | Attach a photo, then a PDF, then a large video | Images and PDFs only, 10 MB at most. Other files are rejected without a message. |
| Custom upload | Attach any file | Fails: it posts to `https://your-api.example.com/upload`, the docs' placeholder. |
| Upload errors | Attach a PDF, then an image over 5 MB | An Alert "Can't attach file" with the reason (invalid type, then too large). |
| useAttachments | **Attach**, then tap **consumeAttachments()** | Lists filename, type and status. An alert shows how many files were taken off the queue. |

### Frontend tools — /react-native/frontend-tools

#### 5.1 filter_tasks + add_task ❌
- **Files:** [src/frontend-tools/TaskScreen.tsx](src/frontend-tools/TaskScreen.tsx) and [src/frontend-tools/FrontendToolsApp.tsx](src/frontend-tools/FrontendToolsApp.tsx) (the docs App, with `<AddTaskTool />` added).
- **CUSTOM / DUMMY:** [src/frontend-tools/AddTaskTool.tsx](src/frontend-tools/AddTaskTool.tsx) wraps the `add_task` snippet. `saveTask` and `listId` are dummies, and a **Switch list** button exists to test the `[listId]` dependency.
- **Prompts:**
  - `Show only open tasks.`
  - `Add a task called Buy milk.` Then tap **Switch list** and send `Add a task called Call mom.`
- **Expect on a backend that supports it:** "Current filter: open", and the tasks saved to list-A and then list-B.
- **Here:** neither tool is declared in `main.py`, so nothing changes.

### Generative UI

#### 6.1 Components as tools ❌ (/react-native/generative-ui/tool-based)
- **Files:** [src/tool-based/BarChart.tsx](src/tool-based/BarChart.tsx), [src/tool-based/ChatScreen.tsx](src/tool-based/ChatScreen.tsx) and [src/tool-based/ToolBasedApp.tsx](src/tool-based/ToolBasedApp.tsx)
- **Prompt:** `Show me a bar chart of quarterly sales: Q1 120, Q2 180, Q3 90, Q4 210.`
- **Expect on a backend that supports it:** a bar chart in the chat.
- **Here:** `render_bar_chart` isn't declared in `main.py`, so you get text only.

#### 6.2 Tool call rendering ✅ (/react-native/generative-ui/tool-rendering)
- **Files:** [src/tool-rendering/ToolCallCard.tsx](src/tool-rendering/ToolCallCard.tsx) (the `"*"` catch-all), [src/tool-rendering/WeatherCard.tsx](src/tool-rendering/WeatherCard.tsx) and [src/tool-rendering/ToolRenderingApp.tsx](src/tool-rendering/ToolRenderingApp.tsx)
- **Prompts:**
  - `What's the weather in San Francisco?`
  - `Book a meeting with Alex about the launch.`
- **Expect:**
  - **Weather:** "Checking the weather in San Francisco", then a blue card showing the raw result string, because the backend doesn't return JSON.
  - **Meeting:** the catch-all card for `schedule_meeting`, with a spinner that stays. No HITL handler is registered on this page, so the run waits.

#### 6.3 Components: surfaces ❌ (/<framework>/generative-ui/components/surfaces)
- **Files:** [src/genui-components/surfaces/FeaturedProducts.tsx](src/genui-components/surfaces/FeaturedProducts.tsx), [src/genui-components/surfaces/HomeSurfaces.tsx](src/genui-components/surfaces/HomeSurfaces.tsx) and [src/genui-components/surfaces/SurfacesApp.tsx](src/genui-components/surfaces/SurfacesApp.tsx). `SurfacesApp` holds the provider with `errorBoundary`, the "Scroll to the surface" ScrollView (with the `sidebar-notes` target), one `recommendations-<id>` target per product, and a chat below. The catalog is page 6.4's `shopUI`.
- **CUSTOM / DUMMY:** [src/genui-components/surfaces/ProductRow.tsx](src/genui-components/surfaces/ProductRow.tsx) (the fallback) and [src/genui-components/surfaces/products.ts](src/genui-components/surfaces/products.ts) (`Product` and two products).
- **Prompts:**
  - `Show me cheap running shoes in the featured row.` Then `Show the featured products again.`
  - `Add some notes in the sidebar notes area.`
- **Expect on a backend that supports it:** a ProductGrid replaces "Featured products (your own row)", and the second prompt brings that row back. A notes surface appears and the list scrolls to it. `HomeSurfaces` stays empty: as the docs say, it only renders the surfaces of the `home` agent, and nothing on this page runs that agent.
- **Known:** the docs' `useRef<ScrollView>(null)` fails `tsc` on React Native 0.88 (3 errors). It is kept as written, and it runs.
- **Here:** `render_ui` is a frontend tool that `main.py` doesn't declare, so you get text only.

#### 6.4 Components: catalogs ❌ (/<framework>/generative-ui/components/catalogs)
- **Files:** [src/genui-components/catalogs/shopUI.tsx](src/genui-components/catalogs/shopUI.tsx), [src/genui-components/catalogs/CatalogsApp.tsx](src/genui-components/catalogs/CatalogsApp.tsx) (the docs' App.tsx) and [src/genui-components/catalogs/appUI.tsx](src/genui-components/catalogs/appUI.tsx) ("Combine catalogs" and "Export the catalog"). `ShopScreen` is the app's `src/genui/ChatScreen.tsx`.
- **CUSTOM:** `cartUI` and `Hero` in `appUI.tsx`. The docs use them without defining them.
- **Prompt:** `Show me three running shoes as product cards.`
- **Expect on a backend that supports it:** a ProductGrid of ProductCards in the chat. When the page loads, the Metro console logs the A2UI catalog of `acme/app@1`.
- **Here:** `render_ui` isn't declared in `main.py`, so you get text only. The catalog log still prints.

#### 6.5 Components: state and actions ❌ (/<framework>/generative-ui/components/state-and-actions)
- **Files:** [src/genui-components/state-and-actions/shopUI.tsx](src/genui-components/state-and-actions/shopUI.tsx) (the state, function and events catalog with `ProductCard` and `CheckoutForm`), [src/genui-components/state-and-actions/cart.tsx](src/genui-components/state-and-actions/cart.tsx) (`CartState`, `CartActions`) and [src/genui-components/state-and-actions/StateAndActionsApp.tsx](src/genui-components/state-and-actions/StateAndActionsApp.tsx).
- **CUSTOM / DUMMY:** `PlanPicker` (for the docs' `onChoose` event), the `Cart` type, and the cart held in `useState` with a "Cart:" line.
- **Prompts:**
  - `Show product card p1 called Trail Runner.` Then tap **Add to cart**.
  - `Show a checkout form with my email, a@b.com.` Then edit the field.
  - `Let me pick a plan: Free, Team.` Then tap **Team**.
- **Expect on a backend that supports it:** "Cart: p1 × 1" with no message to the agent. The field keeps what you type. Tapping **Team** sends a user message and the agent answers.
- **Here:** `render_ui` isn't declared in `main.py`, so you get text only.

#### 6.6 Components: transports ❌ (/<framework>/generative-ui/components/transports)
- **Files:** [src/genui-components/transports/TransportsApp.tsx](src/genui-components/transports/TransportsApp.tsx), with a switch between **Tool transport** (`<GenerativeUIProvider ui={shopUI}>`) and **Only some agents** (`agentIds={["shop"]}`). The catalog is page 6.4's `shopUI`. There is no markdown-transport variant: the docs say it isn't available on React Native, and the markdown-mode page has no React Native code.
- **Prompt:** `Show me three running shoes as product cards.`, once in each variant.
- **Expect on a backend that supports it:** **Tool transport** shows product cards. **Only some agents** gives text only, because the page's `default` agent isn't `shop`, so it gets no catalog and no `render_ui` tool.
- **Here:** text only in both variants.

### Shared state

#### 7.1 Shared state ❌ (/react-native/shared-state)
- **Files:** [src/shared-state/NotesCard.tsx](src/shared-state/NotesCard.tsx), with the "Prefer short answers" button placed below the list as the docs say, and [src/shared-state/SharedStateApp.tsx](src/shared-state/SharedStateApp.tsx).
- **CUSTOM:** [src/shared-state/LanguageSwitcher.tsx](src/shared-state/LanguageSwitcher.tsx) wraps the setState + addMessage + runAgent snippet in **French** / **Spanish** buttons, and prints `agent.state`.
- **Test:**
  - Tap **Prefer short answers**. `agent.state` shows `preferences.tone: "concise"` locally.
  - Tap **Language: French**. A user message "The language has been updated to French." is sent.
  - Then `Add a note: buy groceries.`
- **Expect on a backend that supports it:** a bullet appears under NotesCard, and replies follow the tone and language.
- **Here:** the local state updates, but the agent never reads or writes it.

#### 7.2 Render agent state in your app ⚠️ (/react-native/shared-state/rendering-in-app)
- **Files:** [src/rendering-in-app/TaskBoard.tsx](src/rendering-in-app/TaskBoard.tsx) and [src/rendering-in-app/RenderingInAppApp.tsx](src/rendering-in-app/RenderingInAppApp.tsx) (the docs App with the bottom sheet).
- **Test:**
  - The board "Project launch" shows two items. Tap an item to toggle its strikethrough.
  - Then **Ask the assistant**: `Add a task called "Write the launch post"` and `Which tasks are done?`
- **Expect:** the board and toggling work, since they're local `setState`. The agent can't add items or see which are done.

#### 7.3 Agent read-only context ❌ (/react-native/shared-state/agent-readonly)
- **Files:** [src/agent-readonly/ProfileScreen.tsx](src/agent-readonly/ProfileScreen.tsx) and [src/agent-readonly/AgentReadonlyApp.tsx](src/agent-readonly/AgentReadonlyApp.tsx)
- **DUMMY:** the names Alex Rivera and Sam Okafor, the timezone and the activity list.
- **Harness addition:** a **Change name** button.
- **Prompts:**
  - `What is my name?`
  - Tap **Change name**, then `What is my name now?`
  - `What did I do last in the app?`
- **Expect on a backend that supports it:** the answers use the current name and activity.
- **Here:** the context entries are ignored, so the agent doesn't know.

### Human in the loop

#### 8.1 useHumanInTheLoop ✅ (/react-native/human-in-the-loop)
- **Files:** [src/hitl/MeetingApproval.tsx](src/hitl/MeetingApproval.tsx) and [src/hitl/HitlApp.tsx](src/hitl/HitlApp.tsx). `schedule_meeting` is declared as a `ClientTool` in `main.py`.
- **Prompt:** `Book a meeting with Alex about the launch.`
- **Expect:**
  - A card "Pick a time for launch" with **Tue 9 AM**, **Wed 2 PM** and **None of these work**.
  - Tap a slot and the card shows "Done: {…}". The agent then confirms the time.

#### 8.2 useInterrupt ❌ (/react-native/human-in-the-loop/useInterrupt)
- **Files:** [src/interrupt/ApprovalPanel.tsx](src/interrupt/ApprovalPanel.tsx), with the Approve / Cancel example and the multi-interrupt render, and [src/interrupt/InterruptApp.tsx](src/interrupt/InterruptApp.tsx) (the docs' "Provider setup").
- **CUSTOM:** [src/interrupt/MeetingChat.tsx](src/interrupt/MeetingChat.tsx), which the docs use but never define. It's the rendered `CopilotChat` with the headless panel above it, plus a toggle between the single and multi panels.
- **Prompt:** `Approve sending the report.`
- **Expect on a backend that supports it:** an Approve / Cancel panel above the chat.
- **Here:** the agent never emits an interrupt, so nothing appears.
- The **Headless Interrupts** page has no code snippet, so it has no harness page. Its pattern (`renderInChat: false`) is what this page uses.

#### 8.3 Governed action approval ❌ (/react-native/human-in-the-loop/governed-actions)
- **Files:** [src/governed/GovernedActionCard.tsx](src/governed/GovernedActionCard.tsx), [src/governed/GovernedActionApproval.tsx](src/governed/GovernedActionApproval.tsx) (the interrupt pattern, `agentId="default"`), [src/governed/GovernedActionTool.tsx](src/governed/GovernedActionTool.tsx) (the HITL pattern) and [src/governed/GovernedApp.tsx](src/governed/GovernedApp.tsx)
- **Prompt:** `Send an email to sam@example.com with subject "Launch" and body "We ship Friday". Ask me for approval first.`
- **Expect on a backend that supports it:** an approval card with the tool, the reference and the JSON arguments. Tap **Reject** and the agent says the email wasn't sent.
- **Here:** `approve_governed_action` isn't declared in `main.py`, and the agent emits no interrupts, so no card appears.

#### 8.4 Strands useInterrupt (gen-ui-interrupt) — Strands backend only
- **Files:** [src/strands-interrupt/MeetingChat.tsx](src/strands-interrupt/MeetingChat.tsx) and [src/strands-interrupt/StrandsInterruptApp.tsx](src/strands-interrupt/StrandsInterruptApp.tsx). These are the docs' "useInterrupt in the rendered chat" and "Provider setup" snippets from /react-native/strands/human-in-the-loop/useInterrupt.
- **Backend:** `backends/strands`. Its runtime serves the separate interrupt agent as `gen-ui-interrupt`. No other backend registers that agent, so on them this page can't find it.
- **Prompt:** `Book a call about the roadmap.`
- **Expect:**
  - A "Pick a time for roadmap" card after the last message, with **Tomorrow at 09:00** and **Cancel**.
  - Tap **Tomorrow at 09:00** and the agent confirms "Meeting scheduled for Tomorrow".
  - Tap **Cancel** and the agent says the meeting wasn't scheduled.
- **Also on Strands: 9.5.** The Strands runtime routes `interrupt-headless` to the same interrupt agent (the docs' /react-native/strands/human-in-the-loop/headless panel is the same code as 9.5). Tap **Book call**; the panel says "Pick a slot for a call:" because Strands leaves `message` empty. **Tue 3 PM** gets "Meeting scheduled for Tue 3 PM", and **Cancel** gets "not scheduled".

### Mastra backend only (section 9)

> ⚠️ **These pages need `backends/mastra`** (`npm run runtime`). Their `agentId` / `agentName` is a Mastra agent key, which no other backend registers. Each page copies the docs' frontend with the agent id changed from `"default"` (or `"researcher"`) to that key. The docs require the frontend `agentId` to equal the Mastra key.

#### 9.1 State rendering (ResearchProgress) ⚠️
- **Docs:** /react-native/mastra/generative-ui/state-rendering
- **Files:** [src/mastra/ResearchProgress.tsx](src/mastra/ResearchProgress.tsx) and [src/mastra/StateRenderingApp.tsx](src/mastra/StateRenderingApp.tsx)
- **Agent:** `sharedStateReadWriteAgent`, replacing the docs' `researcher`, which has no backend.
- **Prompt:** `Write a short report about electric cars.`
- **Expect:**
  - The status line flips to "Working..." while the agent runs, then back to "Idle".
  - "0 of ? complete" and no draft. This agent's state has no `status`, `draft`, `completed` or `total`.

#### 9.2 Shared state (NotesCard + language) ✅
- **Docs:** /react-native/mastra/shared-state
- **Files:** [src/mastra/NotesCard.tsx](src/mastra/NotesCard.tsx), [src/mastra/LanguageSwitcher.tsx](src/mastra/LanguageSwitcher.tsx) and [src/mastra/SharedStateApp.tsx](src/mastra/SharedStateApp.tsx)
- **Agent:** `sharedStateReadWriteAgent`
- **Prompts:**
  - `Remember that I love hiking and my name is Sam.` A note bullet appears under the card, and `agent.state` shows `notes`.
  - Tap **Language: French**. The agent replies in French.
  - Tap **Prefer short answers**. This may be rejected, because `concise` isn't in the schema's tone enum.

#### 9.3 State streaming (DocumentView) ✅
- **Docs:** /react-native/mastra/shared-state/streaming
- **Files:** [src/mastra/DocumentView.tsx](src/mastra/DocumentView.tsx) and [src/mastra/StreamingApp.tsx](src/mastra/StreamingApp.tsx)
- **Agent:** `sharedStateStreamingAgent`
- **Prompt:** `Write a short poem about the sea.`
- **Expect:**
  - A spinner, then the poem grows token by token above the chat.
  - The chat reply is one short sentence, such as "Done — I've drafted your poem…".

#### 9.4 Read-only context (colleagues agent) ❌
- **Docs:** /react-native/mastra/shared-state/agent-readonly
- **Files:** [src/mastra/AgentReadonlyApp.tsx](src/mastra/AgentReadonlyApp.tsx), which reuses `ProfileScreen` from 7.3.
- **Agent:** `colleaguesContactAgent`
- **Prompt:** `Who are my colleagues?`
- **Expect:** the agent knows no colleagues. It only reads a context entry described as "The current user's colleagues", and `ProfileScreen` doesn't send one. The docs' backend and frontend don't match.

#### 9.5 Headless interrupt panel ✅
- **Docs:** /react-native/mastra/human-in-the-loop/headless
- **Files:** [src/mastra/HeadlessInterruptPanel.tsx](src/mastra/HeadlessInterruptPanel.tsx) and [src/mastra/HeadlessInterruptApp.tsx](src/mastra/HeadlessInterruptApp.tsx)
- **Agent:** `interrupt-headless`, which routes to `interruptAgent`.
- **Test:** tap **Book call**, so the panel sends "Book a call with sales." There is no chat on this page.
- **Expect:**
  - The button is replaced by **Tue 3 PM**, **Wed 10 AM** and **Cancel** while the agent waits.
  - Tap a slot and the run resumes. **Book call** comes back.
  - The label may read "a call" instead of the topic: Mastra puts the payload in `metadata.mastra.suspendPayload`, not in `message`.

#### 9.6 useInterrupt handler (request access) ⚠️
- **Docs:** /react-native/mastra/human-in-the-loop/useInterrupt, "Preprocess with `handler`"
- **Files:** [src/mastra/AccessRequest.tsx](src/mastra/AccessRequest.tsx) and [src/mastra/AccessRequestApp.tsx](src/mastra/AccessRequestApp.tsx)
- **Agent:** `accessAgent`, replacing the docs' `gen-ui-interrupt`. Its `request_access` `suspend()` tool is a harness backend.
- **CUSTOM / DUMMY:** `RequestAccessCard`, and `lookupUserDepartment()`, which always returns `"engineering"`.
- **Prompts:**
  - `I need access to the engineering design docs.` The docs intend this to be approved automatically by department.
  - `Open the finance payroll report.` This should show the card: tap **Request authorization** or **Cancel**, and the agent reports the result.
- **Known issue:** the handler reads `value.accessDepartment` at the top level. Mastra wraps the payload (`suspendPayload` in the custom event, `metadata.mastra.suspendPayload` in the standard flow), so the automatic approval probably never matches and the card shows for both prompts.

#### 9.7 Approve/Cancel + multi panels (interruptAgent) ✅
- **Docs:** /react-native/mastra/human-in-the-loop/useInterrupt, the "Approve / Cancel example" and "More than one open interrupt" snippets (the same ones as page 8.2).
- **Files:** [src/mastra/ApprovalPanels.tsx](src/mastra/ApprovalPanels.tsx)
- **Routing:** `agentId: "interruptAgent"` is added to both hooks, and the chat uses `interruptAgent`.
- **Prompt:** `Book a meeting with Alex about the launch.`
- **Expect:**
  - A panel above the chat. "Approve this action?" may show, because `message` is empty for Mastra.
  - **Approve** resumes the run, and the tool reports it scheduled at "the chosen time".
  - **Cancel** resumes it as cancelled.
  - Tap the header to switch to the multi-interrupt panel.

**Mastra also works on these earlier pages:**
- **6.2:** `get_weather` on `myAgent`.
- **8.1:** the frontend `schedule_meeting` tool.
- **8.4:** the `suspend()` interrupt through `gen-ui-interrupt`. The picker title may say "a call", for the same payload reason as 9.5.

### Claude Agent SDK (Python) backend: reuse existing pages

With `backends/claude-sdk-python` running, these pages already have the same frontend code as the Claude SDK docs. No new pages were needed.

| Docs page | Use page | Prompt |
| --- | --- | --- |
| generative-ui/tool-rendering | **6.2** (and **3.2**) | `What's the weather in San Francisco?` shows a card with **68°** |
| shared-state | **7.1** | `Remember that I like hiking.` adds a note. **Prefer short answers** and the language buttons write state that Claude reads |
| shared-state/streaming | **9.3**: same `DocumentView`. The Claude runtime routes `sharedStateStreamingAgent` to its agent | `Write a short poem about the sea.` The text grows above the chat |
| human-in-the-loop/governed-actions | **8.3**: tool-call (`approve_governed_action`) half only | `Send an email to sam@example.com saying we ship Friday. Ask me for approval first.` Tap **Reject**, and Claude says it didn't send |

### Pydantic AI backend: reuse existing pages

With `backends/pydantic-ai` running, these pages have the same frontend code as the Pydantic AI docs:

| Docs page | Use page | Prompt |
| --- | --- | --- |
| generative-ui/tool-rendering | **6.2** (and **3.2**) | `What's the weather in San Francisco?` shows a card with **72°** |
| shared-state | **9.2**. The runtime routes `sharedStateReadWriteAgent` to the Pydantic AI shared-state agent. Page 7.1's `default` agent has no state | `Remember that I like hiking.` adds a note. Tap **Language: French** and the reply is in French |
| shared-state/agent-readonly | **9.4**. The runtime routes `colleaguesContactAgent` to the `/readonly` agent | `Who are my colleagues?` gets no colleagues: the docs' `ProfileScreen` sends no "The current user's colleagues" entry |
| human-in-the-loop/governed-actions | **8.3**, tool-call half | `Send an email to sam@example.com saying we ship Friday. Ask me for approval first.` |
| human-in-the-loop/useInterrupt | **11.1**: the docs' `MeetingChat`, the same code as the MS Agent Harness page | `Book a call about the roadmap.` Pick **Tomorrow at 09:00** or **Cancel** |

### AG2 backend only (section 10)

#### 10.1 Tool-call approval interrupt (save_favorite_city) ✅
- **Docs:** /react-native/ag2/human-in-the-loop, "Approve a tool call with interrupts"
- **Files:** [src/ag2/FavoritesApproval.tsx](src/ag2/FavoritesApproval.tsx). This is an **RN port** of the docs' web `page.tsx`: `<div>`/`<p>`/`<button>` become `View`/`Text`/`Button`, and the docs' `resolve(true)` / `resolve(false)` are kept.
- **Harness addition:** a "Favorites in shared state" line.
- **Backend:** `backends/ag2`. `save_favorite_city` is wrapped in `ApprovalRequired`.
- **Prompt:** `Save Lisbon to my favorites.`
- **Expect:**
  - A card showing "Save this city to your favorites? {"city": "Lisbon"}".
  - **Approve:** the Favorites line shows **Lisbon**, and the agent confirms.
  - **Reject:** nothing is saved, and the model is told the call was refused.

**AG2 on earlier pages:**
- **6.2:** weather card showing **72°**.
- **7.1:** *"Switch to Spanish."* sets `language`.
- **7.3:** context reaches the model automatically, so *"What is my name?"* works.
- **8.1:** `schedule_meeting`.
- **8.3:** approval card.
- **Don't use 8.2 on AG2:** its object answer causes a `RUN_ERROR`.

### OpenAI Agents SDK (Python) backend: reuse existing pages

With `backends/openai-agents-python` running, one agent serves every route these pages use.

| Docs page | Use page | Prompt |
| --- | --- | --- |
| generative-ui/tool-rendering | **6.2** (and **3.2**) | `What's the weather in San Francisco?` shows a card with **68°** |
| generative-ui/state-rendering | **9.1** | `Write a short report about electric cars.` Status shows Working… then Idle. The backend has no status, draft or count fields |
| shared-state | **7.1** or **9.2** | `Remember that I like hiking.` adds a note. **Language: French** makes the reply French |
| shared-state/streaming | **9.3** | `Write a short poem about the sea.` The text grows live |

### Agno backend: reuse existing pages

With `backends/agno` running, these pages have the same frontend code as the Agno docs:

| Docs page | Use page | Prompt |
| --- | --- | --- |
| generative-ui/tool-based | **6.1** | `Show me a bar chart of quarterly sales: Q1 120, Q2 180, Q3 90, Q4 210.` The agent's `render_bar_chart` is an external tool: the run pauses, the chart renders, and the run resumes |
| generative-ui/tool-rendering | **6.2** (and **3.2**) | `What's the weather in San Francisco?` shows a card with **72°** |

### Deep Agents (Python) backend: reuse existing pages

With `backends/deepagents` running, all three sections are on the `default` agent. No pages were added, because the docs' state frontends are web-only.

| Docs page | Use page | Prompt |
| --- | --- | --- |
| generative-ui/tool-rendering | **6.2** (and **3.2**) | `What's the weather in San Francisco?` The card shows "The weather for San Francisco is 70 degrees." |
| shared-state | **7.1** | Tap **Language: Spanish**. The agent answers in Spanish, and the `agent.state` line shows `language` |
| shared-state/streaming | **7.1** (raw `agent.state` line) | `Research AI agent frameworks.` `searches` appears in the state line. No page renders it as a list |
| shared-state/streaming (document) | **9.3**: same page as Mastra. The Deep Agents runtime routes `sharedStateStreamingAgent` to its agent, which streams a harness `write_document` tool's `document` argument | `Write a short poem about the sea.` The text grows live above the chat |
| human-in-the-loop/useInterrupt | **11.1**: the docs' `MeetingChat`, the same code as the MS Agent Harness page | `Book a call about the roadmap.` A card "Pick a time for roadmap". **Tomorrow at 09:00** sends `{"chosen_time":"09:00"}`, **Cancel** sends `{"cancelled":true}` |

### Claude Agent SDK (TypeScript) backend: reuse existing pages

With `backends/claude-sdk-typescript` running, one agent serves every route these pages use.

| Docs page | Use page | Prompt |
| --- | --- | --- |
| generative-ui/tool-rendering | **6.2** (and **3.2**) | `What's the weather in San Francisco?` shows a card with **68°** |
| generative-ui/state-rendering | **9.1** | `Write a short report about electric cars.` Status shows Working… then Idle |
| shared-state | **7.1** or **9.2** | `Remember that I like hiking.` adds a note |
| shared-state/streaming | **9.3** | `Write a short poem about the sea.` The text grows live |
| human-in-the-loop/useInterrupt | **11.1**: the docs' `MeetingChat`, the same code as the MS Agent Harness page | `Book a call about the roadmap.` Pick **Tomorrow at 09:00** or **Cancel** |

### MS Agent Harness (.NET) backend: section 11 and reuse of existing pages

With `backends/ms-agent-harness-dotnet` running, one agent serves the `default` route.

#### 11.1 schedule_meeting picker (useInterrupt page) 🆕
- **Docs:** /react-native/ms-agent-harness-dotnet/human-in-the-loop/useInterrupt
- **Files:** [src/ms-agent-harness/MeetingChat.tsx](src/ms-agent-harness/MeetingChat.tsx) (verbatim) and [src/ms-agent-harness/MeetingChatApp.tsx](src/ms-agent-harness/MeetingChatApp.tsx) (the docs' "Provider setup" `App.tsx`; only `runtimeUrl` comes from `src/runtimeUrl.ts`).
- **Why a new page:** page 8.1's `schedule_meeting` is different code (two slots, an `attendee` argument).
- **Not added:** the page's Approve/Cancel and multi-interrupt snippets. The .NET agent sends no standard interrupts, and the same snippets are already on 9.7.
- **Prompt:** `Book a call about the roadmap.`
- **Expect:** a card "Pick a time for roadmap". Tap **Tomorrow at 09:00**, and the agent continues with `{"chosen_time":"09:00"}`. **Cancel** sends `{"cancelled":true}`.

| Docs page | Use page | Prompt |
| --- | --- | --- |
| generative-ui/tool-rendering | **6.2** (and **3.2**) | `What's the weather in San Francisco?` shows a card with **68°** |
| shared-state | **7.1** | The state is kept and echoed back after each run. The agent can't write `notes` (read path only), so `Remember…` adds nothing |
| shared-state/agent-readonly | **7.3** | `What is my name?` |
| agent-app-context | **7.3** (backend only; its `YourComponent` frontend wasn't added) | `What is my timezone?` |
| human-in-the-loop/useInterrupt | **11.1** (also 8.1) | `Book a call about the roadmap.` |

### LlamaIndex backend: reuse existing pages

With `backends/llamaindex` running, one router serves the `default` route.

| Docs page | Use page | Prompt |
| --- | --- | --- |
| generative-ui/tool-rendering | **6.2** (and **3.2**) | `What's the weather in San Francisco?` The card shows the sentence "…sunny and 70 degrees." (the docs' tool returns text, not JSON) |
| shared-state | **7.1** | `Remember that I like hiking.` adds a note |

---

## 3. Not integrated (and why)

| Docs content | Reason |
| --- | --- |
| Quickstart `server.ts` with `BuiltInAgent`, the `home` `BuiltInAgent`, and the TanStack `weatherTool` | These are backend code. You asked to keep the Agent Spec agent, so `home` was added as a second `HttpAgent` route to it instead. |
| The LangGraph `send_email` agent on the governed-actions page | Backend code. |
| The `jose` Metro resolver for release bundles | You said to skip it. |
| Granular polyfill imports | The barrel import in `index.js` already covers them. |
| The Expo `app.json` cleartext and ATS config | Only needed for physical devices over LAN, and this is a bare app. |
| The `useRenderToolCall` fragment on the tool-based page | The full version is used on page 3.2. |
| Voice, Inspector and the Run-lifecycle guidance | Prose only, no snippet. |

### "Proving it works" commands (from the quickstart)

```bash
npx copilotkit verify --round-trip --runtime-url http://localhost:8200/api/copilotkit --agent default
adb exec-out screencap -p > proof.png
adb logcat -d -s ReactNativeJS:E
```
