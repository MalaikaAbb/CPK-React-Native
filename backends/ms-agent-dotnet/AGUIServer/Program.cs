// docs.copilotkit.ai/ms-agent-dotnet/quickstart (bring your own) — .NET tab.
// Model: gpt-5 instead of the docs' gpt-6-luna; the ConfigureOptions block that
// set ReasoningEffortLevel "none" removed (gpt-5 does not accept "none"). The
// same change is made in every docs snippet below.
//
// Plus, from the React Native .NET docs.
// HARNESS: one agent per docs section, each on its own MapAGUIServer path in
// this one app (no new port). runtime.ts maps each app section to its path.
// Nothing is merged into the quickstart agent on "/" any more, so no section's
// tools or instructions leak into another page.
//   quickstart (and every plain or
//   unimplemented section)                -> "/": the quickstart agent as written
//   generative-ui/tool-rendering          -> GetWeather + WeatherInfo, on
//                                            "/tool-rendering"
//   generative-ui/state-rendering and
//   shared-state                          -> MapContent + StateStreamingAgent
//                                            (read path only), on "/shared-state"
//   shared-state/agent-readonly and
//   agent-app-context                     -> InjectContextMiddleware and the
//                                            pages' instructions, on
//                                            "/agent-context"
//   shared-state/streaming                -> step_progress + MapCall, on
//                                            "/shared-state-streaming"
//   human-in-the-loop/useInterrupt        -> the docs' InterruptAgent
//                                            instructions, on "/interrupt"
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
// ---- state-rendering / shared-state: Turn the wrapper's JSON DataContent into a STATE_SNAPSHOT event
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

// ---- "/": the quickstart agent, as the docs write it.
// HARNESS: it serves the plain sections and every section this backend doesn't
// implement. No extra-section tools, middleware or instructions.
AIAgent agent = openAI.GetChatClient("gpt-5")
    .AsIChatClient().AsBuilder()
    .Build().AsAIAgent(
        name: "MyAgent",
        instructions: "You are a helpful assistant.");

app.MapAGUIServer("/", agent);

// ---- generative-ui/tool-rendering. HARNESS: the quickstart agent plus
// get_weather, on its own path.
AIAgent toolRenderingAgent = openAI.GetChatClient("gpt-5")
    .AsIChatClient().AsBuilder()
    .Build().AsAIAgent(
        name: "MyAgent",
        instructions: "You are a helpful assistant.",
        tools: [AIFunctionFactory.Create(ToolRendering.GetWeather, options: new() { Name = "get_weather" })]);

app.MapAGUIServer("/tool-rendering", toolRenderingAgent);

// ---- state-rendering / shared-state: wrap the agent so it reads the state the UI sent.
// HARNESS: the quickstart agent in StateStreamingAgent, on its own path. The
// MapContent option above is app-wide, but only this wrapper emits JSON DataContent.
AIAgent sharedStateAgent = new StateStreamingAgent(openAI.GetChatClient("gpt-5")
    .AsIChatClient().AsBuilder()
    .Build().AsAIAgent(
        name: "MyAgent",
        instructions: "You are a helpful assistant."));

app.MapAGUIServer("/shared-state", sharedStateAgent);

// ---- agent-readonly / agent-app-context: the pages' instructions (the
// quickstart's sentence plus the colleagues sentence).
// Wrap the agent with middleware to inject context
// HARNESS: on its own path, shared by both sections (same code on both pages).
AIAgent contextAgent = openAI.GetChatClient("gpt-5")
    .AsIChatClient().AsBuilder()
    .Build().AsAIAgent(
        name: "MyAgent",
        instructions: "You are a helpful assistant. Use the provided context about colleagues to answer questions.")
    .AsBuilder()
    .Use(runFunc: null, runStreamingFunc: InjectContextMiddleware)
    .Build();

app.MapAGUIServer("/agent-context", contextAgent);

// ---- shared-state/streaming (its own Program.cs in the docs; here on its own path)
// Define a tool the LLM may call to report its progress
[Description("Report current step progress.")]
static string StepProgress([Description("Steps completed so far")] string[] steps)
    => "Progress received.";

AITool stepProgress = AIFunctionFactory.Create(StepProgress, name: "step_progress");

var streamingAgent = openAI
    .GetChatClient("gpt-5")
    .AsIChatClient().AsBuilder()
    .Build()
    .AsAIAgent(
        name: "AGUIAssistant",
        instructions: "You are a helpful assistant that may call the 'step_progress' tool to report intermediate steps.",
        tools: [stepProgress]);

// Map the completed tool arguments to a shared-state snapshot
AGUIStreamOptions streamOptions = new AGUIStreamOptions()
    .MapCall("step_progress", call =>
    {
        if (call.Arguments?.TryGetValue("steps", out object? steps) is not true)
        {
            return [];
        }

        JsonElement snapshot = JsonSerializer.SerializeToElement(
            new { observed_steps = steps });
        return [new StateSnapshotEvent { Snapshot = snapshot }];
    });

app.MapAGUIServer("/shared-state-streaming", streamingAgent).WithMetadata(streamOptions);

// ---- human-in-the-loop/useInterrupt (agent/InterruptAgent.cs). As you chose:
// a plain agent from the quickstart's chat client, without the docs' undefined
// _openAiClient / AsLunaChatClient() / SharedStateAgent wrapper.
// No backend fallback tool is registered. If the frontend tool is
// missing, the demo should fail visibly instead of bypassing the
// picker with a server-side response.
var interruptAgent = openAI.GetChatClient("gpt-5")
    .AsIChatClient().AsBuilder()
    .Build().AsAIAgent(
        name: "InterruptAgent",
        instructions: @"You are a scheduling assistant. Whenever the user asks you to book a call
or schedule a meeting, you MUST call the `schedule_meeting` tool. Pass a short `topic`
describing the purpose and `attendee` describing who the meeting is with. After the tool
returns, confirm briefly whether the meeting was scheduled and at what time, or that the
user cancelled.",
        tools: []);

app.MapAGUIServer("/interrupt", interruptAgent);

app.Run("http://localhost:8000");

// ---- agent-readonly / agent-app-context: Middleware to inject useAgentContext context as a system message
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

// ---- tool-rendering (agent/Program.cs, SalesAgentFactory.GetWeather). Only this
// tool is taken. The static class wrapper is ours, and the docs' _logger line is
// left out (the logger belongs to the showcase factory).
static class ToolRendering
{
    [Description("Get the weather for a given location. Ensure location is fully spelled out.")]
    internal static WeatherInfo GetWeather([Description("The location to get the weather for")] string location)
    {
        return new()
        {
            City = location,
            Temperature = 20,
            Conditions = "sunny",
            Humidity = 50,
            WindSpeed = 10,
            FeelsLike = 25
        };
    }
}

// NOT FROM THE DOCS: the page never shows WeatherInfo. As you chose, a record
// with exactly the six properties GetWeather sets.
internal sealed record WeatherInfo
{
    public string City { get; init; } = "";
    public int Temperature { get; init; }
    public string Conditions { get; init; } = "";
    public int Humidity { get; init; }
    public int WindSpeed { get; init; }
    public int FeelsLike { get; init; }
}

// ---- state-rendering / shared-state (Program.cs excerpt). Read path only, as
// you chose: the docs elide "// ... run the inner agent and build the new state
// snapshot", so this runs the inner agent unchanged and yields the state the UI
// sent back as the snapshot. The agent itself never writes state.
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
