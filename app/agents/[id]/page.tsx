"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Agent, AgentRun } from "@/types/agent";
import AgentStatusBadge from "@/components/AgentStatusBadge";

export default function AgentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [prompt, setPrompt] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [streamOutput, setStreamOutput] = useState("");
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [runError, setRunError] = useState("");

  const outputRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchAgent = useCallback(async () => {
    try {
      const res = await fetch(`/api/agents/${id}`);
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      if (res.ok) {
        const data: Agent = await res.json();
        setAgent(data);
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchAgent();
  }, [fetchAgent]);

  // Auto-scroll output
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [streamOutput]);

  async function handleRun(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim() || isRunning) return;

    setIsRunning(true);
    setStreamOutput("");
    setRunError("");
    setActiveRunId(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch(`/api/agents/${id}/run`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim() }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = await res.json();
        setRunError(err.error || "Failed to start agent run");
        setIsRunning(false);
        return;
      }

      if (!res.body) {
        setRunError("No response body");
        setIsRunning(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        let eventName = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            eventName = line.slice(7).trim();
          } else if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (eventName === "start") {
                setActiveRunId(data.runId);
              } else if (eventName === "chunk") {
                setStreamOutput((prev) => prev + data.text);
              } else if (eventName === "done") {
                // Refresh agent data
                await fetchAgent();
              } else if (eventName === "error") {
                setRunError(data.error || "An error occurred");
                await fetchAgent();
              }
            } catch {
              // ignore parse errors
            }
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setRunError("Connection error. Please try again.");
      }
    } finally {
      setIsRunning(false);
      abortRef.current = null;
    }
  }

  function handleStop() {
    abortRef.current?.abort();
    setIsRunning(false);
  }

  if (loading) {
    return (
      <div className="p-8">
        <div className="h-8 w-48 bg-slate-100 rounded animate-pulse mb-4" />
        <div className="h-64 bg-slate-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (notFound || !agent) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500 mb-4">Agent not found.</p>
        <Link href="/agents" className="text-brand-600 hover:underline text-sm">
          ← Back to agents
        </Link>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Back + Header */}
      <Link
        href="/agents"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-5"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Agents
      </Link>

      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-slate-900">{agent.name}</h1>
            <AgentStatusBadge status={agent.status} />
          </div>
          <p className="text-slate-500">{agent.description}</p>
        </div>
        <div className="flex items-center gap-3 text-sm text-slate-500 shrink-0">
          <span className="px-2.5 py-1 bg-purple-50 text-purple-700 rounded-lg font-medium text-xs">
            {agent.model}
          </span>
          <span>{agent.totalRuns} runs</span>
          {agent.totalRuns > 0 && (
            <span className="text-emerald-600">
              {Math.round((agent.successfulRuns / agent.totalRuns) * 100)}% success
            </span>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left: Run Panel */}
        <div className="lg:col-span-2 space-y-4">
          {/* Prompt Form */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2 className="font-semibold text-slate-900 mb-3">Run Agent</h2>
            <form onSubmit={handleRun} className="space-y-3">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Enter your prompt for the agent..."
                rows={4}
                disabled={isRunning}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent resize-none disabled:bg-slate-50 disabled:text-slate-400"
              />
              {runError && (
                <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
                  {runError}
                </p>
              )}
              <div className="flex gap-3">
                <button
                  type="submit"
                  disabled={isRunning || !prompt.trim()}
                  className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isRunning ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Running...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      Run Agent
                    </>
                  )}
                </button>
                {isRunning && (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="px-4 py-2.5 border border-red-200 text-red-600 text-sm font-medium rounded-lg hover:bg-red-50 transition-colors"
                  >
                    Stop
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Stream Output */}
          {(streamOutput || isRunning) && (
            <div className="bg-slate-900 rounded-xl border border-slate-700 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-700">
                <div className="flex items-center gap-2">
                  {isRunning && (
                    <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  )}
                  <span className="text-xs font-mono text-slate-400">
                    {isRunning ? "Streaming output..." : "Output"}
                  </span>
                </div>
                <button
                  onClick={() => setStreamOutput("")}
                  className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
                >
                  Clear
                </button>
              </div>
              <div
                ref={outputRef}
                className="p-4 font-mono text-sm text-slate-100 whitespace-pre-wrap overflow-y-auto max-h-[500px] scrollbar-thin"
              >
                {streamOutput || (
                  <span className="text-slate-500 italic">Waiting for output...</span>
                )}
                {isRunning && (
                  <span className="inline-block w-2 h-4 bg-slate-400 ml-0.5 animate-pulse align-text-bottom" />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Info + History */}
        <div className="space-y-4">
          {/* System Prompt */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="font-semibold text-slate-900 mb-2 text-sm">System Prompt</h3>
            <p className="text-sm text-slate-600 whitespace-pre-wrap line-clamp-6">
              {agent.systemPrompt}
            </p>
          </div>

          {/* Tools */}
          {agent.tools.length > 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <h3 className="font-semibold text-slate-900 mb-2 text-sm">Tools</h3>
              <div className="space-y-1.5">
                {agent.tools.map((tool) => (
                  <div
                    key={tool}
                    className="flex items-center gap-2 text-sm text-slate-600"
                  >
                    <svg className="w-3.5 h-3.5 text-brand-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    {tool.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Run History */}
          <div className="bg-white rounded-xl border border-slate-200">
            <div className="px-4 py-3 border-b border-slate-100">
              <h3 className="font-semibold text-slate-900 text-sm">Run History</h3>
            </div>
            <div className="divide-y divide-slate-50">
              {agent.runs.length === 0 ? (
                <p className="px-4 py-6 text-sm text-slate-400 text-center">
                  No runs yet
                </p>
              ) : (
                agent.runs.map((run) => (
                  <RunHistoryItem key={run.id} run={run} isActive={run.id === activeRunId} />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function RunHistoryItem({ run, isActive }: { run: AgentRun; isActive: boolean }) {
  const [expanded, setExpanded] = useState(false);

  const duration =
    run.completedAt && run.startedAt
      ? Math.round(
          (new Date(run.completedAt).getTime() -
            new Date(run.startedAt).getTime()) /
            1000
        )
      : null;

  return (
    <div className={`${isActive ? "bg-blue-50" : ""}`}>
      <button
        onClick={() => run.output && setExpanded((v) => !v)}
        className="w-full flex items-start gap-2.5 px-4 py-3 text-left hover:bg-slate-50 transition-colors"
      >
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
          <p className="text-xs font-medium text-slate-700 capitalize">
            {run.status}
            {duration !== null && ` · ${duration}s`}
            {run.outputTokens && ` · ${run.outputTokens.toLocaleString()} tokens`}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            {new Date(run.startedAt).toLocaleString()}
          </p>
          {run.error && (
            <p className="text-xs text-red-500 mt-1 truncate">{run.error}</p>
          )}
        </div>
        {run.output && (
          <svg
            className={`w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5 transition-transform ${expanded ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </button>
      {expanded && run.output && (
        <div className="px-4 pb-3">
          <div className="bg-slate-800 rounded-lg p-3">
            <p className="text-xs font-mono text-slate-200 whitespace-pre-wrap max-h-40 overflow-y-auto scrollbar-thin">
              {run.output}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
