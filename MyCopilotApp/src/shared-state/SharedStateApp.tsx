// Harness page: NotesCard (read + write) and the language snippet, next to the
// rendered chat (another consumer of the same "default" agent).
import { View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";
import { NotesCard } from "./NotesCard";
import { LanguageSwitcher } from "./LanguageSwitcher";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1 }}>
        <NotesCard />
        <LanguageSwitcher />
        <CopilotChat />
      </View>
    </CopilotKitProvider>
  );
}
