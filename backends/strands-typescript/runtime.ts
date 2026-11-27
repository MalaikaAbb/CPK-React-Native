// Copilot Runtime for the React Native app (MyCopilotApp): it calls
// http://<host>:8200/api/copilotkit/<section> and uses the agent ids "default" and
// "home". From docs.copilotkit.ai/strands-typescript/quickstart (bring your own, TypeScript tab) — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (../sections.ts). Each section
// with backend code talks to its own path on the agent server (main.ts); the
// rest share the quickstart agent at "/".
import { HttpAgent } from "@ag-ui/client";
import { serveSections, type Section } from "../sections.js";

const baseUrl = process.env.AGENT_URL ?? "http://localhost:8000";
const makeAgent = (path = "") => new HttpAgent({ url: `${baseUrl}${path}` });
// The dedicated interrupt agent (src/agent/interrupt-agent.ts), mounted at /interrupt.
const interruptAgentUrl = process.env.INTERRUPT_AGENT_URL ?? `${baseUrl}/interrupt`;

function agentsFor(section: Section) {
  const plain = makeAgent();
  const plainIds = {
    strands_agent: plain, // the name the docs register
    default: plain, // what the RN app uses
    home: plain, // generative UI HomeScreen
  };
  switch (section) {
    case "tool-rendering":
    // HARNESS: headless-ui (page 3.2) renders the agent's get_weather tool
    // (useWeatherCard), so it shares the tool-rendering agent.
    case "headless-ui":
      return { default: makeAgent("/tool-rendering") };
    case "shared-state": {
      // 7.1 uses default, 9.2 (the same NotesCard + language page) uses
      // sharedStateReadWriteAgent.
      const agent = makeAgent("/shared-state");
      return { default: agent, sharedStateReadWriteAgent: agent };
    }
    case "use-interrupt": {
      // /react-native/strands-typescript/human-in-the-loop/useInterrupt: the
      // docs' MeetingChat uses agentId / agentName "gen-ui-interrupt". The docs
      // keep `default` as the agent the frontend's own schedule_meeting
      // (useHumanInTheLoop) runs on, so it stays the plain agent.
      const interrupt = new HttpAgent({ url: interruptAgentUrl });
      return {
        ...plainIds,
        "gen-ui-interrupt": interrupt,
        interruptAgent: interrupt,
        // No request_access tool on this backend: the plain agent.
        accessAgent: plain,
      };
    }
    default:
      // Plain sections, and the sections this backend doesn't implement.
      return plainIds;
  }
}

serveSections({
  // HARNESS: ../sections.ts resolves @ag-ui/client from backends/node_modules,
  // and HttpAgent comes from this folder's copy (same version, 1.0.5). The two
  // AbstractAgent declarations differ only in their private fields, so the
  // cast is type-only.
  agentsFor: agentsFor as unknown as Parameters<typeof serveSections>[0]["agentsFor"],
  description: `${baseUrl} (/, /tool-rendering, /shared-state) + gen-ui-interrupt -> ${interruptAgentUrl}`,
});
