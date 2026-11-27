// Docs: /react-native — "Named areas of a screen".
import { Text, View } from "react-native";
import { GenerativeUISurface } from "@copilotkit/react-native/generative-ui";
import { bankUI } from "./bankUI";

// CUSTOM COMPONENT (not in the docs): the snippet uses <InsightsPlaceholder />
// as the fallback without defining it.
function InsightsPlaceholder() {
  return (
    <View style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: "#a1a1aa" }}>
      <Text style={{ color: "#71717a" }}>Insights area (named surface "insights")</Text>
    </View>
  );
}

export function InsightsSurface() {
  return (
    <GenerativeUISurface
      id="insights"
      ui={bankUI}
      description="Under the balances. Show spending insights here."
      components={["InsightCard"]}
      fallback={<InsightsPlaceholder />}
      style={{ marginTop: 16 }}
    />
  );
}
