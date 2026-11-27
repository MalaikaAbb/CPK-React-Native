// CUSTOM COMPONENT (not in the docs). The quickstart's render snippets use
// <StagePreview mode pending /> without defining it.
import { ActivityIndicator, Text, View } from "react-native";

export function StagePreview({
  mode,
  pending,
}: {
  mode?: string;
  pending: boolean;
}) {
  return (
    <View
      style={{
        padding: 12,
        borderRadius: 12,
        backgroundColor: "#eef4ff",
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
      }}
    >
      {pending ? <ActivityIndicator size="small" /> : <Text>✓</Text>}
      <Text>Stage: {mode ?? "..."}</Text>
    </View>
  );
}
