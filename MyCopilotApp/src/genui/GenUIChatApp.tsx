// Docs: /react-native — "Errors on the device" App.tsx (GenerativeUIProvider with
// errorBoundary). Harness additions: the accounts context and the named
// "insights" surface above the chat.
import { Pressable, Text, View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { GenerativeUIProvider } from "@copilotkit/react-native/generative-ui";
import { runtimeUrl } from "../runtimeUrl";
import { bankUI } from "./bankUI";
import { ChatScreen } from "./ChatScreen";
import { AccountsContext } from "./AccountsContext";
import { InsightsSurface } from "./InsightsSurface";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <GenerativeUIProvider
        ui={bankUI}
        errorBoundary={{
          onError: (info) => console.warn(info.kind, info.surfaceId, info.error.message),
          fallback: ({ retry }) => (
            <Pressable onPress={retry}>
              <Text>Try again</Text>
            </Pressable>
          ),
        }}
      >
        <AccountsContext />
        <View style={{ paddingHorizontal: 12 }}>
          <InsightsSurface />
        </View>
        <ChatScreen />
      </GenerativeUIProvider>
    </CopilotKitProvider>
  );
}
