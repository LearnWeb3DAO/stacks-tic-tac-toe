"use client";

import { LeaderboardTabs } from "@/components/leaderboard-tabs";
import { 
  getLeaderboardByWins, 
  getLeaderboardByWinRate, 
  getLeaderboardByWinnings, 
  getLeaderboardByStreak,
  type LeaderboardEntry
} from "@/lib/contract";
import { useEffect, useState } from "react";

export default function LeaderboardPage() {
  const [leaderboardData, setLeaderboardData] = useState<{
    byWins: LeaderboardEntry[];
    byWinRate: LeaderboardEntry[];
    byWinnings: LeaderboardEntry[];
    byStreak: LeaderboardEntry[];
  }>({
    byWins: [],
    byWinRate: [],
    byWinnings: [],
    byStreak: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLeaderboardData() {
      try {
        // Fetch all leaderboard data in parallel
        const [
          leaderboardByWins,
          leaderboardByWinRate,
          leaderboardByWinnings,
          leaderboardByStreak
        ] = await Promise.all([
          getLeaderboardByWins(),
          getLeaderboardByWinRate(),
          getLeaderboardByWinnings(),
          getLeaderboardByStreak()
        ]);

        setLeaderboardData({
          byWins: leaderboardByWins,
          byWinRate: leaderboardByWinRate,
          byWinnings: leaderboardByWinnings,
          byStreak: leaderboardByStreak,
        });
      } catch (error) {
        console.error("Error fetching leaderboard data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchLeaderboardData();
  }, []);

  if (loading) {
    return (
      <section className="flex flex-col items-center py-20">
        <div className="text-center mb-20">
          <h1 className="text-4xl font-bold">Leaderboard 🏆</h1>
          <span className="text-sm text-gray-500">
            Loading leaderboard data...
          </span>
        </div>
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </section>
    );
  }

  return (
    <section className="flex flex-col items-center py-20">
      <div className="text-center mb-20">
        <h1 className="text-4xl font-bold">Leaderboard 🏆</h1>
        <span className="text-sm text-gray-500">
          Top players in the Tic Tac Toe arena
        </span>
      </div>

      <LeaderboardTabs 
        leaderboardByWins={leaderboardData.byWins}
        leaderboardByWinRate={leaderboardData.byWinRate}
        leaderboardByWinnings={leaderboardData.byWinnings}
        leaderboardByStreak={leaderboardData.byStreak}
      />
    </section>
  );
}
