// Docs: /react-native — callout "Choose the hook by who owns the tool, not by
// where the UI goes". The two inline snippets (useFrontendTool with render, and
// useRenderTool for lookupPlaces), drawn by the rendered CopilotChat.
import {
  CopilotKitProvider,
  useFrontendTool,
  useRenderTool,
} from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { z } from "zod";
import { runtimeUrl } from "../runtimeUrl";
import { StagePreview } from "./StagePreview";

// Harness glue: a component under the provider that runs the two snippets.
function ToolHooks() {
  useFrontendTool({
    name: "composeStage",
    description: "Render POI panels on the screen.",
    parameters: z.object({ mode: z.string() }),
    handler: async (args) => { /* drive your own state */ return "rendered"; },
    render: ({ args, status }) => (
      <StagePreview mode={args.mode} pending={status !== "complete"} />
    ),
  });

  useRenderTool(
    {
      name: "lookupPlaces",
      parameters: z.object({ mode: z.string() }),
      render: ({ parameters, status }) => (
        <StagePreview mode={parameters.mode} pending={status !== "complete"} />
      ),
    },
    [],
  );

  return null;
}

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <ToolHooks />
      <CopilotChat />
    </CopilotKitProvider>
  );
}
