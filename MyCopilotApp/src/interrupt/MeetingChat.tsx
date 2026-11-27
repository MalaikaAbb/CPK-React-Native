// CUSTOM COMPONENT (not in the docs). The "Provider setup" snippet renders
// <MeetingChat /> without defining it. Here: the rendered CopilotChat with the
// headless interrupt panel above the composer, and a toggle between the single
// and multi-interrupt render.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { CopilotChat } from "@copilotkit/react-native/components";
import { ApprovalPanel, MultiApprovalPanel } from "./ApprovalPanel";

export function MeetingChat() {
  const [multi, setMulti] = useState(false);

  return (
    <View style={{ flex: 1 }}>
      <Pressable onPress={() => setMulti((m) => !m)} style={{ padding: 8 }}>
        <Text>Panel: {multi ? "MultiApprovalPanel" : "ApprovalPanel"} (tap to switch)</Text>
      </Pressable>
      {multi ? <MultiApprovalPanel key="multi" /> : <ApprovalPanel key="single" />}
      <CopilotChat />
    </View>
  );
}
