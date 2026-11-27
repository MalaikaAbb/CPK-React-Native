// Harness page: the quickstart's useComposeStage() frontend tool, mounted next to
// the quickstart ChatScreen.
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { runtimeUrl } from "../runtimeUrl";
import { ChatScreen } from "./ChatScreen";
import { useComposeStage } from "./useComposeStage";

// Harness glue: a component under the provider that calls the hook.
function ComposeStageTool() {
  useComposeStage();
  return null;
}

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <ComposeStageTool />
      <ChatScreen />
    </CopilotKitProvider>
  );
}
