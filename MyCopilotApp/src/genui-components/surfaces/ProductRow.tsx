// CUSTOM COMPONENT (not in the docs): FeaturedProducts uses
// <ProductRow products={products} /> as the fallback without defining it.
import { Text, View } from "react-native";
import type { Product } from "./products";

export function ProductRow({ products }: { products: Product[] }) {
  return (
    <View style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderStyle: "dashed", borderColor: "#a1a1aa" }}>
      <Text style={{ fontWeight: "600", marginBottom: 4 }}>Featured products (your own row)</Text>
      {products.map((product) => (
        <Text key={product.id}>
          {product.name}: ${product.price}
        </Text>
      ))}
    </View>
  );
}
