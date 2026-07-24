"use client";

import { stroopsToXlm } from "@/lib/crowdfund";

export default function CampaignCard({
  goal,
  total,
  loading,
}: {
  goal: bigint | null;
  total: bigint | null;
  loading: boolean;
}) {
  const pct =
    goal && goal > 0n && total !== null
      ? Math.min(100, Number((total * 10000n) / goal) / 100)
      : 0;

  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium uppercase tracking-wide text-slate-400">Campaign progress</p>
        {loading && <span className="text-xs text-slate-500">Syncing...</span>}
      </div>

      <p className="mt-2 text-4xl font-semibold text-white">
        {total !== null ? stroopsToXlm(total) : "—"}
        <span className="ml-2 text-lg font-normal text-slate-400">
          / {goal !== null ? stroopsToXlm(goal) : "—"} XLM
        </span>
      </p>

      <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-700">
        <div
          className="h-full rounded-full bg-emerald-400 transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-2 text-right text-xs text-slate-500">{pct.toFixed(1)}% funded</p>
    </div>
  );
}
