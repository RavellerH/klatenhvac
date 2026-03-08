export type AgentStatus = "idle" | "running" | "completed" | "failed";

export type AgentTool =
  | "web_search"
  | "code_execution"
  | "file_read"
  | "file_write";

export interface AgentRun {
  id: string;
  agentId: string;
  startedAt: string;
  completedAt?: string;
  status: "running" | "completed" | "failed";
  output: string;
  inputTokens?: number;
  outputTokens?: number;
  error?: string;
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  model: string;
  tools: AgentTool[];
  status: AgentStatus;
  createdAt: string;
  updatedAt: string;
  runs: AgentRun[];
  totalRuns: number;
  successfulRuns: number;
}

export interface CreateAgentInput {
  name: string;
  description: string;
  systemPrompt: string;
  model: string;
  tools: AgentTool[];
}

export interface RunAgentInput {
  prompt: string;
}

export interface DashboardStats {
  totalAgents: number;
  runningAgents: number;
  completedRuns: number;
  failedRuns: number;
  totalRuns: number;
}
