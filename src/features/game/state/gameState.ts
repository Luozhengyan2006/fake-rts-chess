import type { BoardSquare, GameState, PieceId, MovementOrder, Piece, Team } from "@/features/game/types";
import { squareToAlgebraic, isLegalTarget, computePath, algebraicToSquare, piecesToFen } from "@/features/game/engine/chessEngine";

export function issueMoveOrder(previous: GameState, pieceId: PieceId, target: BoardSquare): GameState {
  const piece = previous.pieces.find((candidate) => candidate.id === pieceId);
  if (!piece) return previous;

  // Only allow issuing orders for the side whose turn it currently is.
  if (piece.team !== previous.turn) return previous;

  // TimeChess mode: explicit castling disable.
  if (piece.type === "king" && Math.abs(target.file - piece.square.file) === 2) {
    return previous;
  }

  const fromCoord = squareToAlgebraic(piece.square);
  const toCoord = squareToAlgebraic(target);

  // validate using chess.js move generation (without applying)
  if (!isLegalTarget(previous.fen, fromCoord, toCoord)) return previous;

  // compute per-step path (algebraic squares)
  const pathAlgebraic = computePath(previous.fen, fromCoord, toCoord);
  const path: BoardSquare[] = pathAlgebraic.map((a) => algebraicToSquare(a));

  const order: MovementOrder = {
    pieceId,
    path,
    nextIndex: 0,
    issuedAtTimeUnit: previous.timeUnit,
    active: true
  };

  // Mark piece as moving
  const updatedPieces = previous.pieces.map((p) =>
    p.id === pieceId ? { ...p, isMoving: true } : p
  );

  return {
    ...previous,
    pieces: updatedPieces,
    movingOrders: [...previous.movingOrders, order]
  };
}

export function tickGameState(previous: GameState): GameState {
  // Execute ALL moving orders each tick (both teams advance together).
  // Control alternates per tick (Scheme B). Each click on "Next Step" advances a turn-step.
  if (previous.movingOrders.length === 0) {
    return previous;
  }

  const orders = [...previous.movingOrders].sort((a, b) => {
    if (a.issuedAtTimeUnit !== b.issuedAtTimeUnit) return a.issuedAtTimeUnit - b.issuedAtTimeUnit;
    return a.pieceId.localeCompare(b.pieceId);
  });

  const pieces: Piece[] = previous.pieces.map((p) => ({ ...p }));
  const remainingOrders: MovementOrder[] = [];

  const findPieceIndex = (id: string) => pieces.findIndex((p) => p.id === id);

  // Execute all active orders
  for (const ord of orders) {
    if (!ord.active) continue;
    const idx = findPieceIndex(ord.pieceId);
    if (idx === -1) continue; // piece no longer exists

    const piece = pieces[idx];
    if (ord.nextIndex >= ord.path.length) continue; // already done

    const nextSquare = ord.path[ord.nextIndex];
    const occupantIndex = pieces.findIndex((p) => p.square.file === nextSquare.file && p.square.rank === nextSquare.rank);

    // blocked by friendly
    if (occupantIndex !== -1 && pieces[occupantIndex].team === piece.team) {
      // abort: do not re-add the order
      continue;
    }

    // pawn forward blocked handling: if pawn and moving straight forward into occupied square -> abort
    const isPawn = piece.type === "pawn";
    if (isPawn && occupantIndex !== -1) {
      // check if forward move (same file)
      if (ord.path[ord.nextIndex].file === piece.square.file) {
        // cannot capture forward -> abort
        continue;
      }
    }

    // perform step: remove captured enemy if present
    if (occupantIndex !== -1 && pieces[occupantIndex].team !== piece.team) {
      // remove captured piece
      pieces.splice(occupantIndex, 1);
    }

    // move piece to nextSquare
    const movingIdx = findPieceIndex(ord.pieceId);
    if (movingIdx === -1) continue;
    const movingPiece = pieces[movingIdx];

    // Auto-promote pawn when reaching promotion rank
    let movedPiece = { ...movingPiece, square: { file: nextSquare.file, rank: nextSquare.rank } };
    if (movedPiece.type === "pawn" && (nextSquare.rank === 0 || nextSquare.rank === 7)) {
      movedPiece = { ...movedPiece, type: "queen" };
    }

    pieces[movingIdx] = movedPiece;

    // advance order
    const nextIdx = ord.nextIndex + 1;
    if (nextIdx < ord.path.length) {
      remainingOrders.push({ ...ord, nextIndex: nextIdx, active: true });
    }
    // if nextIdx >= path.length, order is complete and not re-added
  }

  const allRemainingOrders = remainingOrders;

  // Update isMoving status for each piece based on whether it has active orders
  const activePieceIds = new Set(allRemainingOrders.map((ord) => ord.pieceId));
  const finalPieces = pieces.map((p) => ({
    ...p,
    isMoving: activePieceIds.has(p.id)
  }));

  const newTurn: Team = previous.turn === "white" ? "black" : "white";
  const newFen = piecesToFen(finalPieces, newTurn);

  return {
    ...previous,
    timeUnit: previous.timeUnit + 1,
    pieces: finalPieces,
    movingOrders: allRemainingOrders,
    fen: newFen,
    turn: newTurn
  };
}
