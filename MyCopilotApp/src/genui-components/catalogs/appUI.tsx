// Docs: /<framework>/generative-ui/components/catalogs — "Combine catalogs"
// and "Export the catalog for other A2UI tools" (React Native tabs). The
// imports, cartUI and Hero are not in the docs: the snippet uses them without
// defining them.
import { Text, View } from "react-native";
import { z } from "zod";
import { createGenerativeUI, exportA2UICatalog } from "@copilotkit/react-native/generative-ui";
import { shopUI } from "./shopUI";

// CUSTOM COMPONENT (not in the docs): the docs extend `cartUI` without defining it.
function CartLine({ name, quantity }: { name: string; quantity: number }) {
  return (
    <Text>
      {quantity} × {name}
    </Text>
  );
}

const cartUI = createGenerativeUI({
  id: "acme/cart@1",
  components: {
    CartLine: { component: CartLine, props: z.object({ name: z.string(), quantity: z.number() }) },
  },
});

// CUSTOM COMPONENT (not in the docs): the docs add `Hero` without defining it.
function Hero({ title }: { title: string }) {
  return (
    <View style={{ paddingVertical: 16 }}>
      <Text style={{ fontSize: 22, fontWeight: "700" }}>{title}</Text>
    </View>
  );
}

export const appUI = createGenerativeUI({
  id: "acme/app@1",
  extends: [shopUI, cartUI],
  components: { Hero: { component: Hero, props: z.object({ title: z.string() }) } },
});

const catalog = exportA2UICatalog(appUI, { title: "Acme app" });
console.log(JSON.stringify(catalog, null, 2));
