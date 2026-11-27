// CUSTOM COMPONENT (not in the docs). The markdown page gives AssistantBubble and
// AssistantMessage but no message list to put them in. This is a minimal live
// list (same send path as the quickstart) with a toggle between the two.
import { useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { useAgent, useCopilotKit } from "@copilotkit/react-native/headless";
import { AssistantMessage } from "@copilotkit/react-native/components";
import { AssistantBubble } from "./AssistantBubble";

export function MarkdownChat() {
  const { copilotkit } = useCopilotKit();
  const { agent } = useAgent({ agentId: "default" });
  const [input, setInput] = useState("");
  const [bubble, setBubble] = useState<"AssistantBubble" | "AssistantMessage">("AssistantBubble");

  const rows = agent.messages.filter(
    (m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content,
  );
  const lastId = rows[rows.length - 1]?.id;

  const send = async () => {
    const text = input.trim();
    if (!text || agent.isRunning) return;
    setInput("");
    agent.addMessage({ id: `user-${Date.now()}`, role: "user", content: text });
    await copilotkit.runAgent({ agent });
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", gap: 8, padding: 8 }}>
        {(["AssistantBubble", "AssistantMessage"] as const).map((name) => (
          <Pressable
            key={name}
            onPress={() => setBubble(name)}
            style={{ padding: 8, borderRadius: 8, backgroundColor: bubble === name ? "#4f46e5" : "#e4e4e7" }}
          >
            <Text style={{ color: bubble === name ? "#fff" : "#111" }}>{name}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={rows}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 12, gap: 8 }}
        renderItem={({ item }) =>
          item.role === "user" ? (
            <Text style={{ alignSelf: "flex-end", padding: 8 }}>{String(item.content)}</Text>
          ) : bubble === "AssistantBubble" ? (
            <AssistantBubble text={String(item.content)} />
          ) : (
            <AssistantMessage
              content={String(item.content)}
              isLoading={agent.isRunning && item.id === lastId}
            />
          )
        }
      />
      <View style={{ flexDirection: "row", gap: 8, padding: 8 }}>
        <TextInput
          style={{ flex: 1, borderWidth: 1, borderRadius: 8, padding: 8 }}
          value={input}
          onChangeText={setInput}
          placeholder="Type a message..."
        />
        <Pressable onPress={send} style={{ padding: 8 }}>
          <Text>Send</Text>
        </Pressable>
      </View>
    </View>
  );
}
