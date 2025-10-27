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
        "move-count": Cl.uint(5),  // NEW: Verify move count is tracked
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
        "move-count": Cl.uint(6),  // NEW: Verify move count is tracked
      })
    );
  });
});

// NEW: Game History Feature Tests
describe("Game History Feature", () => {
  it("records move history when game is created", () => {
    createGame(100, 0, 1, alice);

    // Check that first move was recorded
    const moveData = simnet.getMapEntry(
      "tic-tac-toe",
      "move-history",
      Cl.tuple({ "game-id": Cl.uint(0), "move-number": Cl.uint(0) })
    );

    // Verify the move data exists and has correct structure
    expect(moveData).not.toBeNone();
    
    // Extract and verify individual fields
    const move = (moveData as any).value.data;
    
    expect(move.player).toEqual(Cl.principal(alice));
    expect(move["move-index"]).toEqual(Cl.uint(0));
    expect(move["move-value"]).toEqual(Cl.uint(1));
    expect(move["block-height"].type).toBe(Cl.uint(1).type);
    expect(Number(move["block-height"].value)).toBeGreaterThan(0);
  });

  it("records move history when player joins", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);

    // Check that second move was recorded
    const moveData = simnet.getMapEntry(
      "tic-tac-toe",
      "move-history",
      Cl.tuple({ "game-id": Cl.uint(0), "move-number": Cl.uint(1) })
    );

    expect(moveData).not.toBeNone();
    
    const move = (moveData as any).value.data;
    
    expect(move.player).toEqual(Cl.principal(bob));
    expect(move["move-index"]).toEqual(Cl.uint(1));
    expect(move["move-value"]).toEqual(Cl.uint(2));
    expect(move["block-height"].type).toBe(Cl.uint(1).type);
    expect(Number(move["block-height"].value)).toBeGreaterThan(0);
  });

  it("records move history during gameplay", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);
    play(2, 1, alice);

    // Check that third move was recorded
    const moveData = simnet.getMapEntry(
      "tic-tac-toe",
      "move-history",
      Cl.tuple({ "game-id": Cl.uint(0), "move-number": Cl.uint(2) })
    );

    expect(moveData).not.toBeNone();
    
    const move = (moveData as any).value.data;
    
    expect(move.player).toEqual(Cl.principal(alice));
    expect(move["move-index"]).toEqual(Cl.uint(2));
    expect(move["move-value"]).toEqual(Cl.uint(1));
    expect(move["block-height"].type).toBe(Cl.uint(1).type);
    expect(Number(move["block-height"].value)).toBeGreaterThan(0);
  });

  it("tracks complete game history", () => {
    // Play a complete game
    createGame(100, 0, 1, alice);  // Move 0: Alice at position 0
    joinGame(3, 2, bob);            // Move 1: Bob at position 3
    play(1, 1, alice);              // Move 2: Alice at position 1
    play(4, 2, bob);                // Move 3: Bob at position 4
    play(2, 1, alice);              // Move 4: Alice at position 2 (Alice wins: 0,1,2)

    // Verify all moves were recorded using the read-only function
    const move0Result = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move",
      [Cl.uint(0), Cl.uint(0)],
      alice
    );
    expect(move0Result.result).not.toBeNone();

    const move1Result = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move",
      [Cl.uint(0), Cl.uint(1)],
      alice
    );
    expect(move1Result.result).not.toBeNone();

    const move2Result = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move",
      [Cl.uint(0), Cl.uint(2)],
      alice
    );
    expect(move2Result.result).not.toBeNone();

    const move3Result = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move",
      [Cl.uint(0), Cl.uint(3)],
      alice
    );
    expect(move3Result.result).not.toBeNone();

    const move4Result = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move",
      [Cl.uint(0), Cl.uint(4)],
      alice
    );
    expect(move4Result.result).not.toBeNone();

    // Verify move 5 doesn't exist (game ended at move 4)
    const move5Result = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move",
      [Cl.uint(0), Cl.uint(5)],
      alice
    );
    expect(move5Result.result).toBeNone();
  });

  it("correctly retrieves move via get-move function", () => {
    createGame(100, 4, 1, alice);  // Alice plays center (index 4)

    const { result } = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move",
      [Cl.uint(0), Cl.uint(0)],
      alice
    );

    expect(result).not.toBeNone();
    
    const move = (result as any).value.data;
    
    expect(move.player).toEqual(Cl.principal(alice));
    expect(move["move-index"]).toEqual(Cl.uint(4));
    expect(move["move-value"]).toEqual(Cl.uint(1));
    expect(move["block-height"].type).toBe(Cl.uint(1).type);
    expect(Number(move["block-height"].value)).toBeGreaterThan(0);
  });

  it("returns none for non-existent move", () => {
    createGame(100, 0, 1, alice);

    // Try to get move 10 (doesn't exist)
    const { result } = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move",
      [Cl.uint(0), Cl.uint(10)],
      alice
    );

    expect(result).toBeNone();
  });

  it("correctly reports move count via get-move-count", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);
    play(2, 1, alice);

    const { result } = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move-count",
      [Cl.uint(0)],
      alice
    );

    expect(result).toBeOk(Cl.uint(3));  // 3 moves made
  });

  it("returns 0 move count for non-existent game", () => {
    const { result } = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move-count",
      [Cl.uint(999)],  // Game doesn't exist
      alice
    );

    expect(result).toBeOk(Cl.uint(0));
  });

  it("tracks moves across multiple games independently", () => {
    // Create and play two games
    createGame(100, 0, 1, alice);  // Game 0
    createGame(100, 4, 1, bob);    // Game 1

    // Check game 0 move 0
    const game0Move = simnet.getMapEntry(
      "tic-tac-toe",
      "move-history",
      Cl.tuple({ "game-id": Cl.uint(0), "move-number": Cl.uint(0) })
    );
    
    expect(game0Move).not.toBeNone();
    
    const move0 = (game0Move as any).value.data;
    
    expect(move0.player).toEqual(Cl.principal(alice));
    expect(move0["move-index"]).toEqual(Cl.uint(0));
    expect(move0["move-value"]).toEqual(Cl.uint(1));
    expect(move0["block-height"].type).toBe(Cl.uint(1).type);
    expect(Number(move0["block-height"].value)).toBeGreaterThan(0);

    // Check game 1 move 0
    const game1Move = simnet.getMapEntry(
      "tic-tac-toe",
      "move-history",
      Cl.tuple({ "game-id": Cl.uint(1), "move-number": Cl.uint(0) })
    );
    
    expect(game1Move).not.toBeNone();
    
    const move1 = (game1Move as any).value.data;
    
    expect(move1.player).toEqual(Cl.principal(bob));
    expect(move1["move-index"]).toEqual(Cl.uint(4));
    expect(move1["move-value"]).toEqual(Cl.uint(1));
    expect(move1["block-height"].type).toBe(Cl.uint(1).type);
    expect(Number(move1["block-height"].value)).toBeGreaterThan(0);
  });

  it("increments move count correctly throughout game", () => {
    createGame(100, 0, 1, alice);
    
    // After creation, move count should be 1
    let moveCount = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move-count",
      [Cl.uint(0)],
      alice
    );
    expect(moveCount.result).toBeOk(Cl.uint(1));

    joinGame(1, 2, bob);
    
    // After join, move count should be 2
    moveCount = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move-count",
      [Cl.uint(0)],
      alice
    );
    expect(moveCount.result).toBeOk(Cl.uint(2));

    play(2, 1, alice);
    
    // After play, move count should be 3
    moveCount = simnet.callReadOnlyFn(
      "tic-tac-toe",
      "get-move-count",
      [Cl.uint(0)],
      alice
    );
    expect(moveCount.result).toBeOk(Cl.uint(3));
  });
});