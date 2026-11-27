// Docs: /react-native/mastra/shared-state — src/NotesCard.tsx, with the
// "Writing agent state" button placed below the list.
// MASTRA ROUTING: agentId "default" -> "sharedStateReadWriteAgent".
import { Button, Text, View } from "react-native";
import { useAgent, UseAgentUpdate } from "@copilotkit/react-native/headless";

type NotesState = {
  notes?: string[];
  preferences?: { tone?: string };
};

export function NotesCard() {
  const { agent } = useAgent({
    agentId: "sharedStateReadWriteAgent",
    updates: [UseAgentUpdate.OnStateChanged],
  });
  const state = (agent.state ?? {}) as NotesState;

  return (
    <View style={{ padding: 16, gap: 4 }}>
      {(state.notes ?? []).map((note) => (
        <Text key={note}>• {note}</Text>
      ))}
      {/* "Writing agent state": In NotesCard, below the list: */}
      <Button
        title="Prefer short answers"
        onPress={() =>
          agent.setState({
            ...state,
            preferences: { ...state.preferences, tone: "concise" },
          })
        }
      />
    </View>
  );
}
