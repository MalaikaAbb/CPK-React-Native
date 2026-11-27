// Docs: /react-native/mastra/human-in-the-loop/useInterrupt — "Preprocess with `handler`".
// MASTRA ROUTING: agentId "gen-ui-interrupt" -> "accessAgent" (harness agent
// with the request_access suspend() tool).
import { Button, Text, View } from "react-native";
import { useInterrupt } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";

// DUMMY (not in the docs): "your own lookup".
async function lookupUserDepartment(): Promise<string> {
  return "engineering";
}

// CUSTOM COMPONENT (not in the docs): RequestAccessCard is "your own component".
function RequestAccessCard({
  department,
  onRequest,
  onCancel,
}: {
  department?: string;
  onRequest: () => void;
  onCancel: () => void;
}) {
  return (
    <View style={{ padding: 12, borderRadius: 12, backgroundColor: "#f4f4f8", gap: 8 }}>
      <Text style={{ fontWeight: "600" }}>Access needed</Text>
      <Text>Your department: {department ?? "unknown"}</Text>
      <Button title="Request authorization" onPress={onRequest} />
      <Button title="Cancel" onPress={onCancel} />
    </View>
  );
}

export function AccessRequest() {
  useInterrupt({
    agentId: "accessAgent",
    handler: async ({ event, resolve }) => {
      const value = typeof event.value === "string" ? JSON.parse(event.value) : event.value;
      const department = await lookupUserDepartment(); // your own lookup
      if (value.accessDepartment === department || department === "admin") {
        await resolve({ code: "AUTH_BY_DEPARTMENT" });
        return;
      }
      return { department };
    },
    render: ({ result, resolve }) => (
      <RequestAccessCard
        department={result?.department}
        onRequest={() => resolve({ code: "REQUEST_AUTH" })}
        onCancel={() => resolve({ code: "CANCEL" })}
      />
    ),
  });

  return <CopilotChat agentName="accessAgent" />;
}
