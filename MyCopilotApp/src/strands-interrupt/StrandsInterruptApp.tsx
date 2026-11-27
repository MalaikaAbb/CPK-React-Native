// Docs: /react-native/strands/human-in-the-loop/useInterrupt — "Provider setup"
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { MeetingChat } from "./MeetingChat";
import { runtimeUrl } from "../runtimeUrl";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <MeetingChat />
    </CopilotKitProvider>
  );
}
