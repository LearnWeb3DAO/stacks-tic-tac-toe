import { STACKS_TESTNET } from "@stacks/network";
import {
  BooleanCV,
  cvToValue,
  fetchCallReadOnlyFunction,
  ListCV,
  OptionalCV,
  PrincipalCV,
  principalCV,
  TupleCV,
  uintCV,
  UIntCV,
} from "@stacks/transactions";

// Use environment variable or default to a test address
const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM";
const CONTRACT_NAME = "tic-tac-toe-v2";

// Always use testnet since our contract is deployed there
const NETWORK = STACKS_TESTNET;

type GameCV = {
  "player-one": PrincipalCV;
  "player-two": OptionalCV<PrincipalCV>;
  "is-player-one-turn": BooleanCV;
  "bet-amount": UIntCV;
  board: ListCV<UIntCV>;
  winner: OptionalCV<PrincipalCV>;
};

export type Game = {
  id: number;
  "player-one": string;
  "player-two": string | null;
  "is-player-one-turn": boolean;
  "bet-amount": number;
  board: number[];
  winner: string | null;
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

export async function getAllGames(): Promise<Game[]> {
  try {
    // Fetch the latest-game-id from the contract
    const latestGameIdCV = (await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: "get-latest-game-id",
      functionArgs: [],
      senderAddress: CONTRACT_ADDRESS,
      network: NETWORK,
    })) as UIntCV;

    // Convert the uintCV to a JS/TS number type
    const latestGameId = parseInt(latestGameIdCV.value.toString());

    // Loop from 0 to latestGameId-1 and fetch the game details for each game
    const games: Game[] = [];
    for (let i = 0; i < latestGameId; i++) {
      const game = await getGame(i);
      if (game) games.push(game);
    }
    return games;
  } catch (error) {
    console.error("Error fetching games:", error);
    console.log("Contract Address:", CONTRACT_ADDRESS);
    console.log("Contract Name:", CONTRACT_NAME);
    // Return empty array if contract is not deployed or accessible
    return [];
  }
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

// Leaderboard and Player Stats Types
export type PlayerStats = {
  "games-played": number;
  "games-won": number;
  "games-lost": number;
  "games-drawn": number;
  "total-winnings": number;
  "total-losses": number;
  "current-win-streak": number;
  "best-win-streak": number;
  "join-timestamp": number;
};

export type LeaderboardEntry = {
  player: string;
  stats: PlayerStats;
  winRate: number;
};

// Leaderboard Functions
export async function getPlayerStats(playerAddress: string): Promise<PlayerStats | null> {
  try {
    const statsCV = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: "get-player-stats",
      functionArgs: [principalCV(playerAddress)],
      senderAddress: CONTRACT_ADDRESS,
      network: NETWORK,
    }) as OptionalCV<TupleCV>;

    if (statsCV.type === "none") return null;
    if (statsCV.value.type !== "tuple") return null;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const statsData = (statsCV.value as any).data;
    return {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      "games-played": parseInt((statsData["games-played"] as any).value.toString()),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      "games-won": parseInt((statsData["games-won"] as any).value.toString()),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      "games-lost": parseInt((statsData["games-lost"] as any).value.toString()),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      "games-drawn": parseInt((statsData["games-drawn"] as any).value.toString()),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      "total-winnings": parseInt((statsData["total-winnings"] as any).value.toString()),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      "total-losses": parseInt((statsData["total-losses"] as any).value.toString()),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      "current-win-streak": parseInt((statsData["current-win-streak"] as any).value.toString()),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      "best-win-streak": parseInt((statsData["best-win-streak"] as any).value.toString()),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      "join-timestamp": parseInt((statsData["join-timestamp"] as any).value.toString()),
    };
  } catch (error) {
    console.error("Error fetching player stats:", error);
    return null;
  }
}

export async function getRegisteredPlayers(): Promise<string[]> {
  try {
    const response = await fetchCallReadOnlyFunction({
      contractAddress: CONTRACT_ADDRESS,
      contractName: CONTRACT_NAME,
      functionName: "get-registered-players",
      functionArgs: [],
      senderAddress: CONTRACT_ADDRESS,
      network: NETWORK,
    });

    // Handle the response structure properly
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const playersCV = response as any;
    
    // Check if it's a list and has the list property
    if (playersCV && playersCV.list && Array.isArray(playersCV.list)) {
      return playersCV.list.map((player: any) => player.value);
    }
    
    // If it's an empty list, return empty array
    return [];
  } catch (error) {
    console.error("Error fetching registered players:", error);
    return [];
  }
}

export async function getLeaderboardByWins(): Promise<LeaderboardEntry[]> {
  try {
    const players = await getRegisteredPlayers();
    const leaderboard: LeaderboardEntry[] = [];

    for (const player of players) {
      const stats = await getPlayerStats(player);
      if (stats) {
        const winRate = stats["games-played"] > 0 
          ? (stats["games-won"] / stats["games-played"]) * 100 
          : 0;
        
        leaderboard.push({
          player,
          stats,
          winRate,
        });
      }
    }

    // Sort by games won (descending)
    return leaderboard.sort((a, b) => b.stats["games-won"] - a.stats["games-won"]);
  } catch (error) {
    console.error("Error fetching leaderboard by wins:", error);
    return [];
  }
}

export async function getLeaderboardByWinRate(): Promise<LeaderboardEntry[]> {
  try {
    const players = await getRegisteredPlayers();
    const leaderboard: LeaderboardEntry[] = [];

    for (const player of players) {
      const stats = await getPlayerStats(player);
      if (stats && stats["games-played"] >= 3) { // Only include players with at least 3 games
        const winRate = (stats["games-won"] / stats["games-played"]) * 100;
        
        leaderboard.push({
          player,
          stats,
          winRate,
        });
      }
    }

    // Sort by win rate (descending)
    return leaderboard.sort((a, b) => b.winRate - a.winRate);
  } catch (error) {
    console.error("Error fetching leaderboard by win rate:", error);
    return [];
  }
}

export async function getLeaderboardByWinnings(): Promise<LeaderboardEntry[]> {
  try {
    const players = await getRegisteredPlayers();
    const leaderboard: LeaderboardEntry[] = [];

    for (const player of players) {
      const stats = await getPlayerStats(player);
      if (stats) {
        const winRate = stats["games-played"] > 0 
          ? (stats["games-won"] / stats["games-played"]) * 100 
          : 0;
        
        leaderboard.push({
          player,
          stats,
          winRate,
        });
      }
    }

    // Sort by total winnings (descending)
    return leaderboard.sort((a, b) => b.stats["total-winnings"] - a.stats["total-winnings"]);
  } catch (error) {
    console.error("Error fetching leaderboard by winnings:", error);
    return [];
  }
}

export async function getLeaderboardByStreak(): Promise<LeaderboardEntry[]> {
  try {
    const players = await getRegisteredPlayers();
    const leaderboard: LeaderboardEntry[] = [];

    for (const player of players) {
      const stats = await getPlayerStats(player);
      if (stats) {
        const winRate = stats["games-played"] > 0 
          ? (stats["games-won"] / stats["games-played"]) * 100 
          : 0;
        
        leaderboard.push({
          player,
          stats,
          winRate,
        });
      }
    }

    // Sort by current win streak (descending)
    return leaderboard.sort((a, b) => b.stats["current-win-streak"] - a.stats["current-win-streak"]);
  } catch (error) {
    console.error("Error fetching leaderboard by streak:", error);
    return [];
  }
}
