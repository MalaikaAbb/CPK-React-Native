// Harness page for /react-native/mastra/shared-state/streaming: DocumentView
// above the rendered chat, both on the Mastra streaming agent.
import { View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";
import { DocumentView } from "./DocumentView";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1 }}>
        <DocumentView />
        <CopilotChat agentName="sharedStateStreamingAgent" />
      </View>
    </CopilotKitProvider>
  );
}
