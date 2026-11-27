// Docs: /<framework>/generative-ui/components/state-and-actions. The provider
// is the catalogs page's App.tsx with this page's shopUI.
// Harness additions: the cart held in useState (the docs' `cart`), the cart
// line that shows it, and the chat (src/genui/ChatScreen.tsx).
import { useState } from "react";
import { Text, View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { GenerativeUIProvider } from "@copilotkit/react-native/generative-ui";
import { runtimeUrl } from "../../runtimeUrl";
import { ChatScreen } from "../../genui/ChatScreen";
import { shopUI } from "./shopUI";
import { CartActions, CartState, type Cart } from "./cart";

export default function App() {
  const [items, setItems] = useState<Cart["items"]>([]);
  const cart: Cart = {
    items,
    addItem: (productId, quantity) =>
      setItems((current) =>
        current.some((item) => item.productId === productId)
          ? current.map((item) =>
              item.productId === productId ? { ...item, quantity: item.quantity + quantity } : item,
            )
          : [...current, { productId, quantity }],
      ),
  };

  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <GenerativeUIProvider ui={shopUI}>
        <CartState cart={cart} />
        <CartActions cart={cart} />
        <View style={{ padding: 12, borderBottomWidth: 1, borderColor: "#e4e4e7" }}>
          <Text>
            Cart:{" "}
            {items.length === 0
              ? "empty"
              : items.map((item) => `${item.productId} × ${item.quantity}`).join(", ")}
          </Text>
        </View>
        <ChatScreen />
      </GenerativeUIProvider>
    </CopilotKitProvider>
  );
}
