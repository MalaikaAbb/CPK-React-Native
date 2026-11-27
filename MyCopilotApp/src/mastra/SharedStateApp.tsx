// Harness page for /react-native/mastra/shared-state (same layout as 7.1),
// routed to the Mastra Read+Write agent.
import { View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";
import { NotesCard } from "./NotesCard";
import { LanguageSwitcher } from "./LanguageSwitcher";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1 }}>
        <NotesCard />
        <LanguageSwitcher />
        <CopilotChat agentName="sharedStateReadWriteAgent" />
      </View>
    </CopilotKitProvider>
  );
}
