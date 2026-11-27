// Docs: /<framework>/generative-ui/components/surfaces (React Native tabs):
// - "When a component fails": the provider with errorBoundary.
// - "Scroll to the surface": the ScrollView, its refs and onLayout handler, and
//   the "sidebar-notes" target with onGenerationStart.
// - "Add a page target" (FeaturedProducts), "One target for each item" (one
//   recommendations target per product) and "Chat surfaces on React Native"
//   (HomeSurfaces) inside that ScrollView, where the docs write {/* ... */}.
// Harness additions: the wrapper components, the layout, and the chat below
// (src/genui/ChatScreen.tsx) that sends the prompts.
import { useRef } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { GenerativeUIProvider, GenerativeUISurface } from "@copilotkit/react-native/generative-ui";
import { runtimeUrl } from "../../runtimeUrl";
import { shopUI } from "../catalogs/shopUI";
import { ChatScreen } from "../../genui/ChatScreen";
import { FeaturedProducts } from "./FeaturedProducts";
import { HomeSurfaces } from "./HomeSurfaces";
import { products } from "./products";

function ShopScroll() {
  const scrollRef = useRef<ScrollView>(null);
  const notesY = useRef<number | undefined>(undefined);
  // Until this time, a new position of the target scrolls to it again.
  const followUntil = useRef(0);

  const scrollToNotes = () => {
    followUntil.current = Date.now() + 1000;
    // Undefined before the first layout: onLayout scrolls then.
    if (notesY.current !== undefined) {
      scrollRef.current?.scrollTo({ y: notesY.current, animated: true });
    }
  };

  return (
    <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 12 }}>
      <FeaturedProducts products={products} />
      {products.map((product) => (
        <GenerativeUISurface
          key={product.id}
          id={`recommendations-${product.id}`}
          description={`The "You might also like" row under ${product.name}. Show related products here. Never include ${product.name} itself.`}
        />
      ))}
      <HomeSurfaces />
      {/* A direct child of the ScrollView, so its layout y is its offset in the content. */}
      <View
        onLayout={(event) => {
          const { y } = event.nativeEvent.layout;
          if (y === notesY.current) return; // same position: nothing to correct
          notesY.current = y;
          if (Date.now() < followUntil.current) {
            scrollRef.current?.scrollTo({ y, animated: true });
          }
        }}
      >
        <GenerativeUISurface id="sidebar-notes" onGenerationStart={scrollToNotes} />
      </View>
    </ScrollView>
  );
}

export default function App() {
  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <GenerativeUIProvider
        ui={shopUI}
        errorBoundary={{
          onError: (info) => console.warn(info.kind, info.surfaceId, info.error.message),
          fallback: ({ retry }) => (
            <Pressable onPress={retry}>
              <Text>Try again</Text>
            </Pressable>
          ),
        }}
      >
        <View style={{ flex: 1 }}>
          <ShopScroll />
        </View>
        <View style={{ flex: 1, borderTopWidth: 1, borderColor: "#e4e4e7" }}>
          <ChatScreen />
        </View>
      </GenerativeUIProvider>
    </CopilotKitProvider>
  );
}
