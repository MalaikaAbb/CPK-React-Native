// Docs: /react-native — "Render surfaces in your message list": the
// useAgentContext snippet, "in any component under the provider".
// The wrapper component is harness glue.
import { useAgentContext } from "@copilotkit/react-native/headless";

export function AccountsContext() {
  useAgentContext({
    description: "The user's accounts. Show only these, with these exact balances.",
    value: [
      { account: "Chequing", amount: 3482.1, currency: "USD" },
      { account: "Savings", amount: 6150, currency: "USD" },
    ],
  });
  return null;
}
