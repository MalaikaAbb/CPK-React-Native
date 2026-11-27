// Docs: /react-native/ms-agent-python/human-in-the-loop/useInterrupt and
// /react-native/ms-agent-dotnet/human-in-the-loop/useInterrupt — "Provider
// setup" App.tsx. Only change: runtimeUrl comes from the harness's shared
// src/runtimeUrl.ts (emulator host) instead of the docs' localhost const.
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { MeetingChat } from "./MeetingChat";
import { runtimeUrl } from "../runtimeUrl";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <MeetingChat />
    </CopilotKitProvider>
  );
}
