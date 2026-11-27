// docs.copilotkit.ai/ms-agent-harness-dotnet/quickstart (bring your own) — .NET tab.
// Model: gpt-5 instead of the docs' gpt-6-luna; the ConfigureOptions block that
// set ReasoningEffortLevel "none" removed (gpt-5 does not accept "none").
//
// Plus, from the React Native .NET docs (only what this project uses).
// HARNESS: one agent per docs section, each on its own MapAGUIServer path in
// this one app (no new port). runtime.ts maps each app section to its path.
// Nothing is merged into the quickstart agent on "/" any more, so no section's
// tools or instructions leak into another page.
//   quickstart (and every plain or
//   unimplemented section)          -> "/": the quickstart agent as written
//   generative-ui/tool-rendering    -> GetWeather tool (D5ParityAgents.cs), on
//                                      "/tool-rendering"
//   shared-state                    -> MapContent + StateStreamingAgent (read
//                                      path), on "/shared-state"
//   shared-state/agent-readonly and
//   agent-app-context               -> InjectContextMiddleware (same code on both
//                                      pages) + the colleagues instruction, on
//                                      "/agent-context"
//   human-in-the-loop/useInterrupt  -> one line of instructions for
//                                      schedule_meeting, on "/interrupt"
#pragma warning disable OPENAI001
using System.ComponentModel;
using System.Runtime.CompilerServices;
using System.Text;
using System.Text.Json;
using AGUI.Abstractions;
using AGUI.Server;
using Microsoft.Extensions.AI;
using Microsoft.Agents.AI;
using Microsoft.Agents.AI.Hosting.AGUI.AspNetCore;
using OpenAI;
using OpenAI.Chat;
using AIChatMessage = Microsoft.Extensions.AI.ChatMessage;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddAGUIServer();
// ---- shared-state: Turn the wrapper's JSON DataContent into a STATE_SNAPSHOT event
builder.Services.Configure<AGUIStreamOptions>(options => options.MapContent(content =>
{
    if (content is not DataContent { MediaType: "application/json" } data) return null;
    try
    {
        using var document = JsonDocument.Parse(data.Data);
        return [new StateSnapshotEvent { Snapshot = document.RootElement.Clone() }];
    }
    catch (JsonException)
    {
        return null;
    }
}));
var app = builder.Build();

var openAiApiKey = builder.Configuration["OPENAI_API_KEY"]
    ?? throw new InvalidOperationException("Set OPENAI_API_KEY");

var openAI = new OpenAIClient(openAiApiKey);
// HARNESS: the quickstart agent, as the docs write it, on "/". It serves the
// plain sections and every section this backend doesn't implement.
var baseAgent = openAI.GetChatClient("gpt-5")
    .AsIChatClient().AsBuilder()
    .Build().AsAIAgent(
        name: "MyAgent",
        instructions: "You are a helpful assistant.");

app.MapAGUIServer("/", baseAgent);

// HARNESS: each section below gets its own agent and path. Each one is the
// quickstart agent plus only that docs page's code.

// ---- tool-rendering: the backend must expose a tool named `get_weather`.
var toolRenderingAgent = openAI.GetChatClient("gpt-5")
    .AsIChatClient().AsBuilder()
    .Build().AsAIAgent(
        name: "MyAgent",
        instructions: "You are a helpful assistant.",
        tools: [AIFunctionFactory.Create(D5ParityAgents.GetWeather, name: "get_weather")]);

app.MapAGUIServer("/tool-rendering", toolRenderingAgent);

// ---- shared-state: wrap the agent so it reads the state the UI sent.
// (The MapContent option above is app-wide, but only this wrapper emits JSON
// DataContent.)
AIAgent sharedStateAgent = new StateStreamingAgent(openAI.GetChatClient("gpt-5")
    .AsIChatClient().AsBuilder()
    .Build().AsAIAgent(
        name: "MyAgent",
        instructions: "You are a helpful assistant."));

app.MapAGUIServer("/shared-state", sharedStateAgent);

// ---- agent-readonly: wrap the agent with middleware to inject context.
// ---- agent-app-context: the docs' agent adds the colleagues sentence.
// HARNESS: one path for both sections (same code on both pages).
AIAgent contextAgent = openAI.GetChatClient("gpt-5")
    .AsIChatClient().AsBuilder()
    .Build().AsAIAgent(
        name: "MyAgent",
        instructions: "You are a helpful assistant."
            + " Use the provided context about colleagues to answer questions.")
    .AsBuilder()
    .Use(runFunc: null, runStreamingFunc: InjectContextMiddleware)
    .Build();

