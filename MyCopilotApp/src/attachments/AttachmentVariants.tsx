// Docs: /react-native/multimodal-attachments — each `attachments` snippet on the
// page, in its own component. <MessageList /> (custom) is added so replies show.
import { Alert, Pressable, Text, View } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import {
  CopilotChat,
  useAttachments,
  type NativeFileInput,
} from "@copilotkit/react-native";
import { Composer } from "./ChatScreen";
import { MessageList } from "./MessageList";

// Callout "expo-file-system 19 and later: pass your own reader".
const attachments = {
  enabled: true,
  onUpload: async (file: NativeFileInput) => ({
    type: "data" as const,
    value: await FileSystem.readAsStringAsync(file.uri, {
      encoding: FileSystem.EncodingType.Base64,
    }),
    mimeType: file.mimeType,
  }),
};

export function LegacyReaderChat() {
  return (
    <CopilotChat agentId="default" attachments={attachments}>
      <MessageList />
      <Composer />
    </CopilotChat>
  );
}

// "Configuration"
export function ConfiguredChat() {
  return (
    <CopilotChat
      attachments={{
        enabled: true,
        // Omit `accept` to allow all file types (default: "*/*").
        accept: "image/*,application/pdf",
        maxSize: 10 * 1024 * 1024, // 10MB (default: 20MB)
      }}
    >
      <MessageList />
      <Composer />
    </CopilotChat>
  );
}

// DUMMY VALUE (not in the docs): the custom upload snippet reads `currentUserId`.
const currentUserId = "demo-user-42";

// "Custom upload handler" (posts to the docs' placeholder URL, so it fails).
export function CustomUploadChat() {
  return (
    <CopilotChat
      attachments={{
        enabled: true,
        onUpload: async (file) => {
          const body = new FormData();
          // React Native's FormData takes a { uri, name, type } object for a file.
          body.append("file", { uri: file.uri, name: file.name, type: file.mimeType } as any);
          const res = await fetch("https://your-api.example.com/upload", { method: "POST", body });
          const { url } = await res.json();
          return {
            type: "url",
            value: url,
            mimeType: file.mimeType,
            metadata: { uploadedBy: currentUserId },
          };
        },
      }}
    >
      <MessageList />
      <Composer />
    </CopilotChat>
  );
}

// "Handling upload errors"
export function UploadErrorsChat() {
  return (
    <CopilotChat
      attachments={{
        enabled: true,
        accept: "image/*",
        maxSize: 5 * 1024 * 1024,
        onUploadFailed: (error) => {
          // error.reason: "file-too-large" | "invalid-type" | "upload-failed"
          // error.file: the NativeFileInput
          Alert.alert("Can't attach file", error.message);
        },
      }}
    >
      <MessageList />
      <Composer />
    </CopilotChat>
  );
}

// "Without CopilotChat". The hook call is from the docs; the view around it is
// a CUSTOM harness view that only picks files and lists them (the docs describe
// building and sending the message in prose, with no code).
export function UseAttachmentsDemo() {
  const { attachments, openPicker, consumeAttachments } = useAttachments({
    config: { enabled: true, accept: "image/*" },
  });

  return (
    <View style={{ padding: 16, gap: 12 }}>
      <Pressable onPress={openPicker}>
        <Text>Attach (image/*)</Text>
      </Pressable>
      {attachments.map((a) => (
        <Text key={a.id}>
          {a.filename} — {a.type} — {a.status}
        </Text>
      ))}
      <Pressable
        onPress={() => {
          const taken = consumeAttachments();
          Alert.alert("consumeAttachments()", `${taken.length} ready file(s) taken off the queue`);
        }}
      >
        <Text>consumeAttachments()</Text>
      </Pressable>
    </View>
  );
}
