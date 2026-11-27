import { useRef, useState } from "react";
import {
  FlatList,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAgent, useCopilotKit } from "@copilotkit/react-native/headless";
import {
  GenerativeUIActivity,
  isGenerativeUIActivity,
} from "@copilotkit/react-native/generative-ui";
import { isChatSurface, runTurn } from "./agentTurns";

// A separator rather than `gap`, which needs React Native 0.71.
const Separator = () => <View style={{ height: 8 }} />;

export function ChatScreen() {
  const [text, setText] = useState("");
  const [error, setError] = useState<string>();
  const { copilotkit } = useCopilotKit();
  // Until the runtime connects, `agent` is a stand-in (`isReady` is false). The
  // registered agent replaces it, so a message sent to the stand-in is lost.
  const { agent, isReady } = useAgent({ agentId: "default" });
  // Set at once, so a second tap before the next render does not send twice.
  const sending = useRef(false);
  const [isSending, setIsSending] = useState(false);
  // One run of this agent at a time, including a run that a click on a surface
  // started.
  const busy = isSending || agent.isRunning;
  const canSend = isReady && !busy;

  // A row only for what renders: a surface aimed at a named area renders in its
  // GenerativeUISurface, and a deleted surface renders nothing.
  const messages = agent.messages.filter(
    (message) =>
      isChatSurface(message) ||
      ((message.role === "user" || message.role === "assistant") &&
        typeof message.content === "string" &&
        message.content.length > 0),
  );

  const send = async () => {
    const content = text.trim();
    if (!content || !canSend || sending.current) return;
    sending.current = true;
    setIsSending(true);
    setText("");
    setError(undefined);
    try {
      const failure = await runTurn(copilotkit, agent, content);
      if (failure) {
        // runTurn took the message back. Put its text back, unless the user typed again.
        setText((current) => (current === "" ? content : current));
        setError(failure.message);
      }
    } finally {
      sending.current = false;
      setIsSending(false);
    }
  };

  return (
    <View style={{ flex: 1, paddingTop: 48 }}>
      <FlatList
        data={messages}
        keyExtractor={(message) => message.id}
        contentContainerStyle={{ padding: 12 }}
        ItemSeparatorComponent={Separator}
        renderItem={({ item }) =>
          isGenerativeUIActivity(item) ? (
            <GenerativeUIActivity message={item} agent={agent} />
          ) : (
            <Text
              style={{
                alignSelf: item.role === "user" ? "flex-end" : "flex-start",
              }}
            >
              {String(item.content)}
            </Text>
          )
        }
      />
      {error ? (
        <Text
          accessibilityRole="alert"
          style={{ color: "#dc2626", paddingHorizontal: 12 }}
        >
          Could not send: {error}
        </Text>
      ) : null}
      <View style={{ flexDirection: "row", padding: 8 }}>
        <TextInput
          style={{ flex: 1, borderWidth: 1, borderRadius: 8, padding: 8 }}
          value={text}
          onChangeText={setText}
          placeholder={isReady ? "Type a message..." : "Connecting..."}
        />
        <TouchableOpacity
          onPress={send}
          disabled={!canSend}
          accessibilityState={{ disabled: !canSend, busy }}
          style={{ padding: 8, opacity: canSend ? 1 : 0.4 }}
        >
          <Text>{busy ? "Replying..." : "Send"}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
