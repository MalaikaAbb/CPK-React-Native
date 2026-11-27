// Harness page: both governed-action patterns, drawn by the rendered CopilotChat.
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";
import { useGovernedActionApproval } from "./GovernedActionApproval";
import { useGovernedActionTool } from "./GovernedActionTool";

// Harness glue: a component under the provider that calls the hooks.
function GovernedActions() {
  useGovernedActionApproval("default");
  useGovernedActionTool();
  return null;
}

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <GovernedActions />
      <CopilotChat />
    </CopilotKitProvider>
  );
}
