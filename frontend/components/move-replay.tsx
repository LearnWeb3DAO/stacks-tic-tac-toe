"use client";

import { useState, useEffect } from "react";
import { MoveHistoryEntry, Move } from "@/lib/contract";
import { GameBoard } from "./game-board";

interface MoveReplayProps {
  history: MoveHistoryEntry[];
}

export function MoveReplay({ history }: MoveReplayProps) {
  const [currentMoveIndex, setCurrentMoveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [board, setBoard] = useState<Move[]>(Array(9).fill(Move.EMPTY));

  // Reconstruct board up to current move
  useEffect(() => {
    const newBoard = Array(9).fill(Move.EMPTY);
    
    for (let i = 0; i <= currentMoveIndex && i < history.length; i++) {
      const move = history[i];
      newBoard[move.moveIndex] = move.moveValue;
    }
    
    setBoard(newBoard);
  }, [currentMoveIndex, history]);

  // Auto-play functionality
  useEffect(() => {
    if (!isPlaying) return;

    if (currentMoveIndex >= history.length - 1) {
      setIsPlaying(false);
      return;
    }

    const timer = setTimeout(() => {
      setCurrentMoveIndex((prev) => prev + 1);
    }, 1000); // 1 second per move

    return () => clearTimeout(timer);
  }, [isPlaying, currentMoveIndex, history.length]);

  const handlePrevious = () => {
    setIsPlaying(false);
    setCurrentMoveIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setIsPlaying(false);
    setCurrentMoveIndex((prev) => Math.min(history.length - 1, prev + 1));
  };

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentMoveIndex(0);
  };

  if (history.length === 0) {
    return (
      <div className="text-gray-500 text-center py-4">
        No moves to replay
      </div>
    );
  }

  const currentMove = history[currentMoveIndex];
  const symbol = currentMove?.moveValue === 1 ? "X" : "O";

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <h2 className="text-2xl font-bold">Move Replay</h2>

      <div className="text-center">
        <div className="text-sm text-gray-500">
          Move {currentMoveIndex + 1} of {history.length}
        </div>
        {currentMove && (
          <div className="text-lg">
            <span className={currentMove.moveValue === 1 ? "text-blue-400" : "text-red-400"}>
              {symbol}
            </span>{" "}
            played at position {currentMove.moveIndex}
          </div>
        )}
      </div>

      <GameBoard
        board={board}
        cellClassName="size-24 text-4xl"
      />

      <div className="flex items-center gap-2">
        <button
          onClick={handleReset}
          disabled={currentMoveIndex === 0}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-not-allowed rounded"
        >
          ⏮️ Reset
        </button>

        <button
          onClick={handlePrevious}
          disabled={currentMoveIndex === 0}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-not-allowed rounded"
        >
          ⏪ Previous
        </button>

        <button
          onClick={handlePlayPause}
          disabled={currentMoveIndex >= history.length - 1 && !isPlaying}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-800 disabled:cursor-not-allowed rounded font-bold"
        >
          {isPlaying ? "⏸️ Pause" : "▶️ Play"}
        </button>

        <button
          onClick={handleNext}
          disabled={currentMoveIndex >= history.length - 1}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 disabled:bg-gray-800 disabled:cursor-not-allowed rounded"
        >
          Next ⏩
        </button>
      </div>

      <div className="w-full bg-gray-700 h-2 rounded-full overflow-hidden">
        <div
          className="bg-blue-500 h-full transition-all duration-300"
          style={{
            width: `${((currentMoveIndex + 1) / history.length) * 100}%`,
          }}
        />
      </div>
    </div>
  );
}