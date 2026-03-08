import Link from "next/link";
import { Agent } from "@/types/agent";
import AgentStatusBadge from "./AgentStatusBadge";

interface AgentCardProps {
  agent: Agent;
  onDelete: (id: string) => void;
}

export default function AgentCard({ agent, onDelete }: AgentCardProps) {
  const successRate =
    agent.totalRuns > 0
      ? Math.round((agent.successfulRuns / agent.totalRuns) * 100)
      : null;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 hover:border-brand-300 hover:shadow-sm transition-all group">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-slate-900 truncate">{agent.name}</h3>
          <p className="text-sm text-slate-500 mt-0.5 line-clamp-2">
            {agent.description || "No description"}
          </p>
        </div>
        <AgentStatusBadge status={agent.status} />
      </div>

      {/* Model + tools */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-xs font-medium">
          {agent.model}
        </span>
        {agent.tools.map((tool) => (
          <span
            key={tool}
            className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-xs"
          >
            {tool.replace("_", " ")}
          </span>
        ))}
      </div>

      {/* Stats */}
      <div className="flex items-center gap-4 text-xs text-slate-500 mb-4">
        <span>{agent.totalRuns} runs</span>
        {successRate !== null && (
          <span className="text-emerald-600 font-medium">
            {successRate}% success
          </span>
        )}
        <span className="ml-auto">
          {new Date(agent.createdAt).toLocaleDateString()}
        </span>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Link
          href={`/agents/${agent.id}`}
          className="flex-1 px-3 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg text-center hover:bg-brand-700 transition-colors"
        >
          Open
        </Link>
        <button
          onClick={() => onDelete(agent.id)}
          disabled={agent.status === "running"}
          className="px-3 py-2 border border-slate-200 text-slate-500 text-sm rounded-lg hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  );
}
