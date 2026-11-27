// Docs: /react-native/langgraph-python/agent-app-context (both ?impl= options)
// and /react-native/google-adk/agent-app-context — "Share data with your agent"
// / "Add the data to the Copilot", YourComponent.tsx.
//
// RN PORT (not from the docs): the docs' snippet is web-only. Changes:
//   - `useAgentContext` from "@copilotkit/react-native/headless", not
//     "@copilotkit/react-core/v2". The "use client" line is dropped
//     (Next.js App Router only).
//   - The docs' `<>...</>` placeholder is filled with a plain list of the
//     colleagues, so you can see what the agent should answer with.
import { useState } from "react";
import { Text, View } from "react-native";
import { useAgentContext } from "@copilotkit/react-native/headless";

export function YourComponent() {
  // Create colleagues state with some sample data
  const [colleagues, setColleagues] = useState([
    { id: 1, name: "John Doe", role: "Developer" },
    { id: 2, name: "Jane Smith", role: "Designer" },
    { id: 3, name: "Bob Wilson", role: "Product Manager" }
  ]);

  // Share context with the agent
  useAgentContext({
    description: "The current user's colleagues",
    value: colleagues,
  });

  return (
    // Your custom UI component
    <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
      {colleagues.map((c) => (
        <Text key={c.id}>
          • {c.name} ({c.role})
        </Text>
      ))}
    </View>
  );
}
