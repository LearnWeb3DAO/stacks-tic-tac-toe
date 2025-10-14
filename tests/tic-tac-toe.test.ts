import { Cl } from "@stacks/transactions";
import { describe, expect, it } from "vitest";

const accounts = simnet.getAccounts();
const alice = accounts.get("wallet_1")!;
const bob = accounts.get("wallet_2")!;
const charlie = accounts.get("wallet_3")!;

// --- Helper Functions ---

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

function joinGame(moveIndex: number, move: number, user: string) {
  // Hardcoding game-id to 0 for simplicity in this test suite
  return simnet.callPublicFn(
    "tic-tac-toe",
    "join-game",
    [Cl.uint(0), Cl.uint(moveIndex), Cl.uint(move)],
    user
  );
}

function play(moveIndex: number, move: number, user: string) {
  // Hardcoding game-id to 0 for simplicity in this test suite
  return simnet.callPublicFn(
    "tic-tac-toe",
    "play",
    [Cl.uint(0), Cl.uint(moveIndex), Cl.uint(move)],
    user
  );
}

// New helper functions for undo
function requestUndo(user: string) {
  return simnet.callPublicFn("tic-tac-toe", "request-undo", [Cl.uint(0)], user);
}

function approveUndo(user: string) {
  return simnet.callPublicFn("tic-tac-toe", "approve-undo", [Cl.uint(0)], user);
}

// --- Main Test Suite ---

describe("Tic Tac Toe Original Tests", () => {
  it("allows game creation", () => {
    const { result, events } = createGame(100, 0, 1, alice);
    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(2);
  });

  it("allows game joining", () => {
    createGame(100, 0, 1, alice);
    const { result, events } = joinGame(1, 2, bob);
    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(2);
  });

  it("allows game playing", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);
    const { result, events } = play(2, 1, alice);
    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(1);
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

  // --- Updated Tests with new game state ---

  it("allows player one to win", () => {
    createGame(100, 0, 1, alice);
    joinGame(3, 2, bob);
    play(1, 1, alice);
    play(4, 2, bob);
    const { result, events } = play(2, 1, alice);

    expect(result).toBeOk(Cl.uint(0));
    expect(events.length).toBe(2);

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
        // New fields
        "undo-requester": Cl.none(),
        "last-move-position": Cl.some(Cl.uint(2)),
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
    expect(events.length).toBe(2);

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
        // New fields
        "undo-requester": Cl.none(),
        "last-move-position": Cl.some(Cl.uint(5)),
      })
    );
  });
});

// --- New Test Suite for Undo Feature ---

describe("Undo Feature Tests", () => {
  it("allows a player to request and approve an undo", () => {
    // Setup game
    createGame(100, 0, 1, alice); // P1 (alice) plays at 0
    joinGame(1, 2, bob); // P2 (bob) plays at 1
    play(2, 1, alice); // P1 (alice) plays at 2. Board: [X, O, X, _, _, _, _, _, _]

    // Alice requests to undo her last move
    let requestResult = requestUndo(alice);
    expect(requestResult.result).toBeOk(Cl.bool(true));

    // Check game state to ensure request was registered
    let gameData = simnet.getMapEntry("tic-tac-toe", "games", Cl.uint(0));
    const gameDataTuple = Cl.tuple({
      "player-one": Cl.principal(alice),
      "player-two": Cl.some(Cl.principal(bob)),
      "is-player-one-turn": Cl.bool(false),
      "bet-amount": Cl.uint(100),
      board: Cl.list([
        Cl.uint(1),
        Cl.uint(2),
        Cl.uint(1),
        Cl.uint(0),
        Cl.uint(0),
        Cl.uint(0),
        Cl.uint(0),
        Cl.uint(0),
        Cl.uint(0),
      ]),
      winner: Cl.none(),
      "undo-requester": Cl.some(Cl.principal(alice)),
      "last-move-position": Cl.some(Cl.uint(2)),
    });
    expect(gameData).toBeSome(gameDataTuple);

    // Bob approves the undo
    let approveResult = approveUndo(bob);
    expect(approveResult.result).toBeOk(Cl.bool(true));

    // Check final game state
    gameData = simnet.getMapEntry("tic-tac-toe", "games", Cl.uint(0));
    expect(gameData).toBeSome(
      Cl.tuple({
        "player-one": Cl.principal(alice),
        "player-two": Cl.some(Cl.principal(bob)),
        "is-player-one-turn": Cl.bool(true), // Turn is back to Alice
        "bet-amount": Cl.uint(100),
        board: Cl.list([
          Cl.uint(1),
          Cl.uint(2),
          Cl.uint(0),
          Cl.uint(0),
          Cl.uint(0),
          Cl.uint(0),
          Cl.uint(0),
          Cl.uint(0),
          Cl.uint(0),
        ]), // Position 2 is empty again
        winner: Cl.none(),
        "undo-requester": Cl.none(),
        "last-move-position": Cl.none(),
      })
    );
  });

  it("implicitly denies an undo request if the other player makes a move", () => {
    // Setup
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);
    play(2, 1, alice);

    // Alice requests undo
    requestUndo(alice);

    // Bob makes a move instead of approving
    play(3, 2, bob); // Bob plays at 3

    // Check game state
    const gameData = simnet.getMapEntry("tic-tac-toe", "games", Cl.uint(0));
    expect(gameData).toBeSome(
      Cl.tuple({
        "player-one": Cl.principal(alice),
        "player-two": Cl.some(Cl.principal(bob)),
        "is-player-one-turn": Cl.bool(true),
        "bet-amount": Cl.uint(100),
        board: Cl.list([
          Cl.uint(1),
          Cl.uint(2),
          Cl.uint(1),
          Cl.uint(2),
          Cl.uint(0),
          Cl.uint(0),
          Cl.uint(0),
          Cl.uint(0),
          Cl.uint(0),
        ]),
        winner: Cl.none(),
        "undo-requester": Cl.none(), // Undo request is cleared
        "last-move-position": Cl.some(Cl.uint(3)), // Last move is now Bob's
      })
    );
  });

  it("does not allow a player to request undo if it is not their turn to do so", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);
    play(2, 1, alice); // Alice's move, now it's Bob's turn

    // Bob tries to request an undo (he didn't make the last move)
    const { result } = requestUndo(bob);
    expect(result).toBeErr(Cl.uint(107)); // ERR_CANNOT_REQUEST_UNDO
  });

  it("does not allow a player to approve an undo if they are not the current player", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);
    play(2, 1, alice);

    requestUndo(alice); // Alice requests undo, it's Bob's turn to approve

    // Alice tries to approve her own request
    const { result } = approveUndo(alice);
    expect(result).toBeErr(Cl.uint(108)); // ERR_CANNOT_APPROVE_UNDO
  });

  it("does not allow a non-player to request or approve an undo", () => {
    createGame(100, 0, 1, alice);
    joinGame(1, 2, bob);
    play(2, 1, alice);
    requestUndo(alice);

    // Charlie (not in the game) tries to approve
    const { result } = approveUndo(charlie);
    expect(result).toBeErr(Cl.uint(108));
  });
});