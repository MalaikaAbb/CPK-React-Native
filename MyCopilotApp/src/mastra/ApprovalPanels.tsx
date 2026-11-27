// Docs: /react-native/mastra/human-in-the-loop/useInterrupt — "Approve / Cancel
// example" and "More than one open interrupt" (same snippets as page 8.2).
// MASTRA ROUTING: agentId "interruptAgent" added (the docs' snippets leave it
// out, so they listen to `default`, which never interrupts on Mastra).
import { useState } from "react";
import { Button, Pressable, Text, View } from "react-native";
import { CopilotKitProvider, useInterrupt } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";

function ApprovalPanel() {
  const element = useInterrupt({
    agentId: "interruptAgent",
    renderInChat: false,
    render: ({ interrupt, resolve, cancel }) => (
      <View style={{ padding: 12, gap: 8 }}>
        <Text>{interrupt?.message ?? "Approve this action?"}</Text>
        <Button title="Approve" onPress={() => resolve({ approved: true })} />
        <Button title="Cancel" onPress={() => cancel()} />
      </View>
    ),
  });

  return element;
}

// The render is from the docs; the component around it is harness glue.
function MultiApprovalPanel() {
  const element = useInterrupt({
    agentId: "interruptAgent",
    renderInChat: false,
    render: ({ interrupts, resolve, cancel }) => (
      <View>
        {interrupts.map((item) => (
          <View key={item.id} style={{ flexDirection: "row", gap: 8 }}>
            <Text>{item.message}</Text>
            <Button title="Approve" onPress={() => resolve({ ok: true }, item.id)} />
            <Button title="Cancel" onPress={() => cancel(item.id)} />
          </View>
        ))}
      </View>
    ),
  });

  return element;
}

// Harness page: panel toggle above the rendered chat on the same agent.
export default function App() {
  const [multi, setMulti] = useState(false);

  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1 }}>
        <Pressable onPress={() => setMulti((m) => !m)} style={{ padding: 8 }}>
          <Text>Panel: {multi ? "MultiApprovalPanel" : "ApprovalPanel"} (tap to switch)</Text>
        </Pressable>
        {multi ? <MultiApprovalPanel key="multi" /> : <ApprovalPanel key="single" />}
        <CopilotChat agentName="interruptAgent" />
      </View>
    </CopilotKitProvider>
  );
}
