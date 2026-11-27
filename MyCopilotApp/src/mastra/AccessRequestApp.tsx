// Harness page for the useInterrupt `handler` example (Mastra accessAgent).
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { runtimeUrl } from "../runtimeUrl";
import { AccessRequest } from "./AccessRequest";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <AccessRequest />
    </CopilotKitProvider>
  );
}
