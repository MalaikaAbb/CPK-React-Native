// Docs: /<framework>/generative-ui/components/transports (React Native tabs):
// - "Tool transport": <GenerativeUIProvider ui={shopUI}>
// - "Only some agents": <GenerativeUIProvider ui={shopUI} agentIds={["shop"]}>
// "Markdown transport" is not available on React Native (no code), and the
// runtime's generativeUI option is backend code.
// Harness additions: the variant switch (it remounts the provider, so each
// variant starts a fresh conversation) and the chat (src/genui/ChatScreen.tsx),
// whose agent is "default": with agentIds={["shop"]} it gets no catalog and no
// render_ui tool.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { GenerativeUIProvider } from "@copilotkit/react-native/generative-ui";
import { runtimeUrl } from "../../runtimeUrl";
import { ChatScreen } from "../../genui/ChatScreen";
import { shopUI } from "../catalogs/shopUI";

const VARIANTS = [
  { id: "tool", label: "Tool transport" },
  { id: "some-agents", label: 'Only some agents (["shop"])' },
] as const;

type Variant = (typeof VARIANTS)[number]["id"];

export default function App() {
  const [variant, setVariant] = useState<Variant>("tool");
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", padding: 8 }}>
        {VARIANTS.map((v) => {
          const selected = v.id === variant;
          return (
            <Pressable
              key={v.id}
              onPress={() => setVariant(v.id)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={{
                paddingVertical: 6,
                paddingHorizontal: 12,
                marginRight: 8,
                borderRadius: 999,
                backgroundColor: selected ? "#4f46e5" : "#f4f4f5",
              }}
            >
              <Text style={{ color: selected ? "#fff" : "#18181b" }}>{v.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <CopilotKitProvider key={variant} runtimeUrl={runtimeUrl}>
        {variant === "tool" ? (
          <GenerativeUIProvider ui={shopUI}>
            <ChatScreen />
          </GenerativeUIProvider>
        ) : (
          <GenerativeUIProvider ui={shopUI} agentIds={["shop"]}>
            <ChatScreen />
          </GenerativeUIProvider>
        )}
      </CopilotKitProvider>
    </View>
  );
}
