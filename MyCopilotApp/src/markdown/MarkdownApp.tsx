import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { runtimeUrl } from "../runtimeUrl";
import { MarkdownChat } from "./MarkdownChat";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <MarkdownChat />
    </CopilotKitProvider>
  );
}
