// Docs: /react-native — "Wrap your app with CopilotKitProvider"
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { runtimeUrl } from "../runtimeUrl";
import { ChatScreen } from "./ChatScreen";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <ChatScreen />
    </CopilotKitProvider>
  );
}
