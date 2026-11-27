// CUSTOM COMPONENT (not in the docs). Fills the quick start's
// `{/* Your message list goes here. */}` so the agent's replies are visible.
import { FlatList, Text, View } from "react-native";
import { useCopilotChatContext } from "@copilotkit/react-native";

type Part = { type: string; text?: string; filename?: string };

function describe(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return (content as Part[])
      .map((part) => (part.type === "text" ? part.text ?? "" : `[${part.type}${part.filename ? `: ${part.filename}` : ""}]`))
      .join(" ");
  }
  return "";
}

export function MessageList() {
  const { messages } = useCopilotChatContext();
  const rows = messages.filter(
    (m) => (m.role === "user" || m.role === "assistant") && describe(m.content).length > 0,
  );

  return (
    <FlatList
      style={{ flex: 1 }}
      data={rows}
      keyExtractor={(m) => m.id}
      contentContainerStyle={{ padding: 12, gap: 8 }}
      renderItem={({ item }) => (
        <View
          style={{
            alignSelf: item.role === "user" ? "flex-end" : "flex-start",
            backgroundColor: item.role === "user" ? "#4f46e5" : "#f1f1f4",
            borderRadius: 12,
            padding: 10,
            maxWidth: "80%",
          }}
        >
          <Text style={{ color: item.role === "user" ? "#fff" : "#111" }}>{describe(item.content)}</Text>
        </View>
      )}
    />
  );
}
