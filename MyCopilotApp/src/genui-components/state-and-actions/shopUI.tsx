// Docs: /<framework>/generative-ui/components/state-and-actions (React Native
// tabs). The docs show this page's src/shopUI.tsx in two parts, "Show live app
// state" (state + bind) and "Run your code on a click" (functions + events);
// here they are one catalog. ProductCard is the docs' "In the component, the
// event is a typed prop" snippet; CheckoutForm is "Keep what the user types".
// The onChoose event is "Send a click to the agent".
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { z } from "zod";
import {
  createGenerativeUI,
  type GenerativeUIComponentProps,
} from "@copilotkit/react-native/generative-ui";

function ProductCard({ productId, name, onAddToCart }: GenerativeUIComponentProps<typeof shopUI, "ProductCard">) {
  const [error, setError] = useState<string>();
  return (
    <View>
      <Text>{name}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={async () => {
          const result = await onAddToCart?.({ productId });
          if (result) setError(result.ok ? undefined : result.error.message);
        }}
      >
        <Text>Add to cart</Text>
      </Pressable>
      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
    </View>
  );
}

function CheckoutForm({ email, setEmail }: GenerativeUIComponentProps<typeof shopUI, "CheckoutForm">) {
  return <TextInput value={email ?? ""} onChangeText={setEmail} keyboardType="email-address" />;
}

// CUSTOM COMPONENT (not in the docs): the docs' onChoose event has no
// component; this one gives it a button per plan.
function PlanPicker({ plans, onChoose }: GenerativeUIComponentProps<typeof shopUI, "PlanPicker">) {
  return (
    <View>
      {plans.map((plan) => (
        <Pressable key={plan} accessibilityRole="button" onPress={() => void onChoose?.({ plan })}>
          <Text>{plan}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const cartSchema = z.object({
  items: z.array(z.object({ productId: z.string(), quantity: z.number() })),
});

export const shopUI = createGenerativeUI({
  id: "acme/shop@1",
  state: { cart: cartSchema },
  functions: {
    addToCart: {
      description: "Add a product to the cart",
      parameters: z.object({ productId: z.string(), quantity: z.number().default(1) }),
    },
  },
  components: {
    ProductCard: {
      component: ProductCard,
      props: z.object({ productId: z.string(), name: z.string(), inCart: z.number() }),
      bind: {
        inCart: (state, { productId }) =>
          state.cart.items.find((item) => item.productId === productId)?.quantity ?? 0,
      },
      events: { onAddToCart: {} },
    },
    CheckoutForm: {
      component: CheckoutForm,
      props: z.object({ email: z.string().optional() }),
      writable: ["email"],
    },
    PlanPicker: {
      component: PlanPicker,
      props: z.object({ plans: z.array(z.string()) }),
      events: {
        onChoose: {
          description: "The user picked a plan",
          parameters: z.object({ plan: z.string() }),
        },
      },
    },
  },
});
