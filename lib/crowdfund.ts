import * as StellarSdk from "@stellar/stellar-sdk";
import { AssembledTransaction } from "@stellar/stellar-sdk/contract";
import { Client, networks } from "./crowdfund-client";
import { signTransaction } from "./wallet";

export const CONTRACT_ID = networks.testnet.contractId;
export const NETWORK_PASSPHRASE = networks.testnet.networkPassphrase;
export const RPC_URL = "https://soroban-testnet.stellar.org";
export const STROOPS_PER_XLM = 10_000_000n;

const rpcServer = new StellarSdk.rpc.Server(RPC_URL);

export class InsufficientBalanceError extends Error {
  constructor() {
    super("That account doesn't have enough XLM to cover this pledge.");
    this.name = "InsufficientBalanceError";
  }
}

export class WalletRejectedSignatureError extends Error {
  constructor() {
    super("The wallet rejected the signature request.");
    this.name = "WalletRejectedSignatureError";
  }
}

function rethrowAsKnownError(err: unknown): never {
  if (err instanceof AssembledTransaction.Errors.UserRejected) {
    throw new WalletRejectedSignatureError();
  }
  const message = err instanceof Error ? err.message : String(err);
  if (message.toLowerCase().includes("balance is not sufficient")) {
    throw new InsufficientBalanceError();
  }
  throw err instanceof Error ? err : new Error(message);
}

function readOnlyClient(): Client {
  return new Client({
    contractId: CONTRACT_ID,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
  });
}

function writableClient(publicKey: string): Client {
  return new Client({
    contractId: CONTRACT_ID,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
    publicKey,
    signTransaction,
  });
}

export interface CampaignState {
  goal: bigint;
  total: bigint;
}

export async function getCampaignState(): Promise<CampaignState> {
  const client = readOnlyClient();
  const [goalTx, totalTx] = await Promise.all([client.get_goal(), client.get_total()]);
  return { goal: goalTx.result, total: totalTx.result };
}

export async function getPledgedAmount(donor: string): Promise<bigint> {
  const client = readOnlyClient();
  const tx = await client.get_pledged({ donor });
  return tx.result;
}

export interface PledgeResult {
  hash: string;
  status: string;
  total: bigint;
}

/** Builds, simulates, signs (via the connected wallet), and submits a pledge. Throws InsufficientBalanceError or WalletRejectedSignatureError for the common failure cases. */
export async function pledge(donor: string, amountStroops: bigint): Promise<PledgeResult> {
  try {
    const client = writableClient(donor);
    const tx = await client.pledge({ donor, amount: amountStroops });
    const sent = await tx.signAndSend();
    const hash = sent.sendTransactionResponse?.hash ?? "";
    const status = sent.getTransactionResponse?.status ?? "UNKNOWN";
    return { hash, status, total: sent.result };
  } catch (err) {
    rethrowAsKnownError(err);
  }
}

export interface PledgeEvent {
  donor: string;
  amount: bigint;
  total: bigint;
  ledger: number;
  txHash: string;
}

/** Polls Soroban RPC for recent `pledge` events emitted by the contract, for the live activity feed. */
export async function getRecentPledgeEvents(startLedger: number): Promise<PledgeEvent[]> {
  const response = await rpcServer.getEvents({
    startLedger,
    filters: [
      {
        type: "contract",
        contractIds: [CONTRACT_ID],
        topics: [[StellarSdk.nativeToScVal("pledge", { type: "symbol" }).toXDR("base64")]],
      },
    ],
    limit: 50,
  });

  return response.events.map((event) => {
    const topics = event.topic.map((t) => StellarSdk.scValToNative(t));
    const data = StellarSdk.scValToNative(event.value) as { amount: bigint; total: bigint };
    return {
      donor: String(topics[1]),
      amount: BigInt(data.amount),
      total: BigInt(data.total),
      ledger: event.ledger,
      txHash: event.txHash,
    };
  });
}

export async function getLatestLedger(): Promise<number> {
  const { sequence } = await rpcServer.getLatestLedger();
  return sequence;
}

export function stroopsToXlm(stroops: bigint): string {
  const whole = stroops / STROOPS_PER_XLM;
  const frac = stroops % STROOPS_PER_XLM;
  return `${whole}.${frac.toString().padStart(7, "0")}`;
}

export function xlmToStroops(xlm: string): bigint {
  const [whole, frac = ""] = xlm.split(".");
  const paddedFrac = (frac + "0000000").slice(0, 7);
  return BigInt(whole || "0") * STROOPS_PER_XLM + BigInt(paddedFrac || "0");
}
