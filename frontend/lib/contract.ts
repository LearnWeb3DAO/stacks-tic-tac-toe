import { STACKS_TESTNET } from "@stacks/network";
import {
  Cl,
  cvToValue,
  fetchCallReadOnlyFunction,
  principalCV,
  uintCV,
} from "@stacks/transactions";

export enum Move {
  Empty = 0,
  X = 1,
  O = 2,
}

const CONTRACT_ADDRESS = "ST2W503WN2GB06DKWDMV8DWJSF4CX1RYR0D2E81JG";
const CONTRACT_NAME = "tic-tac-toe";

export type Game = {
  id: number;
  playerOne: string;
  playerTwo: string | null;
  isPlayerOneTurn: boolean;
  betAmount: number;
  board: number[];
  winner: string | null;
};

export type PlayerStats = {
  gamesPlayed: number;
  gamesWon: number;
  totalStxEarned: number;
  totalStxWagered: number;
};

/**
 * Fetches all games from the blockchain
 */
export async function getAllGames() {
  try {
    const latestGameId = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: "get-latest-game-id",
      functionArgs: [],
      senderAddress: CONTRACT_ADDRESS,
      network: STACKS_TESTNET,
    });

    if (latestGameId.type !== "uint") {
      return [];
    }

    const totalGames = parseInt(latestGameId.value.toString());
    const games: Game[] = [];

    for (let i = 0; i < totalGames; i++) {
      const gameData = await fetchCallReadOnlyFunction({
        contractAddress: CONTRACT_ADDRESS,
        contractName: CONTRACT_NAME,
        functionName: "get-game",
        functionArgs: [uintCV(i)],
        senderAddress: CONTRACT_ADDRESS,
        network: STACKS_TESTNET,
      });

      if (gameData.type === "some" && gameData.value.type === "tuple") {
        const game = cvToValue(gameData.value);
        games.push({
          id: i,
          playerOne: game["player-one"],
          playerTwo: game["player-two"] || null,
          isPlayerOneTurn: game["is-player-one-turn"],
          betAmount: parseInt(game["bet-amount"]),
          board: game.board.map((v: any) => parseInt(v)),
          winner: game.winner || null,
        });
      }
    }

    return games;
  } catch (error) {
    console.error("Error fetching games:", error);
    return [];
  }
}

/**
 * Fetches a specific game by ID
 */
export async function getGame(gameId: number) {
  try {
    const gameData = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: "get-game",
      functionArgs: [uintCV(gameId)],
      senderAddress: CONTRACT_ADDRESS,
      network: STACKS_TESTNET,
    });

    if (gameData.type === "some" && gameData.value.type === "tuple") {
      const game = cvToValue(gameData.value);
      return {
        id: gameId,
        playerOne: game["player-one"],
        playerTwo: game["player-two"] || null,
        isPlayerOneTurn: game["is-player-one-turn"],
        betAmount: parseInt(game["bet-amount"]),
        board: game.board.map((v: any) => parseInt(v)),
        winner: game.winner || null,
      };
    }

    return null;
  } catch (error) {
    console.error("Error fetching game:", error);
    return null;
  }
}

/**
 * Creates transaction options for creating a new game
 */
export function createGameTxOptions(
  betAmount: number,
  moveIndex: number,
  move: number
) {
  return {
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "create-game",
    functionArgs: [uintCV(betAmount), uintCV(moveIndex), uintCV(move)],
  };
}

/**
 * Creates transaction options for joining a game
 */
export function joinGameTxOptions(
  gameId: number,
  moveIndex: number,
  move: number
) {
  return {
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "join-game",
    functionArgs: [uintCV(gameId), uintCV(moveIndex), uintCV(move)],
  };
}

/**
 * Creates transaction options for playing a move
 */
export function playMoveTxOptions(
  gameId: number,
  moveIndex: number,
  move: number
) {
  return {
    contractAddress: CONTRACT_ADDRESS,
    contractName: CONTRACT_NAME,
    functionName: "play",
    functionArgs: [uintCV(gameId), uintCV(moveIndex), uintCV(move)],
  };
}

// ============================================
// LEADERBOARD FUNCTIONS
// ============================================

/**
 * Fetches leaderboard statistics for a specific player
 * @param playerAddress - The Stacks address of the player
 * @returns PlayerStats object or null if error
 */
export async function getPlayerStats(
  playerAddress: string
): Promise<PlayerStats | null> {
  try {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: "get-leaderboard-stats",
      functionArgs: [principalCV(playerAddress)],
      senderAddress: CONTRACT_ADDRESS,
      network: STACKS_TESTNET,
    });

    if (result.type !== "ok") return null;
    if (result.value.type !== "tuple") return null;

    const stats = result.value.value as any;

    return {
      gamesPlayed: parseInt(stats["games-played"].value.toString()),
      gamesWon: parseInt(stats["games-won"].value.toString()),
      totalStxEarned: parseInt(stats["total-stx-earned"].value.toString()),
      totalStxWagered: parseInt(stats["total-stx-wagered"].value.toString()),
    };
  } catch (error) {
    console.error("Error fetching player stats:", error);
    return null;
  }
}

/**
 * Fetches the win rate for a specific player
 * @param playerAddress - The Stacks address of the player
 * @returns Win rate as a percentage (0-100) or 0 if error
 */
export async function getWinRate(playerAddress: string): Promise<number> {
  try {
    const result = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: "get-win-rate",
      functionArgs: [principalCV(playerAddress)],
      senderAddress: CONTRACT_ADDRESS,
      network: STACKS_TESTNET,
    });

    if (result.type !== "ok") return 0;
    if (result.value.type !== "uint") return 0;

    // Convert from precision of 10000 to percentage (0-100)
    return parseInt(result.value.value.toString()) / 100;
  } catch (error) {
    console.error("Error fetching win rate:", error);
    return 0;
  }
}