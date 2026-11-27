import { BuiltInAgent } from "@copilotkit/runtime/v2";
import { serveSections, isPlain } from "./sections";
const plain = new BuiltInAgent({ model: "openai:gpt-5", prompt: "plain" });
serveSections({
  port: 8299,
  agentsFor: (s) => (isPlain(s) ? { default: plain } : { default: new BuiltInAgent({ model: "openai:gpt-5", prompt: s }), [`only_${s.replace(/-/g, "_")}`]: plain }),
  extraBases: { "/api/copilotkit-custom": () => ({ custom: plain }) },
});
