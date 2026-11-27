// TEST HARNESS (not from the docs): one Copilot Runtime per docs section.
//
// The app puts the docs section of the page it opens into the runtime URL
// (MyCopilotApp/src/runtimeUrl.ts + src/harness/sections.ts):
//
//   http://<host>:8200/api/copilotkit/<section>
//
// Most pages use the agent id "default", so the agent id alone can't tell the
// runtime which docs page is talking. The section in the path can. Each backend's
// runtime.ts gives `serveSections` an `agentsFor(section)` function, and each
// section gets its own CopilotRuntime whose "default" (and other ids) point at
// the right agent:
//
//   - PLAIN_SECTIONS (no backend tools, state or prompt): all share one plain
//     chat agent, the docs' quickstart agent without any extra-section tools.
//   - Every other section that the backend implements: its own agent, with only
//     that docs page's tools, state and prompt. A backend that doesn't implement
//     a section falls back to the plain agent.
//
// The bare /api/copilotkit path (curl .../info, older app builds) serves the
// "quickstart" section.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { CopilotRuntime } from "@copilotkit/runtime/v2";
import { createCopilotNodeListener } from "@copilotkit/runtime/v2/node";

// Docs page slugs, as in docs.copilotkit.ai/react-native/<framework>/...
export const SECTIONS = [
  "quickstart", // /<fw> (quickstart, incl. its generative-UI pages 1.5 / 1.6)
  "prebuilt-components", // /<fw>/prebuilt-components
  "markdown", // /<fw>/custom-look-and-feel/markdown
  "headless-ui", // /<fw>/custom-look-and-feel/headless-ui
  "multimodal-attachments", // /<fw>/multimodal-attachments
  "frontend-tools", // /<fw>/frontend-tools
  "tool-based", // /<fw>/generative-ui/tool-based
  "tool-rendering", // /<fw>/generative-ui/tool-rendering
  "state-rendering", // /<fw>/generative-ui/state-rendering
  "shared-state", // /<fw>/shared-state
  "rendering-in-app", // /<fw>/shared-state/rendering-in-app
  "streaming", // /<fw>/shared-state/streaming
  "agent-readonly", // /<fw>/shared-state/agent-readonly
  "agent-app-context", // /<fw>/agent-app-context
  "human-in-the-loop", // /<fw>/human-in-the-loop
  "use-interrupt", // /<fw>/human-in-the-loop/useInterrupt
  "headless-interrupt", // /<fw>/human-in-the-loop/headless
  "governed-actions", // /<fw>/human-in-the-loop/governed-actions
  "guardrails", // /<fw>/guardrails (no app page; reachable by URL)
  "model-selection", // /built-in-agent/model-selection
] as const;

export type Section = (typeof SECTIONS)[number];

// Sections whose pages need no backend tools, state or prompt: they share one
// plain agent. (Frontend tools come from the app, so frontend-tools is plain.)
// headless-ui is NOT plain: that docs page renders the agent's get_weather tool,
// so backends route it to their tool-rendering agent.
export const PLAIN_SECTIONS: readonly Section[] = [
  "quickstart",
  "prebuilt-components",
  "markdown",
  "multimodal-attachments",
  "frontend-tools",
];

export const isPlain = (s: Section) => PLAIN_SECTIONS.includes(s);

type Agents = ConstructorParameters<typeof CopilotRuntime>[0]["agents"];
type Listener = (req: IncomingMessage, res: ServerResponse) => unknown;

export type ServeSectionsOptions = {
  // Agents for one section. Called once per section at startup.
  agentsFor: (section: Section) => Agents;
  // Extra base paths with their own agentsFor (LangGraph TS: "/api/copilotkit-custom").
  extraBases?: Record<string, (section: Section) => Agents>;
  // Printed after the listening URL.
  description?: string;
  port?: number;
};

function listenersFor(base: string, agentsFor: (s: Section) => Agents) {
  const bySection = new Map<string, Listener>();
  for (const section of SECTIONS) {
    bySection.set(
      section,
      createCopilotNodeListener({
        runtime: new CopilotRuntime({ agents: agentsFor(section) }),
        basePath: `${base}/${section}`,
        cors: true,
      }) as Listener,
    );
  }
  // Bare base path: the quickstart section.
  const bare = createCopilotNodeListener({
    runtime: new CopilotRuntime({ agents: agentsFor("quickstart") }),
    basePath: base,
    cors: true,
  }) as Listener;
  return { bySection, bare };
}

export function serveSections({ agentsFor, extraBases = {}, description = "", port }: ServeSectionsOptions) {
  const bases = Object.entries({ "/api/copilotkit": agentsFor, ...extraBases })
    // Longest first: "/api/copilotkit-custom" also starts with "/api/copilotkit".
    .sort(([a], [b]) => b.length - a.length)
    .map(([base, fn]) => ({ base, ...listenersFor(base, fn) }));

  const listenPort = port ?? Number(process.env.PORT ?? 8200);

  createServer((req, res) => {
    const path = (req.url ?? "/").split("?")[0] ?? "/";
    for (const { base, bySection, bare } of bases) {
      if (path !== base && !path.startsWith(`${base}/`)) continue;
      const section = path.slice(base.length + 1).split("/")[0] ?? "";
      return (bySection.get(section) ?? bare)(req, res);
    }
    res.statusCode = 404;
    res.end("Not found");
  }).listen(listenPort, () => {
    const paths = bases.map((b) => `http://localhost:${listenPort}${b.base}/<section>`).join(" and ");
    console.log(`Copilot Runtime listening at ${paths}${description ? ` -> ${description}` : ""}`);
  });
}
