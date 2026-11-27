// Docs: /react-native/mastra/generative-ui/state-rendering — App.tsx
// MASTRA ROUTING: agentName "researcher" -> "sharedStateReadWriteAgent".
import { View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { ResearchProgress } from "./ResearchProgress";
import { runtimeUrl } from "../runtimeUrl";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1 }}>
        <ResearchProgress />
        <CopilotChat agentName="sharedStateReadWriteAgent" />
      </View>
    </CopilotKitProvider>
  );
}
