"use client";

import { useState } from "react";
import { LeaderboardEntry } from "@/lib/contract";
import { LeaderboardTable } from "./leaderboard-table";
import { PlayerStatsCard } from "./player-stats-card";
import { useStacks } from "@/hooks/use-stacks";

type LeaderboardTabsProps = {
  leaderboardByWins: LeaderboardEntry[];
  leaderboardByWinRate: LeaderboardEntry[];
  leaderboardByWinnings: LeaderboardEntry[];
  leaderboardByStreak: LeaderboardEntry[];
};

type TabType = "wins" | "winRate" | "winnings" | "streak";

export function LeaderboardTabs({
  leaderboardByWins,
  leaderboardByWinRate,
  leaderboardByWinnings,
  leaderboardByStreak,
}: LeaderboardTabsProps) {
  const [activeTab, setActiveTab] = useState<TabType>("wins");
  const { userData } = useStacks();

  const tabs = [
    { id: "wins" as TabType, label: "Most Wins", icon: "🏆", data: leaderboardByWins },
    { id: "winRate" as TabType, label: "Win Rate", icon: "📊", data: leaderboardByWinRate },
    { id: "winnings" as TabType, label: "Top Earners", icon: "💰", data: leaderboardByWinnings },
    { id: "streak" as TabType, label: "Win Streak", icon: "🔥", data: leaderboardByStreak },
  ];

  const currentData = tabs.find(tab => tab.id === activeTab)?.data || [];

  // Find current user's stats if they're logged in
  const userStats = userData 
    ? currentData.find(entry => entry.player === userData.profile.stxAddress.testnet)
    : null;

  return (
    <div className="w-full max-w-6xl space-y-8">
      {/* User Stats Card */}
      {userData && userStats && (
        <PlayerStatsCard 
          entry={userStats} 
          rank={currentData.findIndex(entry => entry.player === userData.profile.stxAddress.testnet) + 1}
          category={activeTab}
        />
      )}

      {/* Tab Navigation */}
      <div className="flex flex-wrap justify-center gap-2 mb-8">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors ${
              activeTab === tab.id
                ? "bg-blue-500 text-white"
                : "bg-gray-800 text-gray-300 hover:bg-gray-700"
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Leaderboard Table */}
      <LeaderboardTable 
        entries={currentData} 
        category={activeTab}
        currentUser={userData?.profile.stxAddress.testnet}
      />

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-8">
        <div className="bg-gray-800 p-4 rounded-lg text-center">
          <div className="text-2xl font-bold text-blue-400">{leaderboardByWins.length}</div>
          <div className="text-sm text-gray-400">Total Players</div>
        </div>
        <div className="bg-gray-800 p-4 rounded-lg text-center">
          <div className="text-2xl font-bold text-green-400">
            {leaderboardByWins.reduce((sum, entry) => sum + entry.stats["games-played"], 0)}
          </div>
          <div className="text-sm text-gray-400">Total Games</div>
        </div>
        <div className="bg-gray-800 p-4 rounded-lg text-center">
          <div className="text-2xl font-bold text-yellow-400">
            {Math.max(...leaderboardByStreak.map(entry => entry.stats["current-win-streak"]), 0)}
          </div>
          <div className="text-sm text-gray-400">Longest Streak</div>
        </div>
        <div className="bg-gray-800 p-4 rounded-lg text-center">
          <div className="text-2xl font-bold text-purple-400">
            {leaderboardByWinnings.length > 0 
              ? (leaderboardByWinnings[0].stats["total-winnings"] / 1000000).toFixed(2)
              : "0"
            } STX
          </div>
          <div className="text-sm text-gray-400">Top Earnings</div>
        </div>
      </div>
    </div>
  );
}
