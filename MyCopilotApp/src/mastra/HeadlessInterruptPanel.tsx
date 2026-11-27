// Docs: /react-native/mastra/human-in-the-loop/headless — src/HeadlessInterruptPanel.tsx
// (agentId "interrupt-headless": the Mastra runtime routes it to interruptAgent).
// Same code as /react-native/strands/human-in-the-loop/headless; the Strands
// runtime routes "interrupt-headless" to backends/strands/interrupt_agent.py.
import { Button, Text, View } from "react-native";
import {
  useAgent,
  useCopilotKit,
  useInterrupt,
} from "@copilotkit/react-native/headless";

const SLOTS = [
  { iso: "2026-11-17T15:00:00Z", label: "Tue 3 PM" },
  { iso: "2026-11-18T10:00:00Z", label: "Wed 10 AM" },
];

export function HeadlessInterruptPanel() {
  const { copilotkit } = useCopilotKit();
  const { agent } = useAgent({ agentId: "interrupt-headless" });

  const kickOff = (prompt: string) => {
    agent.addMessage({ id: `user-${Date.now()}`, role: "user", content: prompt });
    void copilotkit.runAgent({ agent });
  };

  const interruptElement = useInterrupt({
    agentId: "interrupt-headless",
    renderInChat: false,
    render: ({ interrupt, resolve, cancel }) => (
      <View style={{ gap: 8 }}>
        <Text>Pick a slot for {interrupt?.message ?? "a call"}:</Text>
        {SLOTS.map((slot) => (
          <Button
            key={slot.iso}
            title={slot.label}
            onPress={() => resolve({ chosen_time: slot.iso, chosen_label: slot.label })}
          />
        ))}
        <Button title="Cancel" onPress={() => cancel()} />
      </View>
    ),
  });

  if (interruptElement) {
    return interruptElement;
  }

  return <Button title="Book call" onPress={() => kickOff("Book a call with sales.")} />;
}
