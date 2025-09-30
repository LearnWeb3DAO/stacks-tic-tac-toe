"use client";

import { LeaderboardEntry } from "@/lib/contract";
import { abbreviateAddress, formatStx } from "@/lib/stx-utils";

type LeaderboardTableProps = {
  entries: LeaderboardEntry[];
  category: "wins" | "winRate" | "winnings" | "streak";
  currentUser?: string;
};

export function LeaderboardTable({ entries, category, currentUser }: LeaderboardTableProps) {
  const getDisplayValue = (entry: LeaderboardEntry) => {
    switch (category) {
      case "wins":
        return entry.stats["games-won"];
      case "winRate":
        return `${entry.winRate.toFixed(1)}%`;
      case "winnings":
        return `${formatStx(entry.stats["total-winnings"])} STX`;
      case "streak":
        return entry.stats["current-win-streak"];
      default:
        return "-";
    }
  };

  const getCategoryLabel = () => {
    switch (category) {
      case "wins":
        return "Wins";
      case "winRate":
        return "Win Rate";
      case "winnings":
        return "Total Winnings";
      case "streak":
        return "Current Streak";
      default:
        return "Value";
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return "🥇";
      case 2:
        return "🥈";
      case 3:
        return "🥉";
      default:
        return `#${rank}`;
    }
  };

  if (entries.length === 0) {
    return (
      <div className="text-center py-12 border rounded-lg">
        <p className="text-gray-500 mb-4">
          No players found for this category yet.
        </p>
        <p className="text-sm text-gray-600">
          {category === "winRate" 
            ? "Players need at least 3 games to appear in win rate rankings."
            : "Start playing to see the leaderboard!"
          }
        </p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-700">
            <tr>
              <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Rank</th>
              <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Player</th>
              <th className="px-6 py-4 text-center text-sm font-medium text-gray-300">{getCategoryLabel()}</th>
              <th className="px-6 py-4 text-center text-sm font-medium text-gray-300">Games</th>
              <th className="px-6 py-4 text-center text-sm font-medium text-gray-300">W/L/D</th>
              <th className="px-6 py-4 text-center text-sm font-medium text-gray-300">Win Rate</th>
              <th className="px-6 py-4 text-center text-sm font-medium text-gray-300">Best Streak</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700">
            {entries.slice(0, 50).map((entry, index) => {
              const rank = index + 1;
              const isCurrentUser = currentUser === entry.player;
              
              return (
                <tr 
                  key={entry.player} 
                  className={`hover:bg-gray-700 transition-colors ${
                    isCurrentUser ? "bg-blue-900/30 border-l-4 border-blue-500" : ""
                  }`}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <span className="text-lg font-bold">
                        {getRankIcon(rank)}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div>
                        <div className={`text-sm font-medium ${
                          isCurrentUser ? "text-blue-400" : "text-white"
                        }`}>
                          {abbreviateAddress(entry.player)}
                          {isCurrentUser && (
                            <span className="ml-2 text-xs bg-blue-500 px-2 py-1 rounded">
                              You
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="text-sm font-bold text-white">
                      {getDisplayValue(entry)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="text-sm text-gray-300">
                      {entry.stats["games-played"]}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="text-sm text-gray-300">
                      <span className="text-green-400">{entry.stats["games-won"]}</span>
                      /
                      <span className="text-red-400">{entry.stats["games-lost"]}</span>
                      /
                      <span className="text-yellow-400">{entry.stats["games-drawn"]}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="text-sm text-gray-300">
                      {entry.winRate.toFixed(1)}%
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="text-sm text-gray-300">
                      {entry.stats["best-win-streak"]}
                      {entry.stats["current-win-streak"] > 0 && (
                        <span className="ml-1 text-orange-400">
                          🔥{entry.stats["current-win-streak"]}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      {entries.length > 50 && (
        <div className="px-6 py-4 bg-gray-700 text-center text-sm text-gray-400">
          Showing top 50 players. Total: {entries.length} players
        </div>
      )}
    </div>
  );
}
