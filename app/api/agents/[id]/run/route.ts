import { NextRequest } from "next/server";
import { getAgent, addAgentRun, updateAgentRun } from "@/lib/store";
import { getAnthropicClient } from "@/lib/anthropic";
import { v4 as uuidv4 } from "uuid";
import Anthropic from "@anthropic-ai/sdk";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const agent = getAgent(params.id);
  if (!agent) {
    return new Response(JSON.stringify({ error: "Agent not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (agent.status === "running") {
    return new Response(
      JSON.stringify({ error: "Agent is already running" }),
      { status: 409, headers: { "Content-Type": "application/json" } }
    );
  }

  let body: { prompt: string };
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid request body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!body.prompt?.trim()) {
    return new Response(JSON.stringify({ error: "Prompt is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const runId = uuidv4();
  const startedAt = new Date().toISOString();

  addAgentRun(params.id, {
    id: runId,
    agentId: params.id,
    startedAt,
    status: "running",
    output: "",
  });

  // Return a streaming SSE response
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function send(event: string, data: unknown) {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
        );
      }

      send("start", { runId, agentId: params.id, startedAt });

      try {
        const client = getAnthropicClient();

        // Build tools list based on agent config
        const tools: Anthropic.Tool[] = [];
        if (agent.tools.includes("web_search")) {
          tools.push({
            name: "web_search",
            description:
              "Search the web for current information on a topic. Returns relevant snippets and URLs.",
            input_schema: {
              type: "object" as const,
              properties: {
                query: {
                  type: "string",
                  description: "The search query",
                },
              },
              required: ["query"],
            },
          });
        }

        let fullOutput = "";
        let inputTokens = 0;
        let outputTokens = 0;

        const messages: Anthropic.MessageParam[] = [
          { role: "user", content: body.prompt.trim() },
        ];

        // Agentic loop with streaming
        while (true) {
          const apiStream = client.messages.stream({
            model: agent.model,
            max_tokens: 4096,
            system: agent.systemPrompt,
            messages,
            ...(tools.length > 0 ? { tools } : {}),
          });

          let chunkBuffer = "";
          for await (const event of apiStream) {
            if (
              event.type === "content_block_delta" &&
              event.delta.type === "text_delta"
            ) {
              chunkBuffer += event.delta.text;
              fullOutput += event.delta.text;
              // Send chunks in batches for efficiency
              if (chunkBuffer.length >= 20) {
                send("chunk", { text: chunkBuffer });
                chunkBuffer = "";
              }
            }
          }

          // Flush remaining buffer
          if (chunkBuffer.length > 0) {
            send("chunk", { text: chunkBuffer });
          }

          const finalMessage = await apiStream.finalMessage();
          inputTokens += finalMessage.usage.input_tokens;
          outputTokens += finalMessage.usage.output_tokens;

          // Handle tool use
          if (finalMessage.stop_reason === "tool_use") {
            const toolUseBlocks = finalMessage.content.filter(
              (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
            );

            messages.push({
              role: "assistant",
              content: finalMessage.content,
            });

            const toolResults: Anthropic.ToolResultBlockParam[] = [];
            for (const toolUse of toolUseBlocks) {
              // Simulate tool execution (real implementation would call actual services)
              let result = "";
              if (toolUse.name === "web_search") {
                const input = toolUse.input as { query: string };
                result = `[Simulated web search results for: "${input.query}"]\n\nThis is a demonstration environment. In production, this would return real search results from a web search API.`;
                fullOutput += `\n\n[Tool: web_search("${input.query}")]\n`;
                send("chunk", {
                  text: `\n\n[Tool: web_search("${input.query}")]\n`,
                });
              }

              toolResults.push({
                type: "tool_result",
                tool_use_id: toolUse.id,
                content: result,
              });
            }

            messages.push({ role: "user", content: toolResults });
            continue;
          }

          // Done
          break;
        }

        const completedAt = new Date().toISOString();
        updateAgentRun(params.id, runId, {
          status: "completed",
          completedAt,
          output: fullOutput,
          inputTokens,
          outputTokens,
        });

        send("done", {
          runId,
          status: "completed",
          completedAt,
          inputTokens,
          outputTokens,
        });
      } catch (error) {
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error occurred";
        const completedAt = new Date().toISOString();

        updateAgentRun(params.id, runId, {
          status: "failed",
          completedAt,
          error: errorMessage,
        });

        send("error", { runId, error: errorMessage, completedAt });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
