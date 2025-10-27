import { STACKS_TESTNET } from "@stacks/network";
import {
  BooleanCV,
  cvToValue,
  fetchCallReadOnlyFunction,
  ListCV,
  OptionalCV,
  PrincipalCV,
  TupleCV,
  uintCV,
  UIntCV,
} from "@stacks/transactions";

const CONTRACT_ADDRESS = "ST3P49R8XXQWG69S66MZASYPTTGNDKK0WW32RRJDN";
const CONTRACT_NAME = "tic-tac-toe";

type GameCV = {
  "player-one": PrincipalCV;
  "player-two": OptionalCV<PrincipalCV>;
  "is-player-one-turn": BooleanCV;
  "bet-amount": UIntCV;
  board: ListCV<UIntCV>;
  winner: OptionalCV<PrincipalCV>;
  "move-count": UIntCV;
};

export type Game = {
  id: number;
  "player-one": string;
  "player-two": string | null;
  "is-player-one-turn": boolean;
  "bet-amount": number;
  board: number[];
  winner: string | null;
  "move-count": number;
};

// NEW: TypeScript types for move history
export type MoveHistoryEntry = {
  player: string;
  moveIndex: number;
  moveValue: number; // 1 for X, 2 for O
  blockHeight: number;
  moveNumber: number;
};

export enum Move {
  EMPTY = 0,
  X = 1,
  O = 2,
}

export const EMPTY_BOARD = [
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
  Move.EMPTY,
];

// Helper function to add delay between API calls
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function getAllGames() {
  // Fetch the latest-game-id from the contract
  const latestGameIdCV = (await fetchCallReadOnlyFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "get-latest-game-id",
    functionArgs: [],
    senderAddress: CONTRACT_ADDRESS,
    network: STACKS_TESTNET,
  })) as UIntCV;

  // Convert the uintCV to a JS/TS number type
  const latestGameId = parseInt(latestGameIdCV.value.toString());

  // IMPORTANT: Limit to last 20 games to avoid rate limiting
  // For more games, users should upgrade their Hiro API plan
  const startId = Math.max(0, latestGameId - 20);
  
  // Loop and fetch the game details for recent games only
  // Add 500ms delay to avoid rate limiting (increased from 200ms)
  const games: Game[] = [];
  for (let i = startId; i < latestGameId; i++) {
    try {
      const game = await getGame(i);
      if (game) games.push(game);
      
      // Add 500ms delay between requests to avoid rate limiting
      if (i < latestGameId - 1) {
        await delay(500);
      }
    } catch (error) {
      console.error(`Failed to fetch game ${i}:`, error);
      // Continue fetching other games even if one fails
    }
  }
  return games;
}

export async function getGame(gameId: number) {
  // Use the get-game read only function to fetch the game details for the given gameId
  const gameDetails = await fetchCallReadOnlyFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "get-game",
    functionArgs: [uintCV(gameId)],
    senderAddress: CONTRACT_ADDRESS,
    network: STACKS_TESTNET,
  });

  const responseCV = gameDetails as OptionalCV<TupleCV<GameCV>>;
  // If we get back a none, then the game does not exist and we return null
  if (responseCV.type === "none") return null;
  // If we get back a value that is not a tuple, something went wrong and we return null
  if (responseCV.value.type !== "tuple") return null;

  // If we got back a GameCV tuple, we can convert it to a Game object
  const gameCV = responseCV.value.value;

  const game: Game = {
    id: gameId,
    "player-one": gameCV["player-one"].value,
    "player-two":
      gameCV["player-two"].type === "some"
        ? gameCV["player-two"].value.value
        : null,
    "is-player-one-turn": cvToValue(gameCV["is-player-one-turn"]),
    "bet-amount": parseInt(gameCV["bet-amount"].value.toString()),
    board: gameCV["board"].value.map((cell) => parseInt(cell.value.toString())),
    winner:
      gameCV["winner"].type === "some" ? gameCV["winner"].value.value : null,
    // Handle backward compatibility: old games won't have move-count
    "move-count": gameCV["move-count"] 
      ? parseInt(gameCV["move-count"].value.toString()) 
      : 0,
  };
  return game;
}

export async function createNewGame(
  betAmount: number,
  moveIndex: number,
  move: Move
) {
  const txOptions = {
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "create-game",
    functionArgs: [uintCV(betAmount), uintCV(moveIndex), uintCV(move)],
  };

  return txOptions;
}

export async function joinGame(gameId: number, moveIndex: number, move: Move) {
  const txOptions = {
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "join-game",
    functionArgs: [uintCV(gameId), uintCV(moveIndex), uintCV(move)],
  };

  return txOptions;
}

export async function play(gameId: number, moveIndex: number, move: Move) {
  const txOptions = {
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "play",
    functionArgs: [uintCV(gameId), uintCV(moveIndex), uintCV(move)],
  };

  return txOptions;
}

// NEW: Get a specific move from history
export async function getMove(gameId: number, moveNumber: number) {
  const moveData = await fetchCallReadOnlyFunction({
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "get-move",
    functionArgs: [uintCV(gameId), uintCV(moveNumber)],
    senderAddress: CONTRACT_ADDRESS,
    network: STACKS_TESTNET,
  });

  const responseCV = moveData as OptionalCV<TupleCV>;
  
  // If we get back a none, the move doesn't exist
  if (responseCV.type === "none") return null;
  // If we get back a value that is not a tuple, something went wrong
  if (responseCV.value.type !== "tuple") return null;

  const moveCV = responseCV.value.value as any;

  return {
    player: moveCV.player.value,
    moveIndex: parseInt(moveCV["move-index"].value.toString()),
    moveValue: parseInt(moveCV["move-value"].value.toString()),
    blockHeight: parseInt(moveCV["block-height"].value.toString()),
  };
}

// NEW: Get total move count for a game
export async function getMoveCount(gameId: number): Promise<number> {
  try {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: "get-move-count",
      functionArgs: [uintCV(gameId)],
      senderAddress: CONTRACT_ADDRESS,
      network: STACKS_TESTNET,
    });

    // The result is wrapped in a response CV (ok/err)
    if (result.type !== "ok") return 0;
    if (result.value.type !== "uint") return 0;

    return parseInt(result.value.value.toString());
  } catch (error) {
    // Function doesn't exist in old contract - return 0
    console.warn("get-move-count not available in deployed contract");
    return 0;
  }
}

// NEW: Get complete game history (all moves)
export async function getGameHistory(gameId: number): Promise<MoveHistoryEntry[]> {
  const moveCount = await getMoveCount(gameId);
  const history: MoveHistoryEntry[] = [];

  for (let i = 0; i < moveCount; i++) {
    const move = await getMove(gameId, i);
    if (move) {
      history.push({
        ...move,
        moveNumber: i,
      });
    }
  }

  return history;
}