"use client";

enum Move {
  Empty = 0,
  X = 1,
  O = 2,
}

export interface GameBoardProps {
  board: number[];
  onCellClick?: (index: number) => void;
  nextMove?: number;
  cellClassName?: string;
  disabled?: boolean;
}

export function GameBoard({
  board,
  onCellClick,
  nextMove,
  cellClassName = "size-24 text-4xl",
  disabled = false,
}: GameBoardProps) {
  const renderCell = (cell: number) => {
    if (cell === Move.X) return "X";
    if (cell === Move.O) return "O";
    return "";
  };

  return (
    <div className="grid grid-cols-3 gap-2">
      {board.map((cell, index) => (
        <button
          key={index}
          type="button"
          disabled={disabled || cell !== Move.Empty}
          className={`
            ${cellClassName}
            border-2 border-gray-700 rounded-lg
            font-bold
            group
            transition-all
            ${
              cell === Move.Empty && !disabled
                ? "hover:bg-gray-800 hover:border-blue-500 cursor-pointer"
                : "cursor-not-allowed"
            }
            ${cell === Move.X ? "text-blue-400" : ""}
            ${cell === Move.O ? "text-red-400" : ""}
            ${cell === Move.Empty ? "text-gray-700" : ""}
          `}
          onClick={() => onCellClick?.(index)}
        >
          {cell === Move.Empty ? (
            <span className="hidden group-hover:block text-gray-500">
              {nextMove === Move.X ? "X" : nextMove === Move.O ? "O" : ""}
            </span>
          ) : (
            renderCell(cell)
          )}
        </button>
      ))}
    </div>
  );
}