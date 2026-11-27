// Docs: /react-native — "Add the provider" App.tsx, rendering HomeScreen
// ("Render HomeScreen anywhere under GenerativeUIProvider, next to a component
// that calls useAgentContext with the accounts").
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { GenerativeUIProvider } from "@copilotkit/react-native/generative-ui";
import { runtimeUrl } from "../runtimeUrl";
import { bankUI } from "./bankUI";
import { HomeScreen } from "./HomeScreen";
import { AccountsContext } from "./AccountsContext";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <GenerativeUIProvider ui={bankUI}>
        <AccountsContext />
        <HomeScreen />
      </GenerativeUIProvider>
    </CopilotKitProvider>
  );
}
