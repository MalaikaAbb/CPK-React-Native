// Copilot Runtime for the React Native app (MyCopilotApp): it calls
// http://<host>:8200/api/copilotkit/<section> and uses the agent ids "default"
// and "home". From docs.copilotkit.ai/claude-sdk-typescript/quickstart — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (../sections.ts). Each section
// with backend code talks to its own route on the agent server
// (src/agent-server.ts); the rest share the quickstart agent at "/".
import { HttpAgent } from "@ag-ui/client";
import { serveSections, type Section } from "../sections.js";

const baseUrl = process.env.AGENT_URL ?? "http://localhost:8000";

const makeAgent = (path = "") =>
  new HttpAgent({
    url: `${baseUrl}${path}`,
  });

function agentsFor(section: Section) {
  switch (section) {
    case "tool-rendering":
    // HARNESS: headless-ui (page 3.2) renders the agent's get_weather tool
    // (useWeatherCard), so it shares the tool-rendering route.
    case "headless-ui":
      return { default: makeAgent("/tool-rendering") };
    // Pages 9.1 / 9.2 (ResearchProgress, NotesCard) use sharedStateReadWriteAgent,
    // page 7.1 uses default: the same shared-state agent.
    case "state-rendering":
      return { sharedStateReadWriteAgent: makeAgent("/shared-state") };
    case "shared-state": {
      const agent = makeAgent("/shared-state");
      return { default: agent, sharedStateReadWriteAgent: agent };
    }
    case "streaming":
      // Page 9.3 (DocumentView).
      return { sharedStateStreamingAgent: makeAgent("/streaming") };
    case "use-interrupt": {
      // Page 11.1 (the docs' MeetingChat) uses default; the other ids of this
      // section's pages go to the same agent.
      const agent = makeAgent("/use-interrupt");
      return {
        default: agent,
        "gen-ui-interrupt": agent,
        interruptAgent: agent,
        accessAgent: agent,
      };
    }
    default: {
      // Plain sections, and the sections this backend doesn't implement.
      const agent = makeAgent();
      return {
        default: agent, // the name the docs register (and what the RN app uses)
        home: agent, // generative UI HomeScreen
      };
    }
  }
}

serveSections({
  // HARNESS: ../sections.ts resolves @ag-ui/client from backends/node_modules,
  // and HttpAgent comes from this folder's copy (same version, 1.0.5). The two
  // AbstractAgent declarations differ only in their private fields, so the
  // cast is type-only.
  agentsFor: agentsFor as unknown as Parameters<typeof serveSections>[0]["agentsFor"],
  description: `${baseUrl} (/, /tool-rendering, /shared-state, /streaming, /use-interrupt)`,
});
