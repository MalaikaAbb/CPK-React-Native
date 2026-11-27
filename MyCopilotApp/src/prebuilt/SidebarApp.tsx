// Harness page: "render it as the last child of the screen's root view too."
import { Text, View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { runtimeUrl } from "../runtimeUrl";
import { AssistantSidebar } from "./AssistantSidebar";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1, backgroundColor: "#fff" }}>
        <Text style={{ padding: 16 }}>Tap the floating button to open the drawer.</Text>
        <AssistantSidebar />
      </View>
    </CopilotKitProvider>
  );
}
