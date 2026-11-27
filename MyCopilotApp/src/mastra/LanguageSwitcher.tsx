// Docs: /react-native/mastra/shared-state — the setState + addMessage +
// runAgent snippet. The component, buttons and `newLanguage` argument are
// harness glue (same as src/shared-state/LanguageSwitcher.tsx).
// MASTRA ROUTING: agent "sharedStateReadWriteAgent".
import { Button, Text, View } from "react-native";
import { useAgent, useCopilotKit } from "@copilotkit/react-native/headless";

export function LanguageSwitcher() {
  const { agent } = useAgent({ agentId: "sharedStateReadWriteAgent" });
  const state = (agent.state ?? {}) as Record<string, unknown>;
  const { copilotkit } = useCopilotKit();

  const setLanguage = async (newLanguage: string) => {
    agent.setState({ ...state, language: newLanguage });
    agent.addMessage({
      id: `user-${Date.now()}`,
      role: "user",
      content: `The language has been updated to ${newLanguage}.`,
    });
    await copilotkit.runAgent({ agent });
  };

  return (
    <View style={{ paddingHorizontal: 16, gap: 4 }}>
      <Text>agent.state: {JSON.stringify(agent.state ?? {})}</Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Button title="Language: French" onPress={() => void setLanguage("French")} />
        <Button title="Language: Spanish" onPress={() => void setLanguage("Spanish")} />
      </View>
    </View>
  );
}
