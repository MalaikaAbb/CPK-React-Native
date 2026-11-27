// Harness page for /react-native/mastra/human-in-the-loop/headless: the panel
// alone, no chat (it starts the run itself).
import { View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { runtimeUrl } from "../runtimeUrl";
import { HeadlessInterruptPanel } from "./HeadlessInterruptPanel";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ padding: 16 }}>
        <HeadlessInterruptPanel />
      </View>
    </CopilotKitProvider>
  );
}
