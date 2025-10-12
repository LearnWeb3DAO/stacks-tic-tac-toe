import { Cl } from "@stacks/transactions";
import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const alice = accounts.get("wallet_1")!;
const bob = accounts.get("wallet_2")!;
const charlie = accounts.get("wallet_3")!;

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

// Helper function to join a game with the given game ID, move index, and move on behalf of the `user` address
function joinGame(gameId: number, moveIndex: number, move: number, user: string) {
  return simnet.callPublicFn(
    "tic-tac-toe",
    "join-game",
    [Cl.uint(gameId), Cl.uint(moveIndex), Cl.uint(move)],
    user
  );
}

// Helper function to play a move with the given game ID, move index, and move on behalf of the `user` address
function play(gameId: number, moveIndex: number, move: number, user: string) {
  return simnet.callPublicFn(
    "tic-tac-toe",
    "play",
    [Cl.uint(gameId), Cl.uint(moveIndex), Cl.uint(move)],
    user
  );
}

describe("Tic Tac Toe Tests", () => {
  it("allows game creation", () => {
    const { result, events } = createGame(100, 0, 1, alice);

    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(2); // print_event and stx_transfer_event
  });

  it("allows game joining", () => {
    createGame(100, 0, 1, alice);
    const { result, events } = joinGame(0, 1, 2, bob);

    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(2); // print_event and stx_transfer_event
  });

  it("allows game playing", () => {
    createGame(100, 0, 1, alice);
    joinGame(0, 1, 2, bob);
    const { result, events } = play(0, 2, 1, alice);

    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(1); // print_event
  });

  it("does not allow creating a game with a bet amount of 0", () => {
    const { result } = createGame(0, 0, 1, alice);
    expect(result).toBeErr(Cl.uint(100));
  });

  it("does not allow joining a game that has already been joined", () => {
    createGame(100, 0, 1, alice);
    joinGame(0, 1, 2, bob);

    const { result } = joinGame(0, 1, 2, alice);
    expect(result).toBeErr(Cl.uint(103));
  });

  it("does not allow an out of bounds move", () => {
    createGame(100, 0, 1, alice);
    joinGame(0, 1, 2, bob);

    const { result } = play(0, 10, 1, alice);
    expect(result).toBeErr(Cl.uint(101));
  });

  it("does not allow a non X or O move", () => {
    createGame(100, 0, 1, alice);
    joinGame(0, 1, 2, bob);

    const { result } = play(0, 2, 3, alice);
    expect(result).toBeErr(Cl.uint(101));
  });

  it("does not allow moving on an occupied spot", () => {
    createGame(100, 0, 1, alice);
    joinGame(0, 1, 2, bob);

    const { result } = play(0, 1, 1, alice);
    expect(result).toBeErr(Cl.uint(101));
  });

  it("allows player one to win", () => {
    createGame(100, 0, 1, alice);
    joinGame(0, 3, 2, bob);
    play(0, 1, 1, alice);
    play(0, 4, 2, bob);
    const { result, events } = play(0, 2, 1, alice);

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
    joinGame(0, 3, 2, bob);
    play(0, 1, 1, alice);
    play(0, 4, 2, bob);
    play(0, 8, 1, alice);
    const { result, events } = play(0, 5, 2, bob);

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

  describe("Leaderboard System", () => {
    it("tracks games played when creating a game", () => {
      createGame(100, 0, 1, alice);
      
      const aliceStats = simnet.callReadOnlyFn(
        "tic-tac-toe",
        "get-leaderboard-stats",
        [Cl.principal(alice)],
        alice
      );
      
      expect(aliceStats.result).toBeOk(
        Cl.tuple({
          "games-played": Cl.uint(1),
          "games-won": Cl.uint(0),
          "total-stx-earned": Cl.uint(0),
          "total-stx-wagered": Cl.uint(100)
        })
      );
    });

    it("tracks games played when joining a game", () => {
      createGame(100, 0, 1, alice);
      joinGame(0, 1, 2, bob);
      
      const bobStats = simnet.callReadOnlyFn(
        "tic-tac-toe",
        "get-leaderboard-stats",
        [Cl.principal(bob)],
        bob
      );
      
      expect(bobStats.result).toBeOk(
        Cl.tuple({
          "games-played": Cl.uint(1),
          "games-won": Cl.uint(0),
          "total-stx-earned": Cl.uint(0),
          "total-stx-wagered": Cl.uint(100)
        })
      );
    });

    it("tracks wins and earnings correctly", () => {
      // Alice creates and wins
      createGame(100, 0, 1, alice);
      joinGame(0, 3, 2, bob);
      play(0, 1, 1, alice);
      play(0, 4, 2, bob);
      play(0, 2, 1, alice); // Alice wins
      
      const aliceStats = simnet.callReadOnlyFn(
        "tic-tac-toe",
        "get-leaderboard-stats",
        [Cl.principal(alice)],
        alice
      );
      
      expect(aliceStats.result).toBeOk(
        Cl.tuple({
          "games-played": Cl.uint(1),
          "games-won": Cl.uint(1),
          "total-stx-earned": Cl.uint(200),
          "total-stx-wagered": Cl.uint(100)
        })
      );
    });

    it("calculates win rate correctly", () => {
      // Play 3 games, alice wins 2
      
      // Game 1 (ID: 0) - Alice wins
      createGame(100, 0, 1, alice);
      joinGame(0, 3, 2, bob);
      play(0, 1, 1, alice);
      play(0, 4, 2, bob);
      play(0, 2, 1, alice);
      
      // Game 2 (ID: 1) - Bob wins
      createGame(100, 0, 1, alice);
      joinGame(1, 3, 2, bob);
      play(1, 1, 1, alice);
      play(1, 4, 2, bob);
      play(1, 8, 1, alice);
      play(1, 5, 2, bob);
      
      // Game 3 (ID: 2) - Alice wins
      createGame(100, 0, 1, alice);
      joinGame(2, 3, 2, bob);
      play(2, 1, 1, alice);
      play(2, 4, 2, bob);
      play(2, 2, 1, alice);
      
      const aliceWinRate = simnet.callReadOnlyFn(
        "tic-tac-toe",
        "get-win-rate",
        [Cl.principal(alice)],
        alice
      );
      
      // Alice played 3, won 2 = 66.66% = 6666 (with precision of 10000)
      expect(aliceWinRate.result).toBeOk(Cl.uint(6666));
    });

    it("handles players with no games", () => {
      const charlieStats = simnet.callReadOnlyFn(
        "tic-tac-toe",
        "get-leaderboard-stats",
        [Cl.principal(charlie)],
        charlie
      );
      
      expect(charlieStats.result).toBeOk(
        Cl.tuple({
          "games-played": Cl.uint(0),
          "games-won": Cl.uint(0),
          "total-stx-earned": Cl.uint(0),
          "total-stx-wagered": Cl.uint(0)
        })
      );
      
      const charlieWinRate = simnet.callReadOnlyFn(
        "tic-tac-toe",
        "get-win-rate",
        [Cl.principal(charlie)],
        charlie
      );
      
      expect(charlieWinRate.result).toBeOk(Cl.uint(0));
    });
  });
});