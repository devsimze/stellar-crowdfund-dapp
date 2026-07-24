import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CBTGMFGOSCQL7B657ELHVTWH5ACDEU7CGRQP4STWHTCNWEZSWBM4UVKF",
  }
} as const


export type DataKey = {tag: "Admin", values: void} | {tag: "Token", values: void} | {tag: "Goal", values: void} | {tag: "Total", values: void} | {tag: "Pledged", values: readonly [string]};


export interface Client {
  /**
   * Construct and simulate a pledge transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Pledges `amount` from `donor` to the campaign. Requires the donor's
   * signature and transfers the funds into the contract immediately.
   */
  pledge: ({donor, amount}: {donor: string, amount: i128}, options?: MethodOptions) => Promise<AssembledTransaction<i128>>

  /**
   * Construct and simulate a get_goal transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_goal: (options?: MethodOptions) => Promise<AssembledTransaction<i128>>

  /**
   * Construct and simulate a withdraw transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Transfers the full raised amount to the admin. Only callable by the
   * admin, and only once the funding goal has been met.
   */
  withdraw: (options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_total transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_total: (options?: MethodOptions) => Promise<AssembledTransaction<i128>>

  /**
   * Construct and simulate a initialize transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Sets up the campaign: `token` is the asset contract pledges are paid in
   * (the native XLM SAC on testnet), `goal` is the funding target in stroops.
   */
  initialize: ({admin, token, goal}: {admin: string, token: string, goal: i128}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_pledged transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_pledged: ({donor}: {donor: string}, options?: MethodOptions) => Promise<AssembledTransaction<i128>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAABQAAAAAAAAAAAAAABlBsZWRnZQAAAAAAAQAAAAZwbGVkZ2UAAAAAAAMAAAAAAAAABWRvbm9yAAAAAAAAEwAAAAEAAAAAAAAABmFtb3VudAAAAAAACwAAAAAAAAAAAAAABXRvdGFsAAAAAAAACwAAAAAAAAAC",
        "AAAAAgAAAAAAAAAAAAAAB0RhdGFLZXkAAAAABQAAAAAAAAAAAAAABUFkbWluAAAAAAAAAAAAAAAAAAAFVG9rZW4AAAAAAAAAAAAAAAAAAARHb2FsAAAAAAAAAAAAAAAFVG90YWwAAAAAAAABAAAAAAAAAAdQbGVkZ2VkAAAAAAEAAAAT",
        "AAAAAAAAAIRQbGVkZ2VzIGBhbW91bnRgIGZyb20gYGRvbm9yYCB0byB0aGUgY2FtcGFpZ24uIFJlcXVpcmVzIHRoZSBkb25vcidzCnNpZ25hdHVyZSBhbmQgdHJhbnNmZXJzIHRoZSBmdW5kcyBpbnRvIHRoZSBjb250cmFjdCBpbW1lZGlhdGVseS4AAAAGcGxlZGdlAAAAAAACAAAAAAAAAAVkb25vcgAAAAAAABMAAAAAAAAABmFtb3VudAAAAAAACwAAAAEAAAAL",
        "AAAABQAAAAAAAAAAAAAACFdpdGhkcmF3AAAAAQAAAAh3aXRoZHJhdwAAAAIAAAAAAAAABWFkbWluAAAAAAAAEwAAAAEAAAAAAAAABXRvdGFsAAAAAAAACwAAAAAAAAAC",
        "AAAAAAAAAAAAAAAIZ2V0X2dvYWwAAAAAAAAAAQAAAAs=",
        "AAAAAAAAAHdUcmFuc2ZlcnMgdGhlIGZ1bGwgcmFpc2VkIGFtb3VudCB0byB0aGUgYWRtaW4uIE9ubHkgY2FsbGFibGUgYnkgdGhlCmFkbWluLCBhbmQgb25seSBvbmNlIHRoZSBmdW5kaW5nIGdvYWwgaGFzIGJlZW4gbWV0LgAAAAAId2l0aGRyYXcAAAAAAAAAAA==",
        "AAAAAAAAAAAAAAAJZ2V0X3RvdGFsAAAAAAAAAAAAAAEAAAAL",
        "AAAAAAAAAJFTZXRzIHVwIHRoZSBjYW1wYWlnbjogYHRva2VuYCBpcyB0aGUgYXNzZXQgY29udHJhY3QgcGxlZGdlcyBhcmUgcGFpZCBpbgoodGhlIG5hdGl2ZSBYTE0gU0FDIG9uIHRlc3RuZXQpLCBgZ29hbGAgaXMgdGhlIGZ1bmRpbmcgdGFyZ2V0IGluIHN0cm9vcHMuAAAAAAAACmluaXRpYWxpemUAAAAAAAMAAAAAAAAABWFkbWluAAAAAAAAEwAAAAAAAAAFdG9rZW4AAAAAAAATAAAAAAAAAARnb2FsAAAACwAAAAA=",
        "AAAAAAAAAAAAAAALZ2V0X3BsZWRnZWQAAAAAAQAAAAAAAAAFZG9ub3IAAAAAAAATAAAAAQAAAAs=" ]),
      options
    )
  }
  public readonly fromJSON = {
    pledge: this.txFromJSON<i128>,
        get_goal: this.txFromJSON<i128>,
        withdraw: this.txFromJSON<null>,
        get_total: this.txFromJSON<i128>,
        initialize: this.txFromJSON<null>,
        get_pledged: this.txFromJSON<i128>
  }
}