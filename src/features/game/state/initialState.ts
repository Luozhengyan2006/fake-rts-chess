import type { GameState } from "@/features/game/types";
import { initialFen, piecesFromFen } from "@/features/game/engine/chessEngine";

export function createInitialGameState(): GameState {
  const fen = initialFen();
  const pieces = piecesFromFen(fen);

  return {
    timeUnit: 0,
    fen,
    turn: "white",
    pieces,
    movingOrders: []
  };
}
