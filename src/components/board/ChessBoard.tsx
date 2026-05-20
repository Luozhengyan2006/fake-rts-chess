import type { BoardSquare, GameState, PieceId } from "@/features/game/types";
import { BOARD_SIZE } from "@/features/game/types";
import { pieceLabel, sameSquare, pieceUnicode } from "@/features/game/systems/spatial";

import type { MovementOrder } from "@/features/game/types";

type ChessBoardProps = {
  gameState: GameState;
  selectedPieceId: PieceId | null;
  onPieceDragStart: (pieceId: PieceId) => void;
  onSquareDrop: (pieceId: PieceId, square: BoardSquare) => void;
  legalTargets?: BoardSquare[];
  movingOrders?: MovementOrder[];
  showMoveBadges?: boolean;
};

function isLightSquare(file: number, rank: number): boolean {
  return (file + rank) % 2 === 0;
}

function findPieceAtSquare(state: GameState, square: BoardSquare) {
  return state.pieces.find((piece) => sameSquare(piece.square, square));
}

function fileLabel(file: number): string {
  return String.fromCharCode(65 + file);
}

export function ChessBoard({
  gameState,
  selectedPieceId,
  onPieceDragStart,
  onSquareDrop,
  legalTargets,
  movingOrders = [],
  showMoveBadges = true
}: ChessBoardProps) {
  const squares: BoardSquare[] = [];

  for (let rank = BOARD_SIZE - 1; rank >= 0; rank -= 1) {
    for (let file = 0; file < BOARD_SIZE; file += 1) {
      squares.push({ file, rank });
    }
  }

  return (
    <div className="board">
      {squares.map((square) => {
        const piece = findPieceAtSquare(gameState, square);
        const selected = piece && piece.id === selectedPieceId;

        const isLegal = Boolean(legalTargets && legalTargets.some((t) => t.file === square.file && t.rank === square.rank));

        return (
          <div
            key={`${square.file}-${square.rank}`}
            className={`square ${isLightSquare(square.file, square.rank) ? "light" : "dark"} ${isLegal ? "highlight" : ""}`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const pieceId = event.dataTransfer?.getData("text/plain");
              if (!pieceId) return;
              onSquareDrop(pieceId, square);
            }}
          >
            {square.rank === 0 ? <span className="file-tag">{fileLabel(square.file)}</span> : null}
            {square.file === 0 ? <span className="rank-tag">{square.rank + 1}</span> : null}
            {piece ? (
              <div
                className={`piece ${piece.team}`}
                style={selected ? { outline: "3px solid var(--accent)" } : undefined}
                draggable={!piece.isMoving}
                onDragStart={(e) => {
                  e.dataTransfer?.setData("text/plain", piece.id);
                  onPieceDragStart(piece.id);
                }}
                title={`${piece.team} ${piece.type}`}
              >
                <span className="piece-glyph">{pieceUnicode(piece.type, piece.team)}</span>
                {showMoveBadges && piece.isMoving ? (() => {
                  const order = movingOrders.find((o) => o.pieceId === piece.id && o.active);
                  if (!order) return null;
                  const remaining = order.path.length - order.nextIndex;
                  return (
                    <span className="moving-badge">
                      {order.nextIndex}/{order.path.length}
                    </span>
                  );
                })() : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
