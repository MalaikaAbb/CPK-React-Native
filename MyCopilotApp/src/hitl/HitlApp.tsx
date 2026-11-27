// Harness page: "Call useMeetingApproval() in a component under
// CopilotKitProvider", drawn by the rendered CopilotChat.
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";
import { useMeetingApproval } from "./MeetingApproval";

// Harness glue: a component under the provider that calls the hook.
function MeetingApprovalTool() {
  useMeetingApproval();
  return null;
}

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <MeetingApprovalTool />
      <CopilotChat />
    </CopilotKitProvider>
  );
}
