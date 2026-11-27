import { StyleSheet, Text, View } from "react-native";
import { z } from "zod";
import {
  createGenerativeUI,
  type GenerativeUIComponentProps,
} from "@copilotkit/react-native/generative-ui";

function Section({ title, children }: GenerativeUIComponentProps<typeof bankUI, "Section">) {
  return (
    <View style={styles.section}>
      {title ? <Text style={styles.sectionTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

function BalanceCard({ account, amount, currency }: GenerativeUIComponentProps<typeof bankUI, "BalanceCard">) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{account}</Text>
      <Text style={styles.amount}>
        {amount.toLocaleString("en-US", { style: "currency", currency })}
      </Text>
    </View>
  );
}

function InsightCard({ headline, detail }: GenerativeUIComponentProps<typeof bankUI, "InsightCard">) {
  return (
    <View style={styles.card}>
      <Text style={styles.headline}>{headline}</Text>
      {detail ? <Text style={styles.label}>{detail}</Text> : null}
    </View>
  );
}

export const bankUI = createGenerativeUI({
  id: "acme/bank@1",
  components: {
    Section: {
      component: Section,
      description: "A titled group of cards, stacked vertically. Put the ids of its cards in children.",
      props: z.object({ title: z.string().optional() }),
      slots: { children: "multiple" },
    },
    BalanceCard: {
      component: BalanceCard,
      description: "The balance of one account. Copy the values from the accounts in the context.",
      props: z.object({
        account: z.string(),
        amount: z.number(),
        // An enum, not any string: toLocaleString throws a RangeError on a
        // currency code that is not well formed, such as "dollars".
        currency: z.enum(["USD", "EUR", "GBP"]),
      }),
    },
    InsightCard: {
      component: InsightCard,
      description: "One short observation about the user's money, with an optional detail line.",
      props: z.object({ headline: z.string(), detail: z.string().optional() }),
    },
  },
});

const styles = StyleSheet.create({
  section: { marginVertical: 8 },
  sectionTitle: { fontSize: 17, fontWeight: "600" },
  // Margins rather than `gap`, which needs React Native 0.71.
  card: { marginTop: 8, padding: 12, borderRadius: 12, backgroundColor: "#f4f4f5" },
  label: { color: "#52525b" },
  amount: { fontSize: 22, fontWeight: "700" },
  headline: { fontWeight: "600" },
});
