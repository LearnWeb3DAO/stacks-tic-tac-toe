import { Cl } from "@stacks/transactions";
import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const deployer = accounts.get("deployer")!;
const alice = accounts.get("wallet_1")!;
const bob = accounts.get("wallet_2")!;

describe("Voting Contract Tests", () => {
  it("can create a new proposal", () => {
    const { result } = simnet.callPublicFn(
      "voting",
      "create-proposal",
      [
        Cl.stringAscii("Add 5x5 board option"),
        Cl.stringAscii("Allow players to choose a larger board size"),
      ],
      deployer
    );

    expect(result).toBeOk(Cl.uint(0));
  });

  it("can vote on a proposal", () => {
    // Create proposal
    simnet.callPublicFn(
      "voting",
      "create-proposal",
      [
        Cl.stringAscii("Enable time limits"),
        Cl.stringAscii("Add 60 second timer per move"),
      ],
      deployer
    );

    // Vote on it
    const { result } = simnet.callPublicFn(
      "voting",
      "vote",
      [Cl.uint(0), Cl.bool(true)],
      alice
    );

    expect(result).toBeOk(Cl.bool(true));
  });

  it("cannot vote twice on same proposal", () => {
    // Create proposal
    simnet.callPublicFn(
      "voting",
      "create-proposal",
      [
        Cl.stringAscii("Test proposal"),
        Cl.stringAscii("Testing double voting prevention"),
      ],
      deployer
    );

    // First vote
    simnet.callPublicFn(
      "voting",
      "vote",
      [Cl.uint(0), Cl.bool(true)],
      alice
    );

    // Try to vote again
    const { result } = simnet.callPublicFn(
      "voting",
      "vote",
      [Cl.uint(0), Cl.bool(false)],
      alice
    );

    expect(result).toBeErr(Cl.uint(102)); // err-already-voted
  });

  it("can retrieve proposal details", () => {
    // Create proposal
    simnet.callPublicFn(
      "voting",
      "create-proposal",
      [
        Cl.stringAscii("Add chat feature"),
        Cl.stringAscii("Enable in-game chat between players"),
      ],
      deployer
    );

    // Two people vote yes
    simnet.callPublicFn("voting", "vote", [Cl.uint(0), Cl.bool(true)], alice);
    simnet.callPublicFn("voting", "vote", [Cl.uint(0), Cl.bool(true)], bob);

    // Get proposal using getMapEntry instead of callReadOnlyFn
    const proposal = simnet.getMapEntry("voting", "proposals", Cl.tuple({ "proposal-id": Cl.uint(0) }));

    // Verify the proposal exists and has correct vote counts and active status
    // Note: created-at will vary based on when test runs, so we check it separately
    const proposalData = proposal as any;
    // @ts-expect-error - toBeBool is a custom matcher from clarinet-sdk
    expect(proposalData.value.data["yes-votes"]).toBeUint(2);
    // @ts-expect-error - toBeBool is a custom matcher from clarinet-sdk
    expect(proposalData.value.data["no-votes"]).toBeUint(0);
    // @ts-expect-error - toBeBool is a custom matcher from clarinet-sdk
    expect(proposalData.value.data["is-active"]).toBeBool(true);
  });

  it("owner can close a proposal", () => {
    // Create proposal
    simnet.callPublicFn(
      "voting",
      "create-proposal",
      [
        Cl.stringAscii("Test closing"),
        Cl.stringAscii("Testing proposal closure"),
      ],
      deployer
    );

    // Close it
    const { result } = simnet.callPublicFn(
      "voting",
      "close-proposal",
      [Cl.uint(0)],
      deployer
    );

    expect(result).toBeOk(Cl.bool(true));

    // Verify it's closed using getMapEntry
    const proposal = simnet.getMapEntry("voting", "proposals", Cl.tuple({ "proposal-id": Cl.uint(0) }));

    // We just need to verify is-active is false, but toBeSome expects the full tuple
    // So let's extract and check the specific field
    const proposalData = proposal as any;
    // @ts-expect-error - toBeBool is a custom matcher from clarinet-sdk
    expect(proposalData.value.data["is-active"]).toBeBool(false);
  });

  it("cannot vote on closed proposal", () => {
    // Create and close proposal
    simnet.callPublicFn(
      "voting",
      "create-proposal",
      [
        Cl.stringAscii("Closed proposal"),
        Cl.stringAscii("This will be closed"),
      ],
      deployer
    );

    simnet.callPublicFn("voting", "close-proposal", [Cl.uint(0)], deployer);

    // Try to vote
    const { result } = simnet.callPublicFn(
      "voting",
      "vote",
      [Cl.uint(0), Cl.bool(true)],
      alice
    );

    expect(result).toBeErr(Cl.uint(103)); // err-proposal-closed
  });
});
