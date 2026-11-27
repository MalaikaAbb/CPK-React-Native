import { createServer } from "node:http";
import { BuiltInAgent, CopilotRuntime } from "@copilotkit/runtime/v2";
import { createCopilotNodeListener } from "@copilotkit/runtime/v2/node";
import { HttpAgent } from "@ag-ui/client";
const runtime = new CopilotRuntime({
   agents: {
    default: new HttpAgent({ url: "http://localhost:8000/" }),
    // Generative UI HomeScreen (useAgent({ agentId: "home" })): a second route to
    // the same Agent Spec agent.
    home: new HttpAgent({ url: "http://localhost:8000/" }),
  },
});

const port = Number(process.env.PORT ?? 8200);

// TEST HARNESS: the app appends the page's docs section to the runtime URL
// (/api/copilotkit/<section>, see src/harness/sections.ts). The Agent Spec
// backend has one agent for every section, so any /api/copilotkit/<section>
// path is served by the same runtime, with the section as part of its base path.
const listeners = new Map<string, ReturnType<typeof createCopilotNodeListener>>();
const listenerFor = (basePath: string) => {
  let l = listeners.get(basePath);
  if (!l) {
    l = createCopilotNodeListener({ runtime, basePath, cors: true });
    listeners.set(basePath, l);
  }
  return l;
};
const KNOWN_SUBPATHS = new Set(["info", "agent", "agents", "threads", "transcribe"]);

createServer((req, res) => {
  const path = (req.url ?? "/").split("?")[0];
  const first = path.startsWith("/api/copilotkit/") ? path.split("/")[3] : undefined;
  const basePath =
    first && !KNOWN_SUBPATHS.has(first) ? `/api/copilotkit/${first}` : "/api/copilotkit";
  return listenerFor(basePath)(req, res);
}).listen(port, () => {
  console.log(
    `Copilot Runtime listening at http://localhost:${port}/api/copilotkit[/<section>]`,
  );
});