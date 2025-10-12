"use client";

import { useStacks } from "@/hooks/use-stacks";
import { Leaderboard } from "@/components/leaderboard";
import Link from "next/link";

export default function Home() {
  const { userData } = useStacks();

  return (
    <main className="flex min-h-screen flex-col items-center gap-8 p-8 md:p-24">
      {/* Welcome Header */}
      <div className="text-center mb-4">
        <h1 className="text-4xl md:text-5xl font-bold mb-2">
          Tic Tac Toe on Stacks
        </h1>
        <p className="text-gray-400 text-lg">
          Play, compete, and track your stats on-chain
        </p>
      </div>

      {/* Leaderboard Section */}
      <Leaderboard />

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 mt-4">
        <Link
          href="/create"
          className="bg-blue-500 hover:bg-blue-600 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-colors shadow-lg hover:shadow-xl"
        >
          🎮 Create New Game
        </Link>

        {userData && (
          <Link
            href="/create"
            className="bg-gray-700 hover:bg-gray-600 text-white px-8 py-4 rounded-lg font-semibold text-lg transition-colors"
          >
            📋 Browse & Create Games
          </Link>
        )}
      </div>

      {/* Info Card */}
      {!userData && (
        <div className="mt-8 p-6 bg-gray-800 border border-gray-700 rounded-lg max-w-2xl">
          <h3 className="text-xl font-bold mb-3">How to Play</h3>
          <ol className="list-decimal list-inside space-y-2 text-gray-300">
            <li>Connect your Stacks wallet</li>
            <li>Create a new game with your desired bet amount</li>
            <li>Share the game with a friend or wait for someone to join</li>
            <li>Take turns placing X's and O's</li>
            <li>Winner takes the pot! 🏆</li>
          </ol>
          <p className="mt-4 text-sm text-gray-400">
            All games and stats are tracked on-chain via smart contracts
          </p>
        </div>
      )}
    </main>
  );
}