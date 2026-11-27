// Harness page for /react-native/mastra/shared-state/agent-readonly. The
// docs' ProfileScreen is the same snippet as page 7.3, so it is reused; the
// chat is routed to the Mastra colleaguesContactAgent.
import { useState } from "react";
import { Button, View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";
import { ProfileScreen } from "../agent-readonly/ProfileScreen";

// DUMMY VALUES (not in the docs): ProfileScreen's props.
const NAMES = ["Alex Rivera", "Sam Okafor"];
const timezone = "America/New_York";
const recentActivity = ["Opened Settings", "Viewed invoice #1042", "Signed in"];

export default function App() {
  const [nameIndex, setNameIndex] = useState(0);

  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1 }}>
        <ProfileScreen
          userName={NAMES[nameIndex]}
          timezone={timezone}
          recentActivity={recentActivity}
        />
        <Button title="Change name" onPress={() => setNameIndex((i) => (i + 1) % NAMES.length)} />
        <CopilotChat agentName="colleaguesContactAgent" />
      </View>
    </CopilotKitProvider>
  );
}
