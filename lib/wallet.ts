import { StellarWalletsKit, Networks } from "@creit.tech/stellar-wallets-kit";
import { defaultModules } from "@creit.tech/stellar-wallets-kit/modules/utils";
import type { SignTransaction } from "@stellar/stellar-sdk/contract";

export const NETWORK_PASSPHRASE = Networks.TESTNET;

let initialized = false;

function ensureInitialized() {
  if (initialized) return;
  StellarWalletsKit.init({
    modules: defaultModules(),
    network: NETWORK_PASSPHRASE,
  });
  initialized = true;
}

export class WalletNotFoundError extends Error {
  constructor(message = "That wallet isn't installed in this browser.") {
    super(message);
    this.name = "WalletNotFoundError";
  }
}

export class WalletRejectedError extends Error {
  constructor(message = "The wallet request was rejected.") {
    super(message);
    this.name = "WalletRejectedError";
  }
}

function isNotInstalledMessage(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("not installed") ||
    m.includes("not available") ||
    m.includes("no wallet") ||
    m.includes("extension not found")
  );
}

function isRejectedMessage(message: string): boolean {
  const m = message.toLowerCase();
  return (
    m.includes("declined") ||
    m.includes("rejected") ||
    m.includes("denied") ||
    m.includes("user cancelled") ||
    m.includes("user canceled")
  );
}

/** Opens the StellarWalletsKit picker modal so the user can choose from any installed wallet. */
export async function connectWallet(): Promise<string> {
  ensureInitialized();
  try {
    const { address } = await StellarWalletsKit.authModal();
    if (!address) {
      throw new WalletNotFoundError("No wallet address was returned. Is a wallet installed?");
    }
    return address;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (isNotInstalledMessage(message)) {
      throw new WalletNotFoundError();
    }
    if (isRejectedMessage(message)) {
      throw new WalletRejectedError();
    }
    throw err;
  }
}

export async function disconnectWallet(): Promise<void> {
  ensureInitialized();
  await StellarWalletsKit.disconnect();
}

/** Matches the `SignTransaction` shape the contract Client expects, backed by whichever wallet is active in the kit. */
export const signTransaction: SignTransaction = async (xdr, opts) => {
  ensureInitialized();
  return StellarWalletsKit.signTransaction(xdr, opts);
};
