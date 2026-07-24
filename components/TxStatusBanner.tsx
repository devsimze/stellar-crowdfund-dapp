"use client";

export interface TxStatusData {
  state: "pending" | "success" | "error";
  message: string;
  hash?: string;
}

export default function TxStatusBanner({ status }: { status: TxStatusData | null }) {
  if (!status) return null;

  const styles = {
    pending: "border-amber-600/50 bg-amber-950/40 text-amber-300",
    success: "border-emerald-600/50 bg-emerald-950/40 text-emerald-300",
    error: "border-red-600/50 bg-red-950/40 text-red-300",
  }[status.state];

  const title = {
    pending: "Transaction pending...",
    success: "Transaction successful",
    error: "Transaction failed",
  }[status.state];

  return (
    <div className={`rounded-2xl border p-4 ${styles}`}>
      <p className="text-sm font-semibold">{title}</p>
      <p className="mt-1 text-sm text-slate-300 break-words">{status.message}</p>
      {status.hash && (
        <a
          href={`https://stellar.expert/explorer/testnet/tx/${status.hash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block break-all font-mono text-xs text-indigo-300 underline hover:text-indigo-200"
        >
          {status.hash}
        </a>
      )}
    </div>
  );
}
