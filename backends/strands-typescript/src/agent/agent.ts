// docs: /react-native/strands-typescript/shared-state — src/agent/agent.ts.
// The docs extend the showcase's BoardStateStrandsAgent, which is not part of
// @ag-ui/aws-strands; here ShowcaseStrandsAgent extends StrandsAgent directly.
import type { RunAgentInput } from "@ag-ui/client";
import { StrandsAgent, type StrandsAgentConfig } from "@ag-ui/aws-strands";
import { notesStateFromArgs, withStateContext } from "./state.js";

export class ShowcaseStrandsAgent extends StrandsAgent {
  override async *run(inputData: RunAgentInput) {
    // The adapter exposes context during model calls and restores history afterward.
    yield* super.run(withStateContext(inputData));
  }
}

export const config: StrandsAgentConfig = {
  toolBehaviors: {
    // Shared State (Read + Write) — notes panel.
    set_notes: { stateFromArgs: notesStateFromArgs },
  },
};
