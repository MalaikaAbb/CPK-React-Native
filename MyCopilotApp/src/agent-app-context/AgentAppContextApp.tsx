// Harness page for /react-native/langgraph-python/agent-app-context and
// /react-native/google-adk/agent-app-context: YourComponent (sends "The
// current user's colleagues") above the rendered chat.
//
// HARNESS (not from the docs): the selector. The LangGraph page has two
// options, and each runs as its own agent on the LangGraph backend:
//   - Prebuilt agent (?impl=prebuilt) -> "default" (create_agent +
//     CopilotKitMiddleware). This is also the ADK backend's agent.
//   - Custom graph (?impl=graph) -> "app-context-graph" (chat_node reading
//     state["copilotkit"]["context"]). Only the LangGraph runtime registers it.
// Switching remounts the chat, so each option starts a fresh conversation.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";
import { YourComponent } from "./YourComponent";

const OPTIONS = [
  { agentId: "default", label: "Prebuilt agent" },
  { agentId: "app-context-graph", label: "Custom graph" },
] as const;

export default function App() {
  const [agentId, setAgentId] = useState<string>(OPTIONS[0].agentId);

  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 8 }}>
          {OPTIONS.map((o) => {
            const selected = o.agentId === agentId;
            return (
              <Pressable
                key={o.agentId}
                onPress={() => setAgentId(o.agentId)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                  borderRadius: 999,
                  backgroundColor: selected ? "#4f46e5" : "#f4f4f5",
                }}
              >
                <Text style={{ color: selected ? "#fff" : "#18181b" }}>
                  {o.label} ({o.agentId})
                </Text>
              </Pressable>
            );
          })}
        </View>
        <YourComponent />
        <CopilotChat key={agentId} agentName={agentId} />
      </View>
    </CopilotKitProvider>
  );
}
