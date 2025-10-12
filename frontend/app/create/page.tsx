"use client";

import { GameBoard } from "@/components/game-board";
import { GamesList } from "@/components/games-list";
import { useStacks } from "@/hooks/use-stacks";
import { Move } from "@/lib/contract";
import { useState } from "react";

export default function CreateGame() {
  const { userData, handleCreateGame } = useStacks();
  const [betAmount, setBetAmount] = useState<number>(100);
  const [board, setBoard] = useState<number[]>(Array(9).fill(Move.Empty));
  const [firstMove, setFirstMove] = useState<number | null>(null);

  const onCellClick = (index: number) => {
    if (board[index] !== Move.Empty) return;
    if (firstMove !== null) return; // Only allow one move

    const newBoard = [...board];
    newBoard[index] = Move.X;
    setBoard(newBoard);
    setFirstMove(index);
  };

  const onCreateGame = async () => {
    if (!userData) {
      alert("Please connect your wallet first");
      return;
    }

    if (firstMove === null) {
      alert("Please make your first move by clicking a cell");
      return;
    }

    if (betAmount <= 0) {
      alert("Bet amount must be greater than 0");
      return;
    }

    try {
      await handleCreateGame(betAmount, firstMove, Move.X);
      // Reset board after successful transaction
      setBoard(Array(9).fill(Move.Empty));
      setFirstMove(null);
    } catch (error) {
      console.error("Error creating game:", error);
    }
  };

  const resetBoard = () => {
    setBoard(Array(9).fill(Move.Empty));
    setFirstMove(null);
  };

  if (!userData) {
    return (
      <main className="flex min-h-screen flex-col items-center gap-8 p-24">
        <h1 className="text-3xl font-bold">Create New Game</h1>
        <p className="text-gray-400">Connect your wallet to create a game</p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center gap-8 p-24">
      <h1 className="text-3xl font-bold">Create New Game</h1>

      <div className="flex flex-col items-center gap-6 p-8 border border-gray-700 rounded-lg bg-gray-900">
        <div className="flex flex-col gap-2 w-full">
          <label className="text-sm font-semibold">Bet Amount (microSTX)</label>
          <input
            type="number"
            value={betAmount}
            onChange={(e) => setBetAmount(parseInt(e.target.value) || 0)}
            className="px-4 py-2 rounded-lg bg-gray-800 border border-gray-700 text-white"
            placeholder="Enter bet amount"
            min="1"
          />
          <p className="text-xs text-gray-400">
            {betAmount / 1_000_000} STX (1 STX = 1,000,000 microSTX)
          </p>
        </div>

        <div className="flex flex-col items-center gap-4">
          <p className="text-sm text-gray-400">
            Make your first move as X (click any cell)
          </p>
          <GameBoard
            board={board}
            onCellClick={onCellClick}
            nextMove={Move.X}
            cellClassName="size-32 text-6xl"
          />
        </div>

        <div className="flex gap-4">
          <button
            onClick={resetBoard}
            className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
          >
            Reset Board
          </button>
          <button
            onClick={onCreateGame}
            disabled={firstMove === null}
            className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold disabled:bg-gray-700 disabled:cursor-not-allowed transition-colors"
          >
            Create Game
          </button>
        </div>

        {firstMove !== null && (
          <p className="text-sm text-green-400">
            ✓ First move selected at position {firstMove}
          </p>
        )}
      </div>

      <div className="w-full max-w-6xl mt-8">
        <h2 className="text-2xl font-bold mb-4">All Games</h2>
        <GamesList />
      </div>
    </main>
  );
}