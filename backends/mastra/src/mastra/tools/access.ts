// HARNESS BACKEND (not in the docs). /react-native/mastra/human-in-the-loop/useInterrupt
// "Preprocess with `handler`" shows only the frontend; the docs give no agent
// that interrupts with an `accessDepartment`. This suspend() tool follows the
// docs' schedule_meeting pattern (return suspend(...) directly; suspend and
// resumeData live on executionContext.agent), and resumes with the frontend's
// `{ code }` answer: AUTH_BY_DEPARTMENT | REQUEST_AUTH | CANCEL.
import { createTool } from "@mastra/core/tools";
import { z } from "zod";

export const requestAccessTool = createTool({
  id: "request_access",
  description:
    "Ask for access to a department's restricted resource. Pauses until the " +
    "app approves it automatically, the user requests authorization, or the " +
    "user cancels. Call this whenever the user asks to access, open or view " +
    "something that belongs to a department.",
  inputSchema: z.object({
    accessDepartment: z
      .string()
      .describe("The department that owns the resource, e.g. 'engineering' or 'finance'."),
    resource: z.string().describe("What the user wants to access."),
  }),
  suspendSchema: z.object({
    accessDepartment: z.string(),
    resource: z.string(),
  }),
  resumeSchema: z.object({
    code: z.enum(["AUTH_BY_DEPARTMENT", "REQUEST_AUTH", "CANCEL"]).optional(),
  }),
  execute: async (inputData, executionContext) => {
    const { suspend, resumeData } = executionContext?.agent ?? {};

    if (resumeData) {
      switch (resumeData.code) {
        case "AUTH_BY_DEPARTMENT":
          return `Access to ${inputData.resource} granted automatically: the user is in ${inputData.accessDepartment}.`;
        case "REQUEST_AUTH":
          return `An authorization request for ${inputData.resource} was sent to ${inputData.accessDepartment}.`;
        default:
          return `The user cancelled. No access to ${inputData.resource} was requested.`;
      }
    }

    return suspend?.({
      accessDepartment: inputData.accessDepartment,
      resource: inputData.resource,
    });
  },
});
