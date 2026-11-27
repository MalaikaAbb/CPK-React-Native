// Docs: /react-native/built-in-agent/model-selection and
// /react-native/built-in-agent/advanced-configuration ("Overridable properties"):
// "The frontend sends overrides in the provider's `properties`, which reach the
// agent as `forwardedProps`." The docs' snippet:
//   <CopilotKitProvider runtimeUrl="/api/copilotkit"
//     properties={{ model: "anthropic:claude-sonnet-4-6" }}>
// Needs the built-in-agent backend (`overridableProperties` includes "model").
//
// HARNESS (not from the docs): the OpenAI / Anthropic / Gemini picker, the
// rendered CopilotChat, and runtimeUrl from src/runtimeUrl.ts. Model strings: the
// docs' Anthropic and Google examples; openai:gpt-5 (the backend's default) in
// place of the docs' openai:gpt-6-luna. Each provider's key is set in the
// runtime's env: OPENAI_API_KEY, ANTHROPIC_API_KEY, GOOGLE_API_KEY.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";

const MODELS = [
  { label: "OpenAI", model: "openai:gpt-5" },
  { label: "Anthropic", model: "anthropic:claude-sonnet-4-6" },
  { label: "Gemini", model: "google:gemini-3.8-flash" },
];

export default function App() {
  const [model, setModel] = useState(MODELS[0].model);

  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl} properties={{ model }}>
      <View style={{ flexDirection: "row", gap: 8, padding: 12 }}>
        {MODELS.map((m) => {
          const selected = m.model === model;
          return (
            <Pressable
              key={m.model}
              onPress={() => setModel(m.model)}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 8,
                backgroundColor: selected ? "#3b5bdb" : "#e9ecef",
              }}
            >
              <Text style={{ color: selected ? "#fff" : "#212529", fontWeight: "600" }}>
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={{ paddingHorizontal: 12, color: "#495057" }}>Model: {model}</Text>
      <CopilotChat />
    </CopilotKitProvider>
  );
}
