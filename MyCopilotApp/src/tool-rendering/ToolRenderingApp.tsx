// Harness page: "Call useToolCallCards() once, in a component under
// CopilotKitProvider" + the get_weather renderer, drawn by the rendered chat.
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";
import { useToolCallCards } from "./ToolCallCard";
import { useWeatherCard } from "./WeatherCard";

// Harness glue: a component under the provider that calls the hooks.
function ToolRenderers() {
  useToolCallCards();
  useWeatherCard();
  return null;
}

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <ToolRenderers />
      <CopilotChat />
    </CopilotKitProvider>
  );
}
