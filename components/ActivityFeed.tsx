"use client";

import { stroopsToXlm, type PledgeEvent } from "@/lib/crowdfund";

function shortenAddress(address: string): string {
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

export default function ActivityFeed({
  events,
  loading,
}: {
  events: PledgeEvent[];
  loading: boolean;
}) {
  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-800/60 p-6">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium uppercase tracking-wide text-slate-400">
          Live pledges
        </p>
        <span className="flex items-center gap-1.5 text-xs text-slate-500">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          {loading ? "syncing" : "live"}
        </span>
      </div>

      {events.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">No pledges yet. Be the first!</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-700">
          {events.map((event, i) => (
            <li key={`${event.txHash}-${i}`} className="flex items-center justify-between py-3 text-sm">
              <div>
                <span className="font-mono text-slate-200">{shortenAddress(event.donor)}</span>
                <span className="ml-2 text-slate-400">pledged {stroopsToXlm(event.amount)} XLM</span>
              </div>
              <a
                href={`https://stellar.expert/explorer/testnet/tx/${event.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-indigo-300 underline hover:text-indigo-200"
              >
                {event.txHash.slice(0, 8)}...
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
