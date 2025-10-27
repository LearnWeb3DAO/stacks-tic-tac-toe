import { PlayGame } from "@/components/play-game";
import { GameHistory } from "@/components/game-history";
import { MoveReplay } from "@/components/move-replay";
import { getGame, getGameHistory } from "@/lib/contract";

type Params = Promise<{ gameId: string }>;

export default async function GamePage({ params }: { params: Params }) {
  const gameId = (await params).gameId;
  const game = await getGame(parseInt(gameId));
  
  if (!game) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h1 className="text-2xl font-bold text-red-500">Game not found</h1>
        <p className="text-gray-500">The game ID {gameId} does not exist.</p>
      </div>
    );
  }

  // Fetch game history
  const history = await getGameHistory(parseInt(gameId));

  return (
    <section className="flex flex-col items-center py-20 gap-12">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold">Game #{gameId}</h1>
        <span className="text-sm text-gray-500">
          Play the game or review the move history
        </span>
      </div>

      {/* Main game board and controls */}
      <PlayGame game={game} />

      {/* Move History Section */}
      {history.length > 0 && (
        <>
          <hr className="w-full max-w-4xl border-gray-700" />
          
          {/* Move Replay Animation */}
          <div className="w-full flex justify-center">
            <MoveReplay history={history} />
          </div>

          <hr className="w-full max-w-4xl border-gray-700" />

          {/* Detailed Move History Table */}
          <GameHistory 
            history={history}
            playerOne={game["player-one"]}
            playerTwo={game["player-two"]}
          />
        </>
      )}
    </section>
  );
}