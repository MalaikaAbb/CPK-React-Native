// TEST HARNESS (not from the docs): which docs section each menu page belongs to.
// The app puts the section into the runtime URL (src/runtimeUrl.ts), and each
// backend runtime serves one Copilot Runtime per section (backends/sections.ts).
// That lets a backend give a section with backend tools its own agent, even
// though most pages use the agent id "default". Pages without backend tools
// share one plain agent.
//
// Section keys are the docs page slugs. Keep in sync with backends/sections.ts.
export type Section =
  | "quickstart"
  | "prebuilt-components"
  | "markdown"
  | "headless-ui"
  | "multimodal-attachments"
  | "frontend-tools"
  | "tool-based"
  | "tool-rendering"
  | "state-rendering"
  | "shared-state"
  | "rendering-in-app"
  | "streaming"
  | "agent-readonly"
  | "agent-app-context"
  | "human-in-the-loop"
  | "use-interrupt"
  | "headless-interrupt"
  | "governed-actions"
  | "guardrails"
  | "model-selection";

// App.tsx page id -> docs section.
export const PAGE_SECTION: Record<string, Section> = {
  "qs-chat": "quickstart",
  "qs-provider": "quickstart",
  "qs-compose": "quickstart",
  "qs-hooks": "quickstart",
  "qs-genui-chat": "quickstart",
  "qs-genui-home": "quickstart",
  "pb-dropin": "prebuilt-components",
  "pb-styled": "prebuilt-components",
  "pb-sheet": "prebuilt-components",
  "pb-popup": "prebuilt-components",
  "pb-sidebar": "prebuilt-components",
  "laf-md": "markdown",
  "laf-headless": "headless-ui",
  att: "multimodal-attachments",
  ft: "frontend-tools",
  "gu-tool-based": "tool-based",
  "gu-rendering": "tool-rendering",
  // /generative-ui/components/*: frontend catalogs only, no backend tools, so
  // the plain agent ("default" and "home", as for 1.5 / 1.6).
  "gu-surfaces": "quickstart",
  "gu-catalogs": "quickstart",
  "gu-state-actions": "quickstart",
  "gu-transports": "quickstart",
  "m-state-rendering": "state-rendering",
  ss: "shared-state",
  "m-shared-state": "shared-state",
  "ss-app": "rendering-in-app",
  "m-streaming": "streaming",
  "ss-ro": "agent-readonly",
  "m-readonly": "agent-readonly",
  "ss-app-ctx": "agent-app-context",
  hitl: "human-in-the-loop",
  "ag2-favorites": "human-in-the-loop",
  "hitl-int": "use-interrupt",
  "hitl-strands-int": "use-interrupt",
  "m-int-handler": "use-interrupt",
  "m-int-panels": "use-interrupt",
  "ms-meeting": "use-interrupt",
  "msa-meeting": "use-interrupt",
  "m-headless-int": "headless-interrupt",
  "hitl-gov": "governed-actions",
  "bia-model": "model-selection",
};

export const sectionForPage = (pageId: string): Section => PAGE_SECTION[pageId] ?? "quickstart";
