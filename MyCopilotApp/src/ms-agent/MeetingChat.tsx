// Docs: /react-native/ms-agent-python/human-in-the-loop/useInterrupt and
// /react-native/ms-agent-dotnet/human-in-the-loop/useInterrupt — src/MeetingChat.tsx
// (the same code on both pages).
// HARNESS ROUTING (as you chose): the MS Agent backends serve the docs'
// scheduling agent on its own path, routed as "gen-ui-interrupt", so the only
// change is `<CopilotChat agentName="gen-ui-interrupt" />` instead of the
// docs' `<CopilotChat />`. The frontend tool is registered without an agentId,
// so it is available to that agent too.
import { Pressable, Text, View } from "react-native";
import { useHumanInTheLoop } from "@copilotkit/react-native/headless";
import { CopilotChat } from "@copilotkit/react-native/components";
import { z } from "zod";

export function MeetingChat() {
  useHumanInTheLoop({
    name: "schedule_meeting",
    description: "Ask the user to pick a meeting time.",
    parameters: z.object({ topic: z.string() }),
    render: ({ args, respond }) => (
      <View style={{ padding: 12, borderRadius: 12, backgroundColor: "#f4f4f8", gap: 8 }}>
        <Text style={{ fontWeight: "600" }}>Pick a time for {args.topic ?? "a call"}</Text>
        <Pressable disabled={!respond} onPress={() => respond?.({ chosen_time: "09:00" })}>
          <Text>Tomorrow at 09:00</Text>
        </Pressable>
        <Pressable disabled={!respond} onPress={() => respond?.({ cancelled: true })}>
          <Text>Cancel</Text>
        </Pressable>
      </View>
    ),
  });

  return <CopilotChat agentName="gen-ui-interrupt" />;
}
