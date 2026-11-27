// Docs: /react-native/prebuilt-components — "Adjust the look with props"
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <CopilotChat
        showHeader={false}
        style={{ backgroundColor: "#fafafa" }}
        messageContainerStyle={{ paddingHorizontal: 24 }}
        inputContainerStyle={{ borderTopWidth: 0 }}
      />
    </CopilotKitProvider>
  );
}
