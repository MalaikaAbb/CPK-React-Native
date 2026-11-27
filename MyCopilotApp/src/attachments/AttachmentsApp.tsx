// Harness page: pick one attachments variant at a time (each remounts fresh).
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { CopilotKitProvider } from "@copilotkit/react-native/headless";
import { runtimeUrl } from "../runtimeUrl";
import { ChatScreen } from "./ChatScreen";
import {
  ConfiguredChat,
  CustomUploadChat,
  LegacyReaderChat,
  UploadErrorsChat,
  UseAttachmentsDemo,
} from "./AttachmentVariants";

const VARIANTS = {
  "Quick start": ChatScreen,
  "Legacy reader": LegacyReaderChat,
  "Configuration": ConfiguredChat,
  "Custom upload": CustomUploadChat,
  "Upload errors": UploadErrorsChat,
  "useAttachments": UseAttachmentsDemo,
} as const;

type VariantName = keyof typeof VARIANTS;

export default function App() {
  const [variant, setVariant] = useState<VariantName>("Quick start");
  const Variant = VARIANTS[variant];

  return (
    <CopilotKitProvider runtimeUrl={runtimeUrl}>
      <View style={{ flex: 1 }}>
        <ScrollView horizontal style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6, padding: 8 }}>
          {(Object.keys(VARIANTS) as VariantName[]).map((name) => (
            <Pressable
              key={name}
              onPress={() => setVariant(name)}
              style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 14, backgroundColor: variant === name ? "#4f46e5" : "#e4e4e7" }}
            >
              <Text style={{ color: variant === name ? "#fff" : "#111" }}>{name}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={{ flex: 1 }}>
          <Variant key={variant} />
        </View>
      </View>
    </CopilotKitProvider>
  );
}
