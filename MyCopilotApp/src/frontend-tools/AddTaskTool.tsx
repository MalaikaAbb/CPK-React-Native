// Docs: /react-native/frontend-tools — "Handlers read the values from
// registration". The wrapper component and the values below are harness glue.
import { useState } from "react";
import { Button, Text, View } from "react-native";
import { useFrontendTool } from "@copilotkit/react-native/headless";
import { z } from "zod";

// DUMMY (not in the docs): "your own storage call".
const savedTasks: { listId: string; title: string }[] = [];
async function saveTask(listId: string, title: string) {
  savedTasks.push({ listId, title });
}

export function AddTaskTool() {
  // DUMMY (not in the docs): the list that is "open on screen".
  const [listId, setListId] = useState("list-A");
  const [, refresh] = useState(0);

  useFrontendTool(
    {
      name: "add_task",
      description: "Add a task to the list that is open on screen.",
      parameters: z.object({ title: z.string() }),
      handler: async ({ title }) => {
        await saveTask(listId, title); // your own storage call
        refresh((n) => n + 1);
        return { added: title, listId };
      },
    },
    [listId],
  );

  return (
    <View style={{ paddingHorizontal: 16, gap: 4 }}>
      <Text>Open list: {listId}</Text>
      <Button
        title="Switch list"
        onPress={() => setListId((id) => (id === "list-A" ? "list-B" : "list-A"))}
      />
      {savedTasks.map((t, i) => (
        <Text key={i}>• [{t.listId}] {t.title}</Text>
      ))}
    </View>
  );
}
