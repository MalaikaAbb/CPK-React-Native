// TEST HARNESS (not from the docs). A menu of every docs page; each entry mounts
// one page, which brings its own CopilotKitProvider, so pages never share
// messages, tools, renderers or agent state. Going back unmounts the page.
import { useEffect, useState, type ComponentType } from "react";
import {
  BackHandler,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";

import QuickstartApp from "./src/quickstart/QuickstartApp";
import ComposeStageApp from "./src/quickstart/ComposeStageApp";
import ToolHooksApp from "./src/quickstart/ToolHooksApp";
import ProviderOptionsApp from "./src/quickstart/ProviderOptionsApp";
import GenUIChatApp from "./src/genui/GenUIChatApp";
import GenUIHomeApp from "./src/genui/GenUIHomeApp";
import DropInApp from "./src/prebuilt/DropInApp";
import StyledChatApp from "./src/prebuilt/StyledChatApp";
import BottomSheetApp from "./src/prebuilt/BottomSheetApp";
import PopupApp from "./src/prebuilt/PopupApp";
import SidebarApp from "./src/prebuilt/SidebarApp";
import MarkdownApp from "./src/markdown/MarkdownApp";
import HeadlessApp from "./src/headless/HeadlessApp";
import AttachmentsApp from "./src/attachments/AttachmentsApp";
import FrontendToolsApp from "./src/frontend-tools/FrontendToolsApp";
import ToolBasedApp from "./src/tool-based/ToolBasedApp";
import ToolRenderingApp from "./src/tool-rendering/ToolRenderingApp";
import SurfacesApp from "./src/genui-components/surfaces/SurfacesApp";
import CatalogsApp from "./src/genui-components/catalogs/CatalogsApp";
import StateAndActionsApp from "./src/genui-components/state-and-actions/StateAndActionsApp";
import TransportsApp from "./src/genui-components/transports/TransportsApp";
import SharedStateApp from "./src/shared-state/SharedStateApp";
import RenderingInAppApp from "./src/rendering-in-app/RenderingInAppApp";
import AgentReadonlyApp from "./src/agent-readonly/AgentReadonlyApp";
import AgentAppContextApp from "./src/agent-app-context/AgentAppContextApp";
import HitlApp from "./src/hitl/HitlApp";
import InterruptApp from "./src/interrupt/InterruptApp";
import GovernedApp from "./src/governed/GovernedApp";
import StrandsInterruptApp from "./src/strands-interrupt/StrandsInterruptApp";
import MastraStateRenderingApp from "./src/mastra/StateRenderingApp";
import MastraSharedStateApp from "./src/mastra/SharedStateApp";
import MastraStreamingApp from "./src/mastra/StreamingApp";
import MastraAgentReadonlyApp from "./src/mastra/AgentReadonlyApp";
import MastraHeadlessInterruptApp from "./src/mastra/HeadlessInterruptApp";
import MastraAccessRequestApp from "./src/mastra/AccessRequestApp";
import MastraApprovalPanelsApp from "./src/mastra/ApprovalPanels";
import AG2FavoritesApprovalApp from "./src/ag2/FavoritesApproval";
import MSMeetingChatApp from "./src/ms-agent-harness/MeetingChatApp";
import BuiltInModelSelectionApp from "./src/built-in-agent/ModelSelectionApp";
import MSAgentMeetingChatApp from "./src/ms-agent/MeetingChatApp";
import { setRuntimeBase, setRuntimeSection, type RuntimeBase } from "./src/runtimeUrl";
import { sectionForPage } from "./src/harness/sections";
import { COMMON_PAGE_IDS, FRAMEWORKS, type Framework } from "./src/harness/frameworks";

type Page = { id: string; title: string; component: ComponentType };
type Section = { title: string; pages: Page[] };

const SECTIONS: Section[] = [
  {
    title: "Quickstart",
    pages: [
      { id: "qs-chat", title: "1.1 Quickstart chat (headless)", component: QuickstartApp },
      { id: "qs-provider", title: "1.2 Provider options (headers / properties)", component: ProviderOptionsApp },
      { id: "qs-compose", title: "1.3 Frontend tool: composeStage", component: ComposeStageApp },
      { id: "qs-hooks", title: "1.4 useFrontendTool render + useRenderTool", component: ToolHooksApp },
      { id: "qs-genui-chat", title: "1.5 Generative UI: chat + named area", component: GenUIChatApp },
      { id: "qs-genui-home", title: "1.6 Generative UI: home screen (no chat)", component: GenUIHomeApp },
    ],
  },
  {
    title: "Prebuilt components",
    pages: [
      { id: "pb-dropin", title: "2.1 Drop-in CopilotChat", component: DropInApp },
      { id: "pb-styled", title: "2.2 CopilotChat style props", component: StyledChatApp },
      { id: "pb-sheet", title: "2.3 CopilotModal bottom sheet", component: BottomSheetApp },
      { id: "pb-popup", title: "2.4 CopilotPopup + own chat", component: PopupApp },
      { id: "pb-sidebar", title: "2.5 CopilotSidebar + own chat", component: SidebarApp },
    ],
  },
  {
    title: "Custom look and feel",
    pages: [
      { id: "laf-md", title: "3.1 Markdown (AssistantBubble / AssistantMessage)", component: MarkdownApp },
      { id: "laf-headless", title: "3.2 Headless UI (complete chat)", component: HeadlessApp },
    ],
  },
  {
    title: "Multimodal attachments",
    pages: [{ id: "att", title: "4.1 Attachments (6 variants)", component: AttachmentsApp }],
  },
  {
    title: "Frontend tools",
    pages: [{ id: "ft", title: "5.1 filter_tasks + add_task", component: FrontendToolsApp }],
  },
  {
    title: "Generative UI",
    pages: [
      { id: "gu-tool-based", title: "6.1 Components as tools (bar chart)", component: ToolBasedApp },
      { id: "gu-rendering", title: "6.2 Tool call rendering (catch-all + weather)", component: ToolRenderingApp },
      { id: "gu-surfaces", title: "6.3 Components: surfaces (named targets)", component: SurfacesApp },
      { id: "gu-catalogs", title: "6.4 Components: catalogs (shopUI)", component: CatalogsApp },
      { id: "gu-state-actions", title: "6.5 Components: state and actions (cart)", component: StateAndActionsApp },
      { id: "gu-transports", title: "6.6 Components: transports (tool / agentIds)", component: TransportsApp },
    ],
  },
  {
    title: "Shared state",
    pages: [
      { id: "ss", title: "7.1 Shared state (NotesCard + language)", component: SharedStateApp },
      { id: "ss-app", title: "7.2 Render agent state in your app (TaskBoard)", component: RenderingInAppApp },
      { id: "ss-ro", title: "7.3 Agent read-only context (ProfileScreen)", component: AgentReadonlyApp },
      { id: "ss-app-ctx", title: "7.4 Agent app context (colleagues; prebuilt / custom graph)", component: AgentAppContextApp },
    ],
  },
  {
    title: "Human in the loop",
    pages: [
      { id: "hitl", title: "8.1 useHumanInTheLoop (schedule_meeting)", component: HitlApp },
      { id: "hitl-int", title: "8.2 useInterrupt (headless panel)", component: InterruptApp },
      { id: "hitl-gov", title: "8.3 Governed action approval", component: GovernedApp },
      { id: "hitl-strands-int", title: "8.4 useInterrupt in chat (gen-ui-interrupt)", component: StrandsInterruptApp },
    ],
  },
  {
    title: "Agent routes (Mastra ids, shared by other backends)",
    pages: [
      { id: "m-state-rendering", title: "9.1 State rendering (ResearchProgress)", component: MastraStateRenderingApp },
      { id: "m-shared-state", title: "9.2 Shared state (NotesCard + language)", component: MastraSharedStateApp },
      { id: "m-streaming", title: "9.3 State streaming (DocumentView)", component: MastraStreamingApp },
      { id: "m-readonly", title: "9.4 Read-only context (colleagues agent)", component: MastraAgentReadonlyApp },
      { id: "m-headless-int", title: "9.5 Headless interrupt panel (interrupt-headless)", component: MastraHeadlessInterruptApp },
      { id: "m-int-handler", title: "9.6 useInterrupt handler (request access)", component: MastraAccessRequestApp },
      { id: "m-int-panels", title: "9.7 Approve/Cancel + multi panels (interruptAgent)", component: MastraApprovalPanelsApp },
    ],
  },
  {
    title: "AG2 backend only",
    pages: [
      { id: "ag2-favorites", title: "10.1 Tool-call approval interrupt (save_favorite_city)", component: AG2FavoritesApprovalApp },
    ],
  },
  {
    title: "MS Agent Harness (.NET), Claude Agent SDK and Pydantic AI backends",
    pages: [
      { id: "ms-meeting", title: "11.1 schedule_meeting picker (useInterrupt page)", component: MSMeetingChatApp },
    ],
  },
  {
    title: "Built-in agent backend only",
    pages: [
      { id: "bia-model", title: "12.1 Model selection (OpenAI / Anthropic / Gemini)", component: BuiltInModelSelectionApp },
    ],
  },
  {
    title: "MS Agent Framework (Python / .NET) backends only",
    pages: [
      { id: "msa-meeting", title: "13.1 schedule_meeting picker (useInterrupt page, gen-ui-interrupt)", component: MSAgentMeetingChatApp },
    ],
  },
];

const PAGES = SECTIONS.flatMap((s) => s.pages);
const PAGE_IDS = new Set(PAGES.map((p) => p.id));

// Navigation: home (framework cards) -> one framework's pages -> a page.
// "All pages" is a pseudo-framework that lists every section unfiltered.
const ALL_PAGES_ID = "__all__";

type ListedPage = Page & { note?: string };
type ListedSection = { title: string; pages: ListedPage[] };

// Which frameworks list a page (shown under each page in "All pages").
const USED_BY = new Map<string, string[]>();
for (const f of FRAMEWORKS) {
  for (const p of f.pages) {
    USED_BY.set(p.id, [...(USED_BY.get(p.id) ?? []), frameworkLabel(f)]);
  }
}

function frameworkLabel(f: Framework) {
  return `${f.name} (${f.language})`;
}

// The framework's pages, grouped under the original section titles and kept
// in menu order. The common 1.x-3.x pages come first for every framework.
function sectionsFor(framework: Framework | null): ListedSection[] {
  if (!framework) {
    return SECTIONS.map((s) => ({
      title: s.title,
      pages: s.pages.map((p) => {
        const usedBy = USED_BY.get(p.id);
        return { ...p, note: COMMON_PAGE_IDS.includes(p.id) ? "Every backend" : usedBy?.join(", ") };
      }),
    }));
  }
  const notes = new Map(framework.pages.map((p) => [p.id, p.note]));
  const wanted = new Set([...COMMON_PAGE_IDS, ...framework.pages.map((p) => p.id)]);
  return SECTIONS.map((s) => ({
    title: s.title,
    pages: s.pages.filter((p) => wanted.has(p.id)).map((p) => ({ ...p, note: notes.get(p.id) })),
  })).filter((s) => s.pages.length > 0);
}

function PageRow({ page, onPress }: { page: ListedPage; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={{ padding: 12, marginBottom: 6, borderRadius: 10, backgroundColor: "#f4f4f5" }}
    >
      <Text>{page.title}</Text>
      {page.note ? <Text style={{ color: "#71717a", fontSize: 12, marginTop: 2 }}>{page.note}</Text> : null}
    </Pressable>
  );
}

function BaseGraphSwitch({ value, onChange }: { value: RuntimeBase; onChange: (b: RuntimeBase) => void }) {
  return (
    <View style={{ marginBottom: 16, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: "#e4e4e7", gap: 8 }}>
      <Text style={{ fontWeight: "600" }}>Base graph for "default"</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {(
          [
            { base: "prebuilt", label: "Prebuilt (createAgent)" },
            { base: "custom", label: "Custom graph (chat_node)" },
          ] as const
        ).map((o) => {
          const selected = value === o.base;
          return (
            <Pressable
              key={o.base}
              onPress={() => onChange(o.base)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              style={{
                paddingVertical: 6,
                paddingHorizontal: 12,
                borderRadius: 999,
                backgroundColor: selected ? "#4f46e5" : "#f4f4f5",
              }}
            >
              <Text style={{ color: selected ? "#fff" : "#18181b" }}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={{ color: "#71717a", fontSize: 12 }}>
        "Custom graph" uses /api/copilotkit-custom, which only this runtime serves. Opening another framework resets it to "Prebuilt".
      </Text>
    </View>
  );
}

function Header({ title, backLabel, onBack }: { title: string; backLabel: string; onBack: () => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", borderBottomWidth: 1, borderColor: "#e4e4e7" }}>
      <Pressable onPress={onBack} style={{ padding: 12 }} accessibilityRole="button">
        <Text style={{ color: "#4f46e5", fontWeight: "600" }}>‹ {backLabel}</Text>
      </Pressable>
      <Text style={{ flex: 1, fontWeight: "600", paddingRight: 12 }} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

// The app draws edge-to-edge (android/gradle.properties: edgeToEdgeEnabled),
// so StatusBar.currentHeight can be smaller than the real status bar + camera
// cutout. The safe-area insets give the actual top inset on every device.
export default function App() {
  return (
    <SafeAreaProvider>
      <Menu />
    </SafeAreaProvider>
  );
}

function Menu() {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, Platform.OS === "android" ? StatusBar.currentHeight ?? 0 : 0);
  const [frameworkId, setFrameworkId] = useState<string | null>(null);
  const [pageId, setPageId] = useState<string | null>(null);
  const framework = FRAMEWORKS.find((f) => f.id === frameworkId) ?? null;
  const page = PAGES.find((p) => p.id === pageId);

  // LangGraph TS base switch (see src/runtimeUrl.ts). Pages read the URL when
  // they mount, so the choice applies to the next page opened.
  const [runtimeBase, setRuntimeBaseState] = useState<RuntimeBase>("prebuilt");
  const chooseBase = (base: RuntimeBase) => {
    setRuntimeBase(base);
    setRuntimeBaseState(base);
  };

  // Section routing (see src/harness/sections.ts): set before the page mounts,
  // since pages read runtimeUrl when they mount.
  const openPage = (id: string) => {
    setRuntimeSection(sectionForPage(id));
    setPageId(id);
  };

  const openFramework = (id: string) => {
    // The custom path exists only on the LangGraph TS runtime.
    if (id !== "langgraph-typescript") chooseBase("prebuilt");
    setFrameworkId(id);
  };

  // Android hardware back: page -> framework -> home.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (pageId !== null) {
        setPageId(null);
        return true;
      }
      if (frameworkId !== null) {
        setFrameworkId(null);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [pageId, frameworkId]);

  const listTitle =
    frameworkId === ALL_PAGES_ID ? "All pages" : framework ? frameworkLabel(framework) : "";

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#fff" }}>
      <StatusBar barStyle="dark-content" />
      {page ? (
        <View style={{ flex: 1, paddingTop: topInset }}>
          <Header title={page.title} backLabel={listTitle || "Menu"} onBack={() => setPageId(null)} />
          <View style={{ flex: 1 }}>
            <page.component key={page.id} />
          </View>
        </View>
      ) : frameworkId !== null ? (
        <View style={{ flex: 1, paddingTop: topInset }}>
          <Header title={listTitle} backLabel="Frameworks" onBack={() => setFrameworkId(null)} />
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
            {framework ? (
              <Text style={{ color: "#71717a", marginBottom: 12 }}>
                {framework.runText ??
                  `Run backends/${framework.folder} (see backends/README.md), then open a page.`}
                {framework.hint ? ` ${framework.hint}` : ""}
              </Text>
            ) : (
              <Text style={{ color: "#71717a", marginBottom: 12 }}>
                Every page, with the frameworks it was integrated for.
              </Text>
            )}
            {framework?.id === "langgraph-typescript" ? (
              <BaseGraphSwitch value={runtimeBase} onChange={chooseBase} />
            ) : null}
            {sectionsFor(framework).map((section) => (
              <View key={section.title} style={{ marginBottom: 16 }}>
                <Text style={{ fontSize: 13, fontWeight: "700", color: "#71717a", marginBottom: 6 }}>
                  {section.title.toUpperCase()}
                </Text>
                {section.pages.map((p) => (
                  <PageRow key={p.id} page={p} onPress={() => openPage(p.id)} />
                ))}
              </View>
            ))}
          </ScrollView>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingTop: topInset + 8, paddingHorizontal: 16, paddingBottom: 32 }}>
          <Text style={{ fontSize: 22, fontWeight: "700", marginBottom: 4 }}>CopilotKit RN test harness</Text>
          <Text style={{ color: "#71717a", marginBottom: 12 }}>
            Pick the backend you are running. Each page has its own provider and a fresh conversation. See README.md for test prompts.
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
            {FRAMEWORKS.map((f) => {
              const count = f.pages.filter((p) => PAGE_IDS.has(p.id)).length;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => openFramework(f.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${frameworkLabel(f)}, ${count} framework pages`}
                  style={{
                    width: "48.5%",
                    padding: 12,
                    marginBottom: 10,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: "#e4e4e7",
                    backgroundColor: "#fafafa",
                    gap: 4,
                  }}
                >
                  <Text style={{ fontWeight: "700" }}>{f.name}</Text>
                  <Text style={{ color: "#4f46e5", fontSize: 12, fontWeight: "600" }}>{f.language}</Text>
                  <Text style={{ color: "#71717a", fontSize: 12 }}>
                    {count} framework page{count === 1 ? "" : "s"} + chat pages
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={() => openFramework(ALL_PAGES_ID)}
            accessibilityRole="button"
            style={{ padding: 12, marginTop: 6, borderRadius: 12, backgroundColor: "#f4f4f5" }}
          >
            <Text style={{ fontWeight: "700" }}>All pages</Text>
            <Text style={{ color: "#71717a", fontSize: 12 }}>Every page, unfiltered</Text>
          </Pressable>
        </ScrollView>
      )}
    </GestureHandlerRootView>
  );
}
