// TEST HARNESS (not from the docs): the docs' snippets use `Product` and a
// `products` list without defining them.
export type Product = { id: string; name: string; price: number; imageUrl: string };

export const products: Product[] = [
  { id: "p1", name: "Trail Runner", price: 89, imageUrl: "https://picsum.photos/seed/trail/320" },
  { id: "p2", name: "Road Racer", price: 120, imageUrl: "https://picsum.photos/seed/road/320" },
];
