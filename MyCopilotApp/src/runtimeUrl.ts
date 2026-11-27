import { Platform } from "react-native";
import type { Section } from "./harness/sections";

// From the quickstart (App.tsx). Every page imports this one constant in place of
// the docs' `const runtimeUrl = "http://localhost:8200/api/copilotkit";`
// ("See the quickstart for emulator and device hosts.").
const host =
  Platform.OS === "android" ? "http://10.0.2.2:8200" : "http://localhost:8200";

// TEST HARNESS (not from the docs): the menu's "LangGraph TS base" switch.
// The LangGraph TypeScript runtime serves two paths: /api/copilotkit, where
// `default` is the prebuilt createAgent graph, and /api/copilotkit-custom,
// where `default` is the custom chat_node graph. Other backends serve only
// /api/copilotkit. `runtimeUrl` is a live binding: pages read it when they
// mount, so a page opened after the switch uses the new path.
export type RuntimeBase = "prebuilt" | "custom";

//
// TEST HARNESS: the docs section of the open page is appended
// (/api/copilotkit/<section>, see src/harness/sections.ts), so each backend
// runtime can route a section with backend tools to its own agent.
let base: RuntimeBase = "prebuilt";
let section: Section = "quickstart";

const build = () =>
  `${host}/api/${base === "custom" ? "copilotkit-custom" : "copilotkit"}/${section}`;

export let runtimeUrl = build();

export function setRuntimeBase(next: RuntimeBase) {
  base = next;
  runtimeUrl = build();
}

export function setRuntimeSection(next: Section) {
  section = next;
  runtimeUrl = build();
}
