import { AgentStatus } from "@/types/agent";

const statusConfig: Record<
  AgentStatus,
  { label: string; classes: string; dot: string }
> = {
  idle: {
    label: "Idle",
    classes: "bg-slate-100 text-slate-600",
    dot: "bg-slate-400",
  },
  running: {
    label: "Running",
    classes: "bg-blue-100 text-blue-700",
    dot: "bg-blue-500 animate-pulse",
  },
  completed: {
    label: "Completed",
    classes: "bg-emerald-100 text-emerald-700",
    dot: "bg-emerald-500",
  },
  failed: {
    label: "Failed",
    classes: "bg-red-100 text-red-700",
    dot: "bg-red-500",
  },
};

export default function AgentStatusBadge({ status }: { status: AgentStatus }) {
  const config = statusConfig[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.classes}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}
