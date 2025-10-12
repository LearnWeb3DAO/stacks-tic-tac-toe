"use client";

import { useEffect, useState } from "react";
import { getPlayerStats, getWinRate, type PlayerStats } from "@/lib/contract";
import { useStacks } from "@/hooks/use-stacks";
import { formatStx } from "@/lib/stx-utils";

/**
 * Leaderboard component that displays player statistics
 * Shows games played, win rate, W/L record, and financial stats
 */
export function Leaderboard() {
  const { userData } = useStacks();
  const [stats, setStats] = useState<PlayerStats | null>(null);
  const [winRate, setWinRate] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      if (!userData) {
        setLoading(false);
        return;
      }

      const address = userData.profile.stxAddress.testnet;

      try {
        const [playerStats, playerWinRate] = await Promise.all([
          getPlayerStats(address),
          getWinRate(address),
        ]);

        setStats(playerStats);
        setWinRate(playerWinRate);
      } catch (error) {
        console.error("Error fetching leaderboard stats:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, [userData]);

  // Not connected state
  if (!userData) {
    return (
      <div className="border border-gray-700 rounded-lg p-6 bg-gray-900 w-full max-w-4xl">
        <h2 className="text-2xl font-bold mb-4">Your Stats</h2>
        <p className="text-gray-400">Connect your wallet to see your stats</p>
      </div>
    );
  }

  // Loading state
  if (loading) {
    return (
      <div className="border border-gray-700 rounded-lg p-6 bg-gray-900 w-full max-w-4xl">
        <h2 className="text-2xl font-bold mb-4">Your Stats</h2>
        <div className="flex items-center gap-2">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
          <p className="text-gray-400">Loading stats...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (!stats) {
    return (
      <div className="border border-gray-700 rounded-lg p-6 bg-gray-900 w-full max-w-4xl">
        <h2 className="text-2xl font-bold mb-4">Your Stats</h2>
        <p className="text-red-400">Error loading stats. Please try again.</p>
      </div>
    );
  }

  // Calculate derived stats
  const losses = stats.gamesPlayed - stats.gamesWon;
  const winLossRatio =
    stats.gamesPlayed > 0 ? `${stats.gamesWon}W - ${losses}L` : "0W - 0L";

  const netProfit = stats.totalStxEarned - stats.totalStxWagered;
  const isProfitable = netProfit > 0;

  return (
    <div className="border border-gray-700 rounded-lg p-6 bg-gray-900 w-full max-w-4xl">
      <h2 className="text-2xl font-bold mb-6">Your Stats</h2>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {/* Games Played */}
        <div className="bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition-colors">
          <p className="text-gray-400 text-sm mb-1">Games Played</p>
          <p className="text-3xl font-bold text-blue-400">
            {stats.gamesPlayed}
          </p>
        </div>

        {/* Win Rate */}
        <div className="bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition-colors">
          <p className="text-gray-400 text-sm mb-1">Win Rate</p>
          <p className="text-3xl font-bold text-green-400">
            {winRate.toFixed(2)}%
          </p>
        </div>

        {/* W/L Record */}
        <div className="bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition-colors">
          <p className="text-gray-400 text-sm mb-1">W/L Record</p>
          <p className="text-2xl font-bold text-white">{winLossRatio}</p>
        </div>

        {/* Net Profit/Loss */}
        <div className="bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition-colors">
          <p className="text-gray-400 text-sm mb-1">Net Profit</p>
          <p
            className={`text-2xl font-bold ${
              isProfitable ? "text-green-400" : "text-red-400"
            }`}
          >
            {isProfitable ? "+" : ""}
            {formatStx(netProfit)} STX
          </p>
        </div>

        {/* Total Wagered */}
        <div className="bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition-colors">
          <p className="text-gray-400 text-sm mb-1">Total Wagered</p>
          <p className="text-xl font-bold text-orange-400">
            {formatStx(stats.totalStxWagered)} STX
          </p>
        </div>

        {/* Total Earned */}
        <div className="bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition-colors">
          <p className="text-gray-400 text-sm mb-1">Total Earned</p>
          <p className="text-xl font-bold text-green-400">
            {formatStx(stats.totalStxEarned)} STX
          </p>
        </div>
      </div>

      {/* Additional info for new players */}
      {stats.gamesPlayed === 0 && (
        <div className="mt-4 p-3 bg-blue-900/20 border border-blue-700 rounded-lg">
          <p className="text-sm text-blue-300">
            💡 Play your first game to start tracking your stats!
          </p>
        </div>
      )}
    </div>
  );
}