// Docs: /react-native/custom-look-and-feel/headless-ui — the complete ChatScreen,
// the useConfigureSuggestions snippet ("Configure them once, anywhere under the
// provider"), and "register a renderer for one of your agent's tools" (the
// get_weather card from the Tool Call Rendering page).
import {
  CopilotKitProvider,
  useConfigureSuggestions,
} from "@copilotkit/react-native/headless";
import { runtimeUrl } from "../runtimeUrl";
import { ChatScreen } from "./ChatScreen";
import { useWeatherCard } from "../tool-rendering/WeatherCard";

// Harness glue: a component under the provider that runs the snippets.
function HeadlessSetup() {
  useConfigureSuggestions({
    suggestions: [
      { title: "Plan my day", message: "Plan my day around my calendar." },
      { title: "What's due?", message: "Which tasks are due this week?" },
    ],
  });
  useWeatherCard();
  return null;
}

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <HeadlessSetup />
      <ChatScreen />
    </CopilotKitProvider>
  );
}
