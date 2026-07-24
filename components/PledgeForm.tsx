"use client";

import { FormEvent, useState } from "react";

export default function PledgeForm({
  disabled,
  sending,
  onPledge,
}: {
  disabled: boolean;
  sending: boolean;
  onPledge: (amountXlm: string) => void;
}) {
  const [amount, setAmount] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!amount.trim()) return;
    onPledge(amount.trim());
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-700 bg-slate-800/60 p-6">
      <p className="text-sm font-medium uppercase tracking-wide text-slate-400">Pledge XLM</p>

      <div className="mt-4 flex gap-3">
        <input
          type="number"
          min="0.0000001"
          step="any"
          required
          placeholder="10"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-indigo-400"
        />
        <button
          type="submit"
          disabled={disabled || sending}
          className="rounded-lg bg-indigo-500 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {sending ? "Pledging..." : "Pledge"}
        </button>
      </div>
    </form>
  );
}
