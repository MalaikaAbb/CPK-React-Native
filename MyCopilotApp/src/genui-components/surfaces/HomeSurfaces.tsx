// Docs: /<framework>/generative-ui/components/surfaces — "Chat surfaces on
// React Native", src/HomeSurfaces.tsx. isChatSurface is the React Native
// guide's, already in src/genui/agentTurns.ts. As the docs say, this part only
// renders the surfaces; nothing on this page starts a run of the "home" agent
// (page 1.6 has the whole screen that does).
import { View } from "react-native";
import { useAgent } from "@copilotkit/react-native/headless";
import { GenerativeUIActivity } from "@copilotkit/react-native/generative-ui";
import { isChatSurface } from "../../genui/agentTurns";

export function HomeSurfaces() {
  const { agent } = useAgent({ agentId: "home" });
  // Every surface that renders here: aimed at the chat, and not deleted. Not only
  // the latest activity message, which can be a deleted surface or one aimed at a
  // page target, and render nothing.
  const surfaces = agent.messages.filter(isChatSurface);
  return (
    <View>
      {surfaces.map((message) => (
        <GenerativeUIActivity key={message.id} message={message} agent={agent} />
      ))}
    </View>
  );
}
