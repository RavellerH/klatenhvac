import { Agent, AgentRun, CreateAgentInput } from "@/types/agent";
import { v4 as uuidv4 } from "uuid";

// In-memory store persists during server process lifetime
const agents = new Map<string, Agent>();

function seedDefaultAgents() {
  const defaults: CreateAgentInput[] = [
    {
      name: "Research Assistant",
      description:
        "Conducts research and summarizes information on any topic.",
      systemPrompt:
        "You are a thorough research assistant. Gather relevant information, synthesize findings, and present clear, well-structured summaries. Always cite key points and highlight important insights.",
      model: "claude-opus-4-6",
      tools: ["web_search"],
    },
    {
      name: "Code Reviewer",
      description:
        "Reviews code for quality, security issues, and best practices.",
      systemPrompt:
        "You are an expert code reviewer. Analyze code for correctness, efficiency, security vulnerabilities, and adherence to best practices. Provide actionable feedback with specific examples.",
      model: "claude-opus-4-6",
      tools: ["code_execution"],
    },
    {
      name: "Data Analyst",
      description: "Analyzes data and generates insights from datasets.",
      systemPrompt:
        "You are a skilled data analyst. Examine data, identify patterns and trends, perform statistical analysis, and present findings in a clear, actionable format.",
      model: "claude-opus-4-6",
      tools: ["code_execution"],
    },
  ];

  for (const input of defaults) {
    const agent = createAgent(input);
    // Simulate some run history
    agents.set(agent.id, {
      ...agent,
      status: "idle",
      totalRuns: Math.floor(Math.random() * 10),
      successfulRuns: Math.floor(Math.random() * 8),
    });
  }
}

export function createAgent(input: CreateAgentInput): Agent {
  const now = new Date().toISOString();
  const agent: Agent = {
    id: uuidv4(),
    name: input.name,
    description: input.description,
    systemPrompt: input.systemPrompt,
    model: input.model,
    tools: input.tools,
    status: "idle",
    createdAt: now,
    updatedAt: now,
    runs: [],
    totalRuns: 0,
    successfulRuns: 0,
  };
  agents.set(agent.id, agent);
  return agent;
}

export function getAgent(id: string): Agent | undefined {
  return agents.get(id);
}

export function getAllAgents(): Agent[] {
  return Array.from(agents.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export function updateAgentStatus(
  id: string,
  status: Agent["status"]
): Agent | undefined {
  const agent = agents.get(id);
  if (!agent) return undefined;
  const updated = { ...agent, status, updatedAt: new Date().toISOString() };
  agents.set(id, updated);
  return updated;
}

export function addAgentRun(id: string, run: AgentRun): Agent | undefined {
  const agent = agents.get(id);
  if (!agent) return undefined;
  const updated: Agent = {
    ...agent,
    runs: [run, ...agent.runs].slice(0, 20), // keep last 20 runs
    totalRuns: agent.totalRuns + 1,
    successfulRuns:
      run.status === "completed"
        ? agent.successfulRuns + 1
        : agent.successfulRuns,
    status: run.status === "running" ? "running" : "idle",
    updatedAt: new Date().toISOString(),
  };
  agents.set(id, updated);
  return updated;
}

export function updateAgentRun(
  agentId: string,
  runId: string,
  updates: Partial<AgentRun>
): Agent | undefined {
  const agent = agents.get(agentId);
  if (!agent) return undefined;
  const runs = agent.runs.map((r) =>
    r.id === runId ? { ...r, ...updates } : r
  );
  const latestRun = runs[0];
  const updated: Agent = {
    ...agent,
    runs,
    status:
      latestRun?.status === "running"
        ? "running"
        : latestRun?.status === "failed"
          ? "failed"
          : "idle",
    successfulRuns:
      updates.status === "completed"
        ? agent.successfulRuns + 1
        : agent.successfulRuns,
    updatedAt: new Date().toISOString(),
  };
  agents.set(agentId, updated);
  return updated;
}

export function deleteAgent(id: string): boolean {
  return agents.delete(id);
}

export function getDashboardStats() {
  const allAgents = getAllAgents();
  const allRuns = allAgents.flatMap((a) => a.runs);
  return {
    totalAgents: allAgents.length,
    runningAgents: allAgents.filter((a) => a.status === "running").length,
    completedRuns: allRuns.filter((r) => r.status === "completed").length,
    failedRuns: allRuns.filter((r) => r.status === "failed").length,
    totalRuns: allRuns.length,
  };
}

// Seed on first import
if (agents.size === 0) {
  seedDefaultAgents();
}
