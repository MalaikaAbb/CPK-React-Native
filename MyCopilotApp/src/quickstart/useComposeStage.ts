// Docs: /react-native — "Frontend tools and generative UI"
import { Alert } from "react-native";
import { useFrontendTool } from "@copilotkit/react-native/headless";
import { z } from "zod";

export function useComposeStage() {
  useFrontendTool({
    name: "composeStage",
    description: "Render POI panels on the screen.",
    agentId: "default", // scope the tool to one agent
    parameters: z.object({
      mode: z.enum(["home", "nearby", "hotels"]),
      panels: z.array(
        z.object({ title: z.string(), body: z.string().optional() }),
      ),
    }),
    handler: async (args) => {
      // Runs on the device. Push args into your own state/reducer here.
      // HARNESS ADDITION (not in the docs): show that the handler ran.
      console.log("composeStage handler called", args);
      Alert.alert(
        "composeStage handler ran",
        `mode: ${args.mode}\npanels: ${args.panels.map((p) => p.title).join(", ") || "(none)"}`,
      );
      return "rendered";
    },
  });
}
