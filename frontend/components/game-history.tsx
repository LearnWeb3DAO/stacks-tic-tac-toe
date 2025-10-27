"use client";

import { MoveHistoryEntry } from "@/lib/contract";
import { abbreviateAddress } from "@/lib/stx-utils";
import Link from "next/link";

interface GameHistoryProps {
  history: MoveHistoryEntry[];
  playerOne: string;
  playerTwo: string | null;
}

export function GameHistory({ history, playerOne, playerTwo }: GameHistoryProps) {
  if (history.length === 0) {
    return (
      <div className="text-gray-500 text-center py-4">
        No moves recorded yet
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl">
      <h2 className="text-2xl font-bold mb-4">Game History</h2>
      
      <div className="bg-gray-800 rounded-lg overflow-hidden">
        <div className="grid grid-cols-5 gap-2 p-4 bg-gray-900 font-semibold text-sm">
          <div>Move #</div>
          <div>Player</div>
          <div>Symbol</div>
          <div>Position</div>
          <div>Block</div>
        </div>

        {history.map((move) => {
          const isPlayerOne = move.player === playerOne;
          const playerName = isPlayerOne ? "Player 1" : "Player 2";
          const symbol = move.moveValue === 1 ? "X" : "O";
          const symbolColor = move.moveValue === 1 ? "text-blue-400" : "text-red-400";
          
          // Convert move index to board position (e.g., 0 = "Top-Left", 4 = "Center")
          const positions = [
            "Top-Left", "Top-Center", "Top-Right",
            "Mid-Left", "Center", "Mid-Right",
            "Bottom-Left", "Bottom-Center", "Bottom-Right"
          ];
          const position = positions[move.moveIndex];

          return (
            <div
              key={move.moveNumber}
              className="grid grid-cols-5 gap-2 p-4 border-t border-gray-700 hover:bg-gray-750 transition-colors"
            >
              <div className="font-mono">{move.moveNumber + 1}</div>
              
              <div>
                <Link
                  href={`https://explorer.hiro.so/address/${move.player}?chain=testnet`}
                  target="_blank"
                  className="hover:underline text-blue-400"
                >
                  {abbreviateAddress(move.player)}
                </Link>
                <div className="text-xs text-gray-500">{playerName}</div>
              </div>

              <div className={`font-bold text-xl ${symbolColor}`}>
                {symbol}
              </div>

              <div className="text-sm">
                {position}
                <div className="text-xs text-gray-500">Cell {move.moveIndex}</div>
              </div>

              <Link
                href={`https://explorer.hiro.so/block/${move.blockHeight}?chain=testnet`}
                target="_blank"
                className="text-sm hover:underline text-blue-400"
              >
                {move.blockHeight}
              </Link>
            </div>
          );
        })}
      </div>

      <div className="mt-4 text-sm text-gray-500">
        Total moves: {history.length}
      </div>
    </div>
  );
}