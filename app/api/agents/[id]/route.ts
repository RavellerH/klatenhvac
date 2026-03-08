import { NextRequest, NextResponse } from "next/server";
import { getAgent, deleteAgent } from "@/lib/store";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const agent = getAgent(params.id);
  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }
  return NextResponse.json(agent);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const agent = getAgent(params.id);
  if (!agent) {
    return NextResponse.json({ error: "Agent not found" }, { status: 404 });
  }
  if (agent.status === "running") {
    return NextResponse.json(
      { error: "Cannot delete a running agent" },
      { status: 409 }
    );
  }
  deleteAgent(params.id);
  return NextResponse.json({ success: true });
}
