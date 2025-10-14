"use client";

import { Game, Move } from "@/lib/contract";
import { GameBoard } from "./game-board";
import { abbreviateAddress, explorerAddress, formatStx } from "@/lib/stx-utils";
import Link from "next/link";
import { useStacks } from "@/hooks/use-stacks";
import { useState } from "react";

interface PlayGameProps {
  game: Game;
}

export function PlayGame({ game }: PlayGameProps) {
  const {
    userData,
    handleJoinGame,
    handlePlayGame,
    handleRequestUndo,
    handleApproveUndo,
  } = useStacks();
  const [board, setBoard] = useState(game.board);
  const [playedMoveIndex, setPlayedMoveIndex] = useState(-1);
  if (!userData) return null;

  const myAddress = userData.profile.stxAddress.testnet;
  const isPlayerOne = myAddress === game["player-one"];
  const isPlayerTwo = myAddress === game["player-two"];

  const isJoinable = game["player-two"] === null && !isPlayerOne;
  const isJoinedAlready = isPlayerOne || isPlayerTwo;
  const nextMove = game["is-player-one-turn"] ? Move.X : Move.O;
  const isMyTurn = (game["is-player-one-turn"] && isPlayerOne) || (!game["is-player-one-turn"] && isPlayerTwo);
  const isGameOver = game.winner !== null;

  // Undo feature state
  const undoRequestedByOpponent = game["undo-requester"] !== null && game["undo-requester"] !== myAddress;
  const iJustMoved = !isMyTurn && isJoinedAlready && !isGameOver;
  const undoRequestIsPending = game["undo-requester"] !== null;

  function onCellClick(index: number) {
    if (undoRequestedByOpponent) return; // Don't allow moves if opponent is requesting undo
    const tempBoard = [...game.board];
    tempBoard[index] = nextMove;
    setBoard(tempBoard);
    setPlayedMoveIndex(index);
  }

  return (
    <div className="flex flex-col gap-4 w-[400px]">
      <GameBoard
        board={board}
        onCellClick={onCellClick}
        nextMove={nextMove}
        cellClassName="size-32 text-6xl"
      />

      <div className="flex flex-col gap-2">
        {/* Game Info unchanged */}
      </div>

      {/* Undo Request UI */}
      {undoRequestedByOpponent && !isGameOver && (
        <div className="p-4 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 flex flex-col gap-2">
          <p className="font-bold">Undo Request</p>
          <p>Your opponent wants to undo their last move.</p>
          <button
            onClick={() => handleApproveUndo(game.id)}
            className="bg-yellow-500 text-white px-4 py-2 rounded self-start"
          >
            Approve Undo
          </button>
        </div>
      )}

      {isJoinable && (
        <button
          onClick={() => handleJoinGame(game.id, playedMoveIndex, nextMove)}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Join Game
        </button>
      )}

      {isMyTurn && !undoRequestIsPending && (
        <button
          onClick={() => handlePlayGame(game.id, playedMoveIndex, nextMove)}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Play
        </button>
      )}

      {iJustMoved && !undoRequestIsPending && (
        <button
          onClick={() => handleRequestUndo(game.id)}
          className="bg-gray-500 text-white px-4 py-2 rounded"
        >
          Request Undo
        </button>
      )}

      {isJoinedAlready && !isMyTurn && !isGameOver && !undoRequestIsPending && (
        <div className="text-gray-500">Waiting for opponent to play...</div>
      )}
    </div>
  );
}
