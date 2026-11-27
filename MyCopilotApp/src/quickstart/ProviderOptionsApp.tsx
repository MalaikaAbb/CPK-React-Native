// Docs: /react-native — "Provider options", plus the "Rotating auth tokens"
// callout (token in React state so a refresh re-renders the provider).
import { useState } from "react";
import { Button } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { runtimeUrl } from "../runtimeUrl";
import { ChatScreen } from "./ChatScreen";

// DUMMY VALUES (not in the docs): the snippet reads `token` / `userId`.
const initialToken = "demo-token-1";
const userId = "demo-user-42";

export default function App() {
  const [token, setToken] = useState(initialToken);

  return (
    <CopilotKitProvider
      runtimeUrl={runtimeUrl}
      headers={{ Authorization: `Bearer ${token}` }}
      properties={{ userId }}
    >
      {/* Harness glue: rotate the token to re-render the provider. */}
      <Button
        title={`Rotate token (now: ${token})`}
        onPress={() => setToken(`demo-token-${Date.now()}`)}
      />
      <ChatScreen />
    </CopilotKitProvider>
  );
}
