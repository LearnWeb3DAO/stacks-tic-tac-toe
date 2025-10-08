import { Cl } from "@stacks/transactions";
import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const alice = accounts.get("wallet_1")!;
const bob = accounts.get("wallet_2")!;

// Helper function to create a new game with the given bet amount, move index, and move
// on behalf of the `user` address
function createGame(
  betAmount: number,
  moveIndex: number,
  move: number,
  user: string
) {
  return simnet.callPublicFn(
    "tic-tac-toe",
    "create-game",
    [Cl.uint(betAmount), Cl.uint(moveIndex), Cl.uint(move)],
    user
  );
}

// Helper function to join a game with the given move index and move on behalf of the `user` address
function joinGame(moveIndex: number, move: number, user: string) {
  return simnet.callPublicFn(
    "tic-tac-toe",
    "join-game",
    [Cl.uint(0), Cl.uint(moveIndex), Cl.uint(move)],
    user
  );
}

// Helper function to play a move with the given move index and move on behalf of the `user` address
function play(moveIndex: number, move: number, user: string) {
  return simnet.callPublicFn(
    "tic-tac-toe",
    "play",
    [Cl.uint(0), Cl.uint(moveIndex), Cl.uint(move)],
    user
  );
}

describe("Tic Tac Toe Tests", () => {
  const wallet1 = accounts.get("wallet_1")!;
  const wallet2 = accounts.get("wallet_2")!;

  describe("User Registration", () => {
    it("should allow users to register with unique usernames", () => {
      const username1 = "alice";
      const username2 = "bob";

      // First user registration should succeed
      const { result: result1 } = simnet.callPublicFn(
        `${simnet.deployer}.tic-tac-toe`,
        "register-user",
        [Cl.stringUtf8(username1)],
        wallet1
      );
      expect(result1).toBeOk(Cl.bool(true));

      // Second user with different username should succeed
      const { result: result2 } = simnet.callPublicFn(
       `${simnet.deployer}.tic-tac-toe`,
        "register-user",
        [Cl.stringUtf8(username2)],
        wallet2
      );
      expect(result2).toBeOk(Cl.bool(true));

      // Verify users were registered
      const { result: user1 } = simnet.callReadOnlyFn(
      `${simnet.deployer}.tic-tac-toe`,
        "get-user",
        [Cl.principal(wallet1)],
        wallet1
      );
      expect(user1).not.toBeNone();

      const { result: user2 } = simnet.callReadOnlyFn(
        `${simnet.deployer}.tic-tac-toe`,
        "get-user",
        [Cl.principal(wallet2)],
        wallet2
      );
      expect(user2).not.toBeNone();
    });

    it("should prevent duplicate usernames", () => {
      const username = "alice";

      // First registration should succeed
      const { result: first } = simnet.callPublicFn(
       `${simnet.deployer}.tic-tac-toe`,
        "register-user",
        [Cl.stringUtf8(username)],
        wallet1
      );
      expect(first).toBeOk(Cl.bool(true));

      // Second registration with same username should fail
      const { result: second } = simnet.callPublicFn(
        `${simnet.deployer}.tic-tac-toe`,
        "register-user",
        [Cl.stringUtf8(username)],
        wallet2
      );
      expect(second).toBeErr(Cl.uint(112)); // ERR-USERNAME-EXISTS
    });

    it("should prevent users from registering twice", () => {
      const username1 = "alice";
      const username2 = "alice_v2";

      // First registration should succeed
      const { result: first } = simnet.callPublicFn(
        `${simnet.deployer}.tic-tac-toe`,
        "register-user",
        [Cl.stringUtf8(username1)],
        wallet1
      );
      expect(first).toBeOk(Cl.bool(true));

      // Second registration by same user should fail
      const { result: second } = simnet.callPublicFn(
       `${simnet.deployer}.tic-tac-toe`,
        "register-user",
        [Cl.stringUtf8(username2)],
        wallet1
      );
      expect(second).toBeErr(Cl.uint(113)); // ERR-USER-ALREADY-REGISTERED
    });

    it("should return none for unregistered users", () => {
      const { result: user } = simnet.callReadOnlyFn(
       `${simnet.deployer}.tic-tac-toe`,
        "get-user",
        [Cl.principal(wallet1)],
        wallet1
      );
      expect(user).toBeNone();
    });

    it("should handle empty username", () => {
      const { result } = simnet.callPublicFn(
       `${simnet.deployer}.tic-tac-toe`,
        "register-user",
        [Cl.stringUtf8("")],
        wallet1
      );
      expect(result).toBeOk(Cl.bool(true)); // Empty string is valid
    });
  });

  
  it("allows game creation", () => {
    const { result, events } = createGame(100, 0, 1, alice);

    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(2); // print_event and stx_transfer_event
  });

  it("allows game joining", () => {
    createGame(100, 0, 1, alice);
    const { result, events } = joinGame(1, 2, bob);

    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(2); // print_event and stx_transfer_event
  });

  it("allows game playing", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);
    const { result, events } = play(2, 1, alice);

    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(1); // print_event
  });

  it("does not allow creating a game with a bet amount of 0", () => {
    const { result } = createGame(0, 0, 1, alice);
    expect(result).toBeErr(Cl.uint(100));
  });

  it("does not allow joining a game that has already been joined", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);

    const { result } = joinGame(1, 2, alice);
    expect(result).toBeErr(Cl.uint(103));
  });

  it("does not allow an out of bounds move", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);

    const { result } = play(10, 1, alice);
    expect(result).toBeErr(Cl.uint(101));
  });

  it("does not allow a non X or O move", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);

    const { result } = play(2, 3, alice);
    expect(result).toBeErr(Cl.uint(101));
  });

  it("does not allow moving on an occupied spot", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);

    const { result } = play(1, 1, alice);
    expect(result).toBeErr(Cl.uint(101));
  });

  it("allows player one to win", () => {
    createGame(100, 0, 1, alice);
    joinGame(3, 2, bob);
    play(1, 1, alice);
    play(4, 2, bob);
    const { result, events } = play(2, 1, alice);

    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(2); // print_event and stx_transfer_event

    const gameData = simnet.getMapEntry("tic-tac-toe", "games", Cl.uint(0));
    expect(gameData).toBeSome(
      Cl.tuple({
        "player-one": Cl.principal(alice),
        "player-two": Cl.some(Cl.principal(bob)),
        "is-player-one-turn": Cl.bool(false),
        "bet-amount": Cl.uint(100),
        board: Cl.list([
          Cl.uint(1),
          Cl.uint(1),
          Cl.uint(1),
          Cl.uint(2),
          Cl.uint(2),
          Cl.uint(0),
          Cl.uint(0),
          Cl.uint(0),
          Cl.uint(0),
        ]),
        winner: Cl.some(Cl.principal(alice)),
      })
    );
  });

  it("allows player two to win", () => {
    createGame(100, 0, 1, alice);
    joinGame(3, 2, bob);
    play(1, 1, alice);
    play(4, 2, bob);
    play(8, 1, alice);
    const { result, events } = play(5, 2, bob);

    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(2); // print_event and stx_transfer_event

    const gameData = simnet.getMapEntry("tic-tac-toe", "games", Cl.uint(0));
    expect(gameData).toBeSome(
      Cl.tuple({
        "player-one": Cl.principal(alice),
        "player-two": Cl.some(Cl.principal(bob)),
        "is-player-one-turn": Cl.bool(true),
        "bet-amount": Cl.uint(100),
        board: Cl.list([
          Cl.uint(1),
          Cl.uint(1),
          Cl.uint(0),
          Cl.uint(2),
          Cl.uint(2),
          Cl.uint(2),
          Cl.uint(0),
          Cl.uint(0),
          Cl.uint(1),
        ]),
        winner: Cl.some(Cl.principal(bob)),
      })
    );
  });
});
