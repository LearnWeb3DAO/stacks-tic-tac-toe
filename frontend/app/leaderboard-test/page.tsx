"use client";

import { LeaderboardTabs } from "@/components/leaderboard-tabs";
import { mockLeaderboardData } from "@/lib/mock-data";

export default function LeaderboardTestPage() {
  return (
    <section className="flex flex-col items-center py-20">
      <div className="text-center mb-20">
        <h1 className="text-4xl font-bold">Leaderboard Test 🏆</h1>
        <span className="text-sm text-gray-500">
          Testing with mock data - All features should work
        </span>
      </div>

      <LeaderboardTabs 
        leaderboardByWins={mockLeaderboardData.byWins}
        leaderboardByWinRate={mockLeaderboardData.byWinRate}
        leaderboardByWinnings={mockLeaderboardData.byWinnings}
        leaderboardByStreak={mockLeaderboardData.byStreak}
      />
    </section>
  );
}
