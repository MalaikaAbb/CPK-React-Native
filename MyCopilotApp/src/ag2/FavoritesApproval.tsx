// RN PORT of the web page.tsx in /react-native/ag2/human-in-the-loop
// ("Approve a tool call with interrupts"): <div>/<p>/<button> become
// View/Text/Button; the hook, render shape and resolve(true)/resolve(false)
// are the docs'. AG2 reads the answer as a boolean (an object answer, as in
// page 8.2, fails with "asked for a string answer, got dict").
import { Button, Text, View } from "react-native";
import {
  CopilotKitProvider,
  useAgent,
  UseAgentUpdate,
  useInterrupt,
} from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";

export function Page() {
  useInterrupt({
    render: ({ interrupt, resolve }) => (
      <View style={{ padding: 12, borderRadius: 12, backgroundColor: "#f4f4f8", gap: 8 }}>
        <Text>{interrupt?.message ?? "The assistant needs your confirmation."}</Text>
        <Button title="Approve" onPress={() => resolve(true)} />
        <Button title="Reject" onPress={() => resolve(false)} />
      </View>
    ),
  });

  return <CopilotChat />;
}

// HARNESS GLUE (not in the docs): show the shared state so "the city shows up
// in the shared state" can be checked.
function FavoritesState() {
  const { agent } = useAgent({ agentId: "default", updates: [UseAgentUpdate.OnStateChanged] });
  const favorites = (agent.state as { favorites?: string[] } | undefined)?.favorites ?? [];
  return (
    <Text style={{ padding: 12 }}>
      Favorites in shared state: {favorites.length ? favorites.join(", ") : "(none)"}
    </Text>
  );
}

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1 }}>
        <FavoritesState />
        <Page />
      </View>
    </CopilotKitProvider>
  );
}
