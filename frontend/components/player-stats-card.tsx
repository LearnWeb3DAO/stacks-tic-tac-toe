"use client";

import { LeaderboardEntry } from "@/lib/contract";
import { abbreviateAddress, formatStx } from "@/lib/stx-utils";

type PlayerStatsCardProps = {
  entry: LeaderboardEntry;
  rank: number;
  category: "wins" | "winRate" | "winnings" | "streak";
};

export function PlayerStatsCard({ entry, rank, category }: PlayerStatsCardProps) {
  const getRankDisplay = () => {
    if (rank === 1) return "🥇 #1";
    if (rank === 2) return "🥈 #2";
    if (rank === 3) return "🥉 #3";
    return `#${rank}`;
  };

  const getCategoryValue = () => {
    switch (category) {
      case "wins":
        return `${entry.stats["games-won"]} wins`;
      case "winRate":
        return `${entry.winRate.toFixed(1)}% win rate`;
      case "winnings":
        return `${formatStx(entry.stats["total-winnings"])} STX earned`;
      case "streak":
        return `${entry.stats["current-win-streak"]} win streak`;
      default:
        return "";
    }
  };

  const netEarnings = entry.stats["total-winnings"] - entry.stats["total-losses"];

  return (
    <div className="bg-gradient-to-r from-blue-900 to-purple-900 p-6 rounded-lg border border-blue-500/30">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-xl font-bold text-white">Your Stats</h3>
          <p className="text-blue-300">{abbreviateAddress(entry.player)}</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-yellow-400">{getRankDisplay()}</div>
          <div className="text-sm text-gray-300">{getCategoryValue()}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-white">{entry.stats["games-played"]}</div>
          <div className="text-xs text-gray-400">Games Played</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-400">{entry.stats["games-won"]}</div>
          <div className="text-xs text-gray-400">Wins</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-blue-400">{entry.winRate.toFixed(1)}%</div>
          <div className="text-xs text-gray-400">Win Rate</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-orange-400">
            {entry.stats["current-win-streak"]}
            {entry.stats["current-win-streak"] > 0 && " 🔥"}
          </div>
          <div className="text-xs text-gray-400">Current Streak</div>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-gray-600">
        <div className="flex justify-between items-center text-sm">
          <span className="text-gray-400">Net Earnings:</span>
          <span className={`font-bold ${netEarnings >= 0 ? "text-green-400" : "text-red-400"}`}>
            {netEarnings >= 0 ? "+" : ""}{formatStx(netEarnings)} STX
          </span>
        </div>
        <div className="flex justify-between items-center text-sm mt-1">
          <span className="text-gray-400">Best Streak:</span>
          <span className="text-yellow-400 font-bold">{entry.stats["best-win-streak"]}</span>
        </div>
      </div>
    </div>
  );
}
