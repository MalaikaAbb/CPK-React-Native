// Harness page: "Render AssistantPopup as the last child of a screen's root view
// that has flex: 1."
import { Text, View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { runtimeUrl } from "../runtimeUrl";
import { AssistantPopup } from "./AssistantPopup";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1, backgroundColor: "#fff" }}>
        <Text style={{ padding: 16 }}>Tap the floating button (bottom-right) to open the popup.</Text>
        <AssistantPopup />
      </View>
    </CopilotKitProvider>
  );
}
