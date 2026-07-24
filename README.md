# Stellar Crowdfund

A live crowdfunding dApp backed by a real Soroban smart contract on Stellar Testnet. Connect any supported Stellar wallet, watch the funding progress update in real time, and pledge XLM directly to the on-chain campaign.

Built for **Level 2 – Yellow Belt** of the Stellar frontend challenge.

## Features

- **Multi-wallet support** via [`@creit.tech/stellar-wallets-kit`](https://github.com/Creit-Tech/Stellar-Wallets-Kit) — Freighter, Albedo, xBull, Rabet, Lobstr, Hana, WalletConnect, Ledger, Trezor, and more, all through one connect modal
- **A real deployed Soroban contract** (Rust, `soroban-sdk` 25) that holds a funding goal, accepts pledges, and lets the admin withdraw once the goal is met
- **Live progress bar** — goal and total raised are read straight from contract storage and re-synced on a poll
- **Pledge flow** — builds, simulates, signs (via the connected wallet), and submits a real `pledge` contract call
- **Transaction status tracking** — pending → success/failed, with the transaction hash linked to Stellar Expert
- **Live activity feed** — polls Soroban RPC `getEvents` for the contract's `pledge` events, so pledges from *any* donor show up without a page refresh
- **Three handled error cases**: wallet not installed, wallet/user rejected the request, and insufficient balance to cover a pledge (see [Error handling](#error-handling))

## Tech stack

- Next.js (App Router) + TypeScript, Tailwind CSS
- [`@stellar/stellar-sdk`](https://www.npmjs.com/package/@stellar/stellar-sdk) `contract.Client` / `AssembledTransaction` for building, simulating, signing, and submitting contract calls, and the Soroban RPC client for reads and events
- [`@creit.tech/stellar-wallets-kit`](https://www.npmjs.com/package/@creit.tech/stellar-wallets-kit) for the multi-wallet connect modal
- Soroban smart contract in Rust (`contracts/crowdfund`), built and deployed with the `stellar` CLI
- TypeScript contract bindings generated with `stellar contract bindings typescript` (`lib/crowdfund-client.ts`)

## Deployed contract

| | |
|---|---|
| **Network** | Stellar Testnet |
| **Contract ID** | [`CBTGMFGOSCQL7B657ELHVTWH5ACDEU7CGRQP4STWHTCNWEZSWBM4UVKF`](https://stellar.expert/explorer/testnet/contract/CBTGMFGOSCQL7B657ELHVTWH5ACDEU7CGRQP4STWHTCNWEZSWBM4UVKF) |
| **Funding goal** | 50 XLM (500,000,000 stroops) |
| **Pledge asset** | Native XLM (testnet SAC `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`) |
| **Example `pledge` call (2 XLM, signed in-browser by a connected wallet)** | [`66ea8d90f3d548af5ae004464fa89222f76ec3f7a0052f464907a58d19451a5a`](https://stellar.expert/explorer/testnet/tx/66ea8d90f3d548af5ae004464fa89222f76ec3f7a0052f464907a58d19451a5a) |
| **Example `pledge` call (2 XLM, from the CLI)** | [`d134600d981b9e79f90e53fff53148e10cbec12c808cecc27b8831d56073bd07`](https://stellar.expert/explorer/testnet/tx/d134600d981b9e79f90e53fff53148e10cbec12c808cecc27b8831d56073bd07) |

## Contract

`contracts/crowdfund/src/lib.rs` — a minimal crowdfunding contract:

- `initialize(admin, token, goal)` — one-time setup
- `pledge(donor, amount)` — requires the donor's signature, transfers `amount` of the configured token from the donor into the contract, updates the running total and the donor's own pledged amount, and emits a `Pledge` event
- `withdraw()` — admin-only, transfers the full raised amount to the admin once the goal has been reached
- `get_goal()`, `get_total()`, `get_pledged(donor)` — read-only queries

Tests live in `contracts/crowdfund/src/test.rs` and cover pledging, cumulative totals, withdrawal gated on the goal being met, and the contract's panics (zero-amount pledge, double-initialize, early withdrawal). Run them with:

```bash
cd contracts/crowdfund
cargo test
```

## Error handling

| Case | Where it's triggered | How it's surfaced |
|---|---|---|
| **Wallet not found** | Connecting when the chosen wallet extension isn't installed | `WalletNotFoundError` (`lib/wallet.ts`) → shown in the red banner under the header |
| **Rejected** | The wallet declines the connection request, or the user rejects the signature prompt for a pledge | `WalletRejectedError` / the SDK's `AssembledTransaction.Errors.UserRejected`, caught in `lib/wallet.ts` and `lib/crowdfund.ts` → shown in the transaction status banner |
| **Insufficient balance** | Simulating a `pledge` whose amount exceeds the donor's XLM balance (the token contract's transfer panics with `"balance is not sufficient to spend"`) | `InsufficientBalanceError` (`lib/crowdfund.ts`), pattern-matched from the simulation error → shown in the transaction status banner |

## Setup instructions

### Prerequisites

- Node.js 18+
- A Stellar wallet browser extension on Testnet (e.g. [Freighter](https://www.freighter.app/)) funded with testnet XLM
- Rust + the [`stellar` CLI](https://developers.stellar.org/docs/tools/cli/install-cli) — only needed if you want to rebuild/redeploy the contract yourself

### Run the frontend against the already-deployed contract

```bash
git clone <this-repo-url>
cd stellar-crowdfund-dapp
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), connect a wallet (set to Testnet), and pledge XLM to the live campaign.

### Rebuilding and redeploying the contract yourself

```bash
cd contracts/crowdfund
stellar contract build

stellar contract deploy \
  --wasm ../../target/wasm32v1-none/release/crowdfund.wasm \
  --source <your-funded-identity> \
  --network testnet -- 

stellar contract invoke --id <new-contract-id> --source <your-funded-identity> --network testnet -- \
  initialize --admin <your-address> \
  --token CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC \
  --goal 500000000
```

Then regenerate the TypeScript bindings and update `networks.testnet.contractId`:

```bash
stellar contract bindings typescript \
  --contract-id <new-contract-id> --network testnet \
  --output-dir /tmp/crowdfund-client --overwrite
cp /tmp/crowdfund-client/src/index.ts lib/crowdfund-client.ts
```

## Project structure

```
contracts/crowdfund/         # Soroban contract (Rust) + tests
lib/crowdfund-client.ts      # Generated TypeScript bindings for the deployed contract
lib/crowdfund.ts             # App-level contract helpers: reads, pledge flow, event polling
lib/wallet.ts                # StellarWalletsKit connect/disconnect + signTransaction wiring
components/                  # WalletConnect, CampaignCard, PledgeForm, TxStatusBanner, ActivityFeed
app/page.tsx                 # Main page — wires wallet, campaign state, pledge flow, and the live feed together
```

## Screenshots

**Wallet options available**

![Wallet options modal](docs/screenshot-wallet-options.png)

**Live campaign progress (read from the deployed contract)**

![Campaign progress](docs/screenshot-campaign.png)

**Successful pledge, signed by a connected wallet in the browser**

![Successful pledge](docs/screenshot-pledge-success.png)
