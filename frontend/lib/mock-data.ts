import { LeaderboardEntry, PlayerStats } from './contract';

export const mockPlayerStats: PlayerStats = {
  "games-played": 15,
  "games-won": 10,
  "games-lost": 4,
  "games-drawn": 1,
  "total-winnings": 25000000, // 25 STX in microSTX
  "total-losses": 8000000,   // 8 STX in microSTX
  "current-win-streak": 3,
  "best-win-streak": 7,
  "join-timestamp": Date.now() - 86400000 * 30, // 30 days ago
};

export const mockLeaderboardData = {
  byWins: [
    {
      player: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
      stats: {
        "games-played": 25,
        "games-won": 20,
        "games-lost": 4,
        "games-drawn": 1,
        "total-winnings": 50000000,
        "total-losses": 10000000,
        "current-win-streak": 5,
        "best-win-streak": 12,
        "join-timestamp": Date.now() - 86400000 * 45,
      }
    },
    {
      player: "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG",
      stats: {
        "games-played": 18,
        "games-won": 15,
        "games-lost": 2,
        "games-drawn": 1,
        "total-winnings": 35000000,
        "total-losses": 5000000,
        "current-win-streak": 8,
        "best-win-streak": 10,
        "join-timestamp": Date.now() - 86400000 * 20,
      }
    },
    {
      player: "ST3PF13W7Z0RRM42A8VZRVFQ75SV1K26RXEP8YGKJ",
      stats: {
        "games-played": 12,
        "games-won": 8,
        "games-lost": 3,
        "games-drawn": 1,
        "total-winnings": 20000000,
        "total-losses": 7000000,
        "current-win-streak": 2,
        "best-win-streak": 6,
        "join-timestamp": Date.now() - 86400000 * 15,
      }
    }
  ] as LeaderboardEntry[],
  
  byWinRate: [
    {
      player: "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG",
      stats: {
        "games-played": 18,
        "games-won": 15,
        "games-lost": 2,
        "games-drawn": 1,
        "total-winnings": 35000000,
        "total-losses": 5000000,
        "current-win-streak": 8,
        "best-win-streak": 10,
        "join-timestamp": Date.now() - 86400000 * 20,
      }
    },
    {
      player: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
      stats: {
        "games-played": 25,
        "games-won": 20,
        "games-lost": 4,
        "games-drawn": 1,
        "total-winnings": 50000000,
        "total-losses": 10000000,
        "current-win-streak": 5,
        "best-win-streak": 12,
        "join-timestamp": Date.now() - 86400000 * 45,
      }
    }
  ] as LeaderboardEntry[],
  
  byWinnings: [
    {
      player: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
      stats: {
        "games-played": 25,
        "games-won": 20,
        "games-lost": 4,
        "games-drawn": 1,
        "total-winnings": 50000000,
        "total-losses": 10000000,
        "current-win-streak": 5,
        "best-win-streak": 12,
        "join-timestamp": Date.now() - 86400000 * 45,
      }
    },
    {
      player: "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG",
      stats: {
        "games-played": 18,
        "games-won": 15,
        "games-lost": 2,
        "games-drawn": 1,
        "total-winnings": 35000000,
        "total-losses": 5000000,
        "current-win-streak": 8,
        "best-win-streak": 10,
        "join-timestamp": Date.now() - 86400000 * 20,
      }
    }
  ] as LeaderboardEntry[],
  
  byStreak: [
    {
      player: "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG",
      stats: {
        "games-played": 18,
        "games-won": 15,
        "games-lost": 2,
        "games-drawn": 1,
        "total-winnings": 35000000,
        "total-losses": 5000000,
        "current-win-streak": 8,
        "best-win-streak": 10,
        "join-timestamp": Date.now() - 86400000 * 20,
      }
    },
    {
      player: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
      stats: {
        "games-played": 25,
        "games-won": 20,
        "games-lost": 4,
        "games-drawn": 1,
        "total-winnings": 50000000,
        "total-losses": 10000000,
        "current-win-streak": 5,
        "best-win-streak": 12,
        "join-timestamp": Date.now() - 86400000 * 45,
      }
    }
  ] as LeaderboardEntry[]
};
