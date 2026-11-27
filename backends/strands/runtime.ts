// Copilot Runtime for the React Native app (MyCopilotApp). From
// docs.copilotkit.ai/strands/quickstart — the docs' Next.js route, served with
// createCopilotNodeListener instead, and without Intelligence (SSE mode with an
// in-memory runner, per the "Running without the Intelligence Platform?" callout).
//
// HARNESS: one Copilot Runtime per docs section (backends/sections.ts), at
// http://<host>:8200/api/copilotkit/<section>. Each section's agent ids point at
// that section's agent on the one Strands server (main.py, :8000):
//   /                -> plain quickstart agent (plain sections, and sections
//                       this backend doesn't implement, incl. human-in-the-loop:
//                       its Pattern 1 needs no backend code)
//   /tool-rendering  -> get_weather (6.2, and headless-ui 3.2, whose page
//                       renders get_weather)
//   /shared-state    -> set_notes + preferences context
//   /interrupt       -> interrupt_agent.py (gen-ui-interrupt, interrupt-headless)
import { HttpAgent } from "@ag-ui/client";
import { serveSections, type Section } from "../sections.js";

const agentUrl = (process.env.AGENT_URL ?? "http://localhost:8000").replace(/\/$/, "");
// The dedicated interrupt agent (interrupt_agent.py), mounted at /interrupt.
const interruptAgentUrl = process.env.INTERRUPT_AGENT_URL ?? `${agentUrl}/interrupt`;

// HARNESS: the server path of each section this backend implements. Every
// other section uses the plain quickstart agent at "/".
const SECTION_PATHS: Partial<Record<Section, string>> = {
  "headless-ui": "/tool-rendering", // page 3.2 registers a get_weather renderer
  "tool-rendering": "/tool-rendering",
  "shared-state": "/shared-state",
};

// HARNESS: the agent ids each section's app pages use.
const SECTION_IDS: Partial<Record<Section, string[]>> = {
  quickstart: ["home"], // generative UI HomeScreen
  "state-rendering": ["sharedStateReadWriteAgent"],
  "shared-state": ["sharedStateReadWriteAgent"],
  streaming: ["sharedStateStreamingAgent"],
  "agent-readonly": ["colleaguesContactAgent"],
  "agent-app-context": ["app-context-graph"],
  "use-interrupt": ["accessAgent", "interruptAgent"],
  "headless-interrupt": ["interrupt-headless"],
};

function agentsFor(section: Section) {
  const url = `${agentUrl}${SECTION_PATHS[section] ?? ""}`;
  const agents: Record<string, HttpAgent> = {
    strands_agent: new HttpAgent({ url }), // the name the docs register
    default: new HttpAgent({ url }), // what the RN app uses
  };
  for (const id of SECTION_IDS[section] ?? []) agents[id] = new HttpAgent({ url });

  if (section === "use-interrupt") {
    // /react-native/strands/human-in-the-loop/useInterrupt: the docs'
    // MeetingChat (page 8.4) uses agentId / agentName "gen-ui-interrupt".
    // "default" stays on the plain agent: page 11.1 registers a frontend
    // schedule_meeting, which must not meet the pausing backend one.
    agents["gen-ui-interrupt"] = new HttpAgent({ url: interruptAgentUrl });
  }
  if (section === "headless-interrupt") {
    // /react-native/strands/human-in-the-loop/headless: the docs'
    // HeadlessInterruptPanel (page 9.5) uses agentId "interrupt-headless". Same
    // interrupt agent; its schedule_meeting reads chosen_label / chosen_time.
    agents["interrupt-headless"] = new HttpAgent({ url: interruptAgentUrl });
  }
  return agents;
}

serveSections({
  agentsFor,
  description: `${agentUrl} (/, /tool-rendering, /shared-state, /interrupt)`,
});
