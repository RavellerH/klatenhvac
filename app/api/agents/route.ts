import { NextRequest, NextResponse } from "next/server";
import { createAgent, getAllAgents } from "@/lib/store";
import { CreateAgentInput } from "@/types/agent";

export async function GET() {
  const agents = getAllAgents();
  return NextResponse.json(agents);
}

export async function POST(request: NextRequest) {
  try {
    const body: CreateAgentInput = await request.json();

    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }
    if (!body.systemPrompt?.trim()) {
      return NextResponse.json(
        { error: "System prompt is required" },
        { status: 400 }
      );
    }

    const agent = createAgent({
      name: body.name.trim(),
      description: body.description?.trim() ?? "",
      systemPrompt: body.systemPrompt.trim(),
      model: body.model || "claude-opus-4-6",
      tools: body.tools ?? [],
    });

    return NextResponse.json(agent, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}
