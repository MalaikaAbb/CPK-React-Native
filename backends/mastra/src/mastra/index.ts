import { Mastra } from "@mastra/core/mastra";
import { LibSQLStore } from "@mastra/libsql";
import {
  accessAgent,
  interruptAgent,
  myAgent,
  sharedStateReadWriteAgent,
  sharedStateStreamingAgent,
  weatherAgent,
} from "./agents";
import { colleaguesContactAgent } from "./agents/colleagues-agent";

// Docs: quickstart ("export it from your Mastra instance") +
// human-in-the-loop "Give the Mastra instance storage" (resume reloads the
// paused run from storage). Each key below is the agentId the app uses.
export const mastra = new Mastra({
  agents: {
    myAgent,
    // HARNESS: the tool-rendering agent (get_weather), split off myAgent.
    weatherAgent,
    sharedStateReadWriteAgent,
    sharedStateStreamingAgent,
    colleaguesContactAgent,
    interruptAgent,
    // Harness agent for the useInterrupt `handler` example.
    accessAgent,
  },
  storage: new LibSQLStore({
    id: "mastra-storage",
    url: ":memory:",
  }),
});
