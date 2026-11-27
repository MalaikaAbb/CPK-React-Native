// Docs: /<framework>/generative-ui/components/catalogs — "Then give it to the
// provider", App.tsx (React Native tab). The docs' runtimeUrl constant is the
// app's shared one (src/runtimeUrl.ts holds the same Platform.OS switch).
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { GenerativeUIProvider } from "@copilotkit/react-native/generative-ui";
import { runtimeUrl } from "../../runtimeUrl";
import { shopUI } from "./shopUI";
import { ShopScreen } from "./ShopScreen";
// "Combine catalogs" + "Export the catalog": logs appUI's A2UI catalog to the
// Metro console when the page loads.
import "./appUI";

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <GenerativeUIProvider ui={shopUI}>
        <ShopScreen />
      </GenerativeUIProvider>
    </CopilotKitProvider>
  );
}
