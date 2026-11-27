// Docs: /react-native/prebuilt-components — "Bottom sheet"
import { useRef } from "react";
import { Button } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import {
  CopilotModal,
  type CopilotModalRef,
} from "@copilotkit/react-native/components";
import { runtimeUrl } from "../runtimeUrl";

export default function App() {
  const modalRef = useRef<CopilotModalRef>(null);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <CopilotKitProvider runtimeUrl={runtimeUrl}>
        <Button title="Ask the assistant" onPress={() => modalRef.current?.open()} />
        <CopilotModal
          ref={modalRef}
          agentName="default"
          headerTitle="Assistant"
          snapPoints={["50%", "90%"]}
        />
      </CopilotKitProvider>
    </GestureHandlerRootView>
  );
}
