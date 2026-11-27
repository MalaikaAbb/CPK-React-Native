// Docs: /react-native/prebuilt-components — "Drop-in chat"
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";

// See the quickstart for emulator and device hosts.
import { runtimeUrl } from "../runtimeUrl";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <CopilotChat
        agentName="default"
        headerTitle="Assistant"
        placeholder="Ask me anything..."
        emptyStateTitle="How can I help?"
        initialMessages={["What can you do?", "Summarize my tasks"]}
      />
    </CopilotKitProvider>
  );
}
