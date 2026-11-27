// Docs: /react-native/human-in-the-loop/useInterrupt
import { Button, Text, View } from "react-native";
import { useInterrupt } from "@copilotkit/react-native/headless";

// "Approve / Cancel example"
export function ApprovalPanel() {
  const element = useInterrupt({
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

// "More than one open interrupt". The render is from the docs; the component
// around it (same shape as ApprovalPanel) is harness glue.
export function MultiApprovalPanel() {
  const element = useInterrupt({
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