app.MapAGUIServer("/agent-context", contextAgent);

// ---- useInterrupt: "The backend's only job is to tell the model to
// call `schedule_meeting` when the user wants to book a meeting."
// (The docs' SystemPrompt text is not shown; this line is ours.)
var interruptAgent = openAI.GetChatClient("gpt-5")
    .AsIChatClient().AsBuilder()
    .Build().AsAIAgent(
        name: "MyAgent",
        instructions: "You are a helpful assistant."
            + " When the user wants to book a meeting, call `schedule_meeting`.");

app.MapAGUIServer("/interrupt", interruptAgent);

app.Run("http://localhost:8000");

// ---- agent-readonly: Middleware to inject useAgentContext context as a system message
async IAsyncEnumerable<AgentResponseUpdate> InjectContextMiddleware(
    IEnumerable<AIChatMessage> messages,
    AgentSession? session,
    AgentRunOptions? options,
    AIAgent innerAgent,
    [EnumeratorCancellation] CancellationToken cancellationToken)
{
    // Recover the AG-UI request and inject its context if present
    if (options is ChatClientAgentRunOptions { ChatOptions: { } chatOptions } &&
        chatOptions.TryGetRunAgentInput(out RunAgentInput? input) &&
        input?.Context is { Count: > 0 } context)
    {
        var contextBuilder = new StringBuilder();
        contextBuilder.AppendLine("The following context from the user's application is available:");
        foreach (AGUIContext item in context)
        {
            contextBuilder.AppendLine($"- {item.Description}: {item.Value}");
        }

        var contextMessage = new AIChatMessage(
            ChatRole.System,
            [new TextContent(contextBuilder.ToString())]);

        messages = messages.Append(contextMessage);
    }

    await foreach (var update in innerAgent.RunStreamingAsync(messages, session, options, cancellationToken))
    {
        yield return update;
    }
}

// ---- tool-rendering (agent/D5ParityAgents.cs). The class wrapper is ours;
// the method is the docs', made internal so Program.cs can register it.
static class D5ParityAgents
{
    [Description("Get the current weather for a given location.")]
    internal static object GetWeather([Description("The city or region to describe.")] string location)
    {
        return new
        {
            city = location,
            temperature = 68,
            humidity = 55,
            wind_speed = 10,
            conditions = "Sunny",
        };
    }
}

// ---- shared-state (Program.cs excerpt). Read path only: the docs elide
// "// ... run the inner agent and build the new state snapshot", so this runs
// the inner agent unchanged and yields the state the UI sent back as the
// snapshot. The agent itself never writes state.
internal sealed class StateStreamingAgent : DelegatingAIAgent
{
    // Filled in for the elided "// ..." (constructor + serializer options).
    private readonly JsonSerializerOptions _jsonSerializerOptions = JsonSerializerOptions.Web;

    public StateStreamingAgent(AIAgent innerAgent) : base(innerAgent) { }

    protected override async IAsyncEnumerable<AgentResponseUpdate> RunCoreStreamingAsync(
        IEnumerable<AIChatMessage> messages,
        AgentSession? session = null,
        AgentRunOptions? options = null,
        [EnumeratorCancellation] CancellationToken cancellationToken = default)
    {
        // Recover the state sent in the AG-UI request
        JsonElement? currentState = null;
        if (options is ChatClientAgentRunOptions { ChatOptions: { } chatOptions } &&
            chatOptions.TryGetRunAgentInput(out RunAgentInput? input) &&
            input?.State is { ValueKind: JsonValueKind.Object } state)
        {
            currentState = state;
        }

        // ... run the inner agent and build the new state snapshot
        // (filled in: run the inner agent unchanged; the snapshot is the
        // state the UI sent, so it is skipped when there was none)
        await foreach (var update in InnerAgent.RunStreamingAsync(messages, session, options, cancellationToken))
        {
            yield return update;
        }
        if (currentState is not { } parsedStateSnapshot) yield break;

        byte[] stateBytes = JsonSerializer.SerializeToUtf8Bytes(
            parsedStateSnapshot,
            this._jsonSerializerOptions.GetTypeInfo(typeof(JsonElement)));

        // Emit state snapshot as DataContent
        yield return new AgentResponseUpdate
        {
            Contents = [new DataContent(stateBytes, "application/json")]
        };
    }
}
