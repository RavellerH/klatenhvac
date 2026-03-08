import { getAllAgents, getDashboardStats } from "@/lib/store";
import Link from "next/link";
import StatCard from "@/components/StatCard";
import AgentStatusBadge from "@/components/AgentStatusBadge";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const stats = getDashboardStats();
  const agents = getAllAgents();
  const recentAgents = agents.slice(0, 5);
  const recentRuns = agents
    .flatMap((a) =>
      a.runs.map((r) => ({ ...r, agentName: a.name, agentId: a.id }))
    )
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())
    .slice(0, 8);

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">
          Monitor and manage your Claude AI agents
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          label="Total Agents"
          value={stats.totalAgents}
          color="blue"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2h-2" />
            </svg>
          }
        />
        <StatCard
          label="Running Now"
          value={stats.runningAgents}
          color="yellow"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          }
        />
        <StatCard
          label="Completed Runs"
          value={stats.completedRuns}
          color="green"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatCard
          label="Failed Runs"
          value={stats.failedRuns}
          color="red"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Agents Overview */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">Agents</h2>
            <Link
              href="/agents"
              className="text-sm text-brand-600 hover:text-brand-700 font-medium"
            >
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-50">
            {recentAgents.length === 0 ? (
              <div className="px-5 py-8 text-center text-slate-400 text-sm">
                No agents yet.{" "}
                <Link href="/agents" className="text-brand-600 hover:underline">
                  Create one
                </Link>
              </div>
            ) : (
              recentAgents.map((agent) => (
                <Link
                  key={agent.id}
                  href={`/agents/${agent.id}`}
                  className="flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-brand-100 flex items-center justify-center shrink-0">
                    <span className="text-brand-700 text-xs font-bold">
                      {agent.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {agent.name}
                    </p>
                    <p className="text-xs text-slate-500">{agent.totalRuns} runs</p>
                  </div>
                  <AgentStatusBadge status={agent.status} />
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="font-semibold text-slate-900">Recent Activity</h2>
          </div>
          <div className="divide-y divide-slate-50">
            {recentRuns.length === 0 ? (
              <div className="px-5 py-8 text-center text-slate-400 text-sm">
                No runs yet. Open an agent to run it.
              </div>
            ) : (
              recentRuns.map((run) => (
                <div key={run.id} className="flex items-start gap-3 px-5 py-3.5">
                  <div
                    className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                      run.status === "completed"
                        ? "bg-emerald-500"
                        : run.status === "failed"
                          ? "bg-red-500"
                          : "bg-blue-500 animate-pulse"
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-700">
                      <Link
                        href={`/agents/${run.agentId}`}
                        className="font-medium hover:text-brand-600"
                      >
                        {run.agentName}
                      </Link>{" "}
                      <span className="text-slate-500">
                        {run.status === "completed"
                          ? "completed a run"
                          : run.status === "failed"
                            ? "failed"
                            : "is running"}
                      </span>
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {new Date(run.startedAt).toLocaleString()}
                      {run.outputTokens &&
                        ` · ${run.outputTokens.toLocaleString()} output tokens`}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
