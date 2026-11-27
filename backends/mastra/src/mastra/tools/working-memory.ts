// DEFINED FOR THE HARNESS (not shown in the docs). The docs say only:
// "`writeNotesToWorkingMemory` is the demo's helper in
// `src/mastra/tools/working-memory.ts`", and that the write is best-effort.
// Merges `notes` into the calling agent's working memory for the run's thread.
export async function writeNotesToWorkingMemory(
  executionContext: any,
  notes: string[],
): Promise<void> {
  try {
    const { agentId, threadId, resourceId } = executionContext?.agent ?? {};
    const agent = executionContext?.mastra?.getAgentById?.(agentId);
    const memory = await agent?.getMemory?.();
    if (!memory || !threadId) return;

    const current = await memory.getWorkingMemory({ threadId, resourceId });
    let state: Record<string, unknown> = {};
    try {
      state = current ? JSON.parse(current) : {};
    } catch {
      state = {};
    }
    await memory.updateWorkingMemory({
      threadId,
      resourceId,
      workingMemory: JSON.stringify({ ...state, notes }),
    });
  } catch (error) {
    // Best-effort: the tool still returns the notes to the model.
    console.warn("writeNotesToWorkingMemory failed", error);
  }
}
