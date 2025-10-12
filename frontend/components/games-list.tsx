"use client";

import { useEffect, useMemo, useState } from "react";
import { getAllGames, type Game } from "@/lib/contract";
import { formatStx } from "@/lib/stx-utils";
import Link from "next/link";
import { useStacks } from "@/hooks/use-stacks";

export function GamesList() {
  const { userData } = useStacks();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchGames() {
      try {
        const allGames = await getAllGames();
        setGames(allGames);
      } catch (error) {
        console.error("Error fetching games:", error);
        setGames([]);
      } finally {
        setLoading(false);
      }
    }

    fetchGames();

    // Refresh games every 10 seconds
    const interval = setInterval(fetchGames, 10000);
    return () => clearInterval(interval);
  }, []);

  // Filter games by user
  const myGames = useMemo(() => {
    if (!userData || !games) return [];
    const userAddress = userData.profile.stxAddress.testnet;
    return games.filter(
      (game) =>
        game.playerOne === userAddress ||
        game.playerTwo === userAddress
    );
  }, [games, userData]);

  // Active games are games waiting for a second player or in progress
  const activeGames = useMemo(() => {
    if (!games) return [];
    return games.filter((game) => game.winner === null);
  }, [games]);

  // Ended games are games in which the winner has been decided
  const endedGames = useMemo(() => {
    if (!games) return [];
    return games.filter((game) => game.winner !== null);
  }, [games]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="flex items-center gap-2">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
          <p className="text-gray-400">Loading games...</p>
        </div>
      </div>
    );
  }

  if (!games || games.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 border border-gray-700 rounded-lg bg-gray-900">
        <p className="text-gray-400 text-lg">No games found</p>
        <p className="text-gray-500 text-sm mt-2">
          Be the first to create a game!
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* My Games Section */}
      {userData && myGames.length > 0 && (
        <div>
          <h3 className="text-xl font-bold mb-3">My Games ({myGames.length})</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myGames.map((game) => (
              <GameCard key={game.id} game={game} isMyGame={true} />
            ))}
          </div>
        </div>
      )}

      {/* Active Games Section */}
      {activeGames.length > 0 && (
        <div>
          <h3 className="text-xl font-bold mb-3">
            Active Games ({activeGames.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </div>
      )}

      {/* Ended Games Section */}
      {endedGames.length > 0 && (
        <div>
          <h3 className="text-xl font-bold mb-3">
            Finished Games ({endedGames.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {endedGames.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

interface GameCardProps {
  game: Game;
  isMyGame?: boolean;
}

function GameCard({ game, isMyGame = false }: GameCardProps) {
  const { userData } = useStacks();
  const userAddress = userData?.profile.stxAddress.testnet;

  const gameStatus = game.winner
    ? "Finished"
    : game.playerTwo
    ? "In Progress"
    : "Waiting for Player";

  const isWaitingForPlayer = !game.playerTwo && !game.winner;
  const canJoin =
    isWaitingForPlayer &&
    userAddress &&
    game.playerOne !== userAddress;

  const isMyTurn =
    userAddress &&
    ((game.isPlayerOneTurn && game.playerOne === userAddress) ||
      (!game.isPlayerOneTurn && game.playerTwo === userAddress));

  return (
    <Link
      href={`/game/${game.id}`}
      className="block p-4 border border-gray-700 rounded-lg bg-gray-900 hover:bg-gray-800 hover:border-blue-500 transition-all"
    >
      <div className="flex flex-col gap-2">
        {/* Game ID and Status */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-blue-400">
            Game #{game.id}
          </span>
          <span
            className={`text-xs px-2 py-1 rounded ${
              game.winner
                ? "bg-gray-700 text-gray-300"
                : game.playerTwo
                ? "bg-green-900 text-green-300"
                : "bg-yellow-900 text-yellow-300"
            }`}
          >
            {gameStatus}
          </span>
        </div>

        {/* Bet Amount */}
        <div className="text-sm">
          <span className="text-gray-400">Bet:</span>{" "}
          <span className="font-semibold text-orange-400">
            {formatStx(game.betAmount)} STX
          </span>
        </div>

        {/* Players */}
        <div className="flex flex-col gap-1 text-xs">
          <div className="flex items-center gap-1">
            <span className="text-blue-400">X:</span>
            <span className="text-gray-300 truncate">
              {game.playerOne.substring(0, 10)}...
            </span>
            {userAddress === game.playerOne && (
              <span className="text-green-400">(You)</span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <span className="text-red-400">O:</span>
            {game.playerTwo ? (
              <>
                <span className="text-gray-300 truncate">
                  {game.playerTwo.substring(0, 10)}...
                </span>
                {userAddress === game.playerTwo && (
                  <span className="text-green-400">(You)</span>
                )}
              </>
            ) : (
              <span className="text-gray-500 italic">Waiting...</span>
            )}
          </div>
        </div>

        {/* Winner */}
        {game.winner && (
          <div className="mt-2 p-2 bg-yellow-900/20 border border-yellow-700 rounded">
            <span className="text-xs text-yellow-300">
              🏆 Winner: {game.winner.substring(0, 10)}...
              {userAddress === game.winner && " (You!)"}
            </span>
          </div>
        )}

        {/* Action Hints */}
        {!game.winner && (
          <div className="mt-2">
            {canJoin && (
              <span className="text-xs text-green-400">
                💡 Click to join this game
              </span>
            )}
            {isMyTurn && (
              <span className="text-xs text-blue-400">
                ⏰ Your turn to play!
              </span>
            )}
            {isMyGame && !isMyTurn && game.playerTwo && (
              <span className="text-xs text-gray-400">
                ⏳ Waiting for opponent...
              </span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}