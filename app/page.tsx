"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import WalletConnect from "@/components/WalletConnect";
import CampaignCard from "@/components/CampaignCard";
import PledgeForm from "@/components/PledgeForm";
import TxStatusBanner, { TxStatusData } from "@/components/TxStatusBanner";
import ActivityFeed from "@/components/ActivityFeed";
import { connectWallet, disconnectWallet } from "@/lib/wallet";
import {
  CONTRACT_ID,
  getCampaignState,
  getLatestLedger,
  getRecentPledgeEvents,
  pledge,
  xlmToStroops,
  type PledgeEvent,
} from "@/lib/crowdfund";

const CAMPAIGN_POLL_MS = 6000;
const EVENTS_POLL_MS = 6000;
const EVENTS_LOOKBACK_LEDGERS = 800;

export default function Home() {
  const [address, setAddress] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  const [goal, setGoal] = useState<bigint | null>(null);
  const [total, setTotal] = useState<bigint | null>(null);
  const [campaignLoading, setCampaignLoading] = useState(true);

  const [events, setEvents] = useState<PledgeEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const startLedgerRef = useRef<number | null>(null);

  const [sending, setSending] = useState(false);
  const [txStatus, setTxStatus] = useState<TxStatusData | null>(null);

  const refreshCampaign = useCallback(async () => {
    try {
      const state = await getCampaignState();
      setGoal(state.goal);
      setTotal(state.total);
    } finally {
      setCampaignLoading(false);
    }
  }, []);

  const refreshEvents = useCallback(async () => {
    try {
      if (startLedgerRef.current === null) {
        const latest = await getLatestLedger();
        startLedgerRef.current = Math.max(latest - EVENTS_LOOKBACK_LEDGERS, 1);
      }
      const recent = await getRecentPledgeEvents(startLedgerRef.current);
      setEvents(recent.slice(-10).reverse());
    } finally {
      setEventsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCampaign();
    refreshEvents();
    const campaignTimer = setInterval(refreshCampaign, CAMPAIGN_POLL_MS);
    const eventsTimer = setInterval(refreshEvents, EVENTS_POLL_MS);
    return () => {
      clearInterval(campaignTimer);
      clearInterval(eventsTimer);
    };
  }, [refreshCampaign, refreshEvents]);

  async function handleConnect() {
    setConnecting(true);
    setConnectError(null);
    try {
      const publicKey = await connectWallet();
      setAddress(publicKey);
    } catch (err) {
      setConnectError(err instanceof Error ? err.message : "Failed to connect wallet.");
    } finally {
      setConnecting(false);
    }
  }

  async function handleDisconnect() {
    await disconnectWallet();
    setAddress(null);
    setTxStatus(null);
    setConnectError(null);
  }

  async function handlePledge(amountXlm: string) {
    if (!address) return;
    setSending(true);
    setTxStatus({ state: "pending", message: "Waiting for wallet signature..." });
    try {
      const amountStroops = xlmToStroops(amountXlm);
      const result = await pledge(address, amountStroops);
      setTxStatus({
        state: result.status === "SUCCESS" ? "success" : "error",
        message:
          result.status === "SUCCESS"
            ? `Pledged ${amountXlm} XLM. New campaign total: ${result.total} stroops.`
            : `Transaction finished with status ${result.status}.`,
        hash: result.hash,
      });
      await refreshCampaign();
      await refreshEvents();
    } catch (err) {
      setTxStatus({
        state: "error",
        message: err instanceof Error ? err.message : "Pledge failed.",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen flex-1 bg-slate-950">
      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-12">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Stellar Crowdfund</h1>
            <p className="text-sm text-slate-400">
              Live Soroban contract on Testnet &middot;{" "}
              <a
                href={`https://stellar.expert/explorer/testnet/contract/${CONTRACT_ID}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-slate-300"
              >
                {CONTRACT_ID.slice(0, 6)}...{CONTRACT_ID.slice(-6)}
              </a>
            </p>
          </div>
          <WalletConnect
            address={address}
            connecting={connecting}
            onConnect={handleConnect}
            onDisconnect={handleDisconnect}
          />
        </header>

        {connectError && (
          <div className="rounded-2xl border border-red-600/50 bg-red-950/40 p-4 text-sm text-red-300">
            {connectError}
          </div>
        )}

        <CampaignCard goal={goal} total={total} loading={campaignLoading} />

        {address ? (
          <PledgeForm disabled={!address} sending={sending} onPledge={handlePledge} />
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/40 p-10 text-center">
            <p className="text-slate-300">Connect a wallet to pledge XLM to this campaign.</p>
          </div>
        )}

        <TxStatusBanner status={txStatus} />

        <ActivityFeed events={events} loading={eventsLoading} />
      </main>
    </div>
  );
}
