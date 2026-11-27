// Docs: /react-native/frontend-tools — App.tsx. Harness addition: <AddTaskTool />.
import { View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { TaskScreen } from "./TaskScreen";
import { AddTaskTool } from "./AddTaskTool";

// See the quickstart for emulator and device hosts.
import { runtimeUrl } from "../runtimeUrl";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1 }}>
        <TaskScreen />
        <AddTaskTool />
        <CopilotChat />
      </View>
    </CopilotKitProvider>
  );
}
