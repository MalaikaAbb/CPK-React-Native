// Docs: /<framework>/generative-ui/components/state-and-actions — CartState
// ("Then give the state its value from your app") and CartActions ("mount a
// handler"), React Native tabs. The Cart type is not in the docs: the snippets
// use it without defining it.
import { useGenerativeUIFunction, useGenerativeUIState } from "@copilotkit/react-native/generative-ui";
import { shopUI } from "./shopUI";

export type Cart = {
  items: { productId: string; quantity: number }[];
  addItem: (productId: string, quantity: number) => void;
};

export function CartState({ cart }: { cart: Cart }) {
  useGenerativeUIState(shopUI, "cart", { items: cart.items });
  return null;
}

export function CartActions({ cart }: { cart: Cart }) {
  useGenerativeUIFunction(shopUI, "addToCart", ({ productId, quantity }) => {
    cart.addItem(productId, quantity);
    return { added: productId };
  });
  return null;
}
