"use client";

import { useCallback, useMemo, useState } from "react";
import { ChessBoard } from "@/components/board/ChessBoard";
import { createInitialGameState } from "@/features/game/state/initialState";
import { issueMoveOrder, tickGameState } from "@/features/game/state/gameState";
import { algebraicToSquare, getGameStatus, movesFromFen } from "@/features/game/engine/chessEngine";
import type { BoardSquare, GameState, PieceId } from "@/features/game/types";

type AbortToast = {
  message: string;
  timestamp: number;
};

export default function HomePage() {
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [selectedPieceId, setSelectedPieceId] = useState<PieceId | null>(null);
  const [abortToast, setAbortToast] = useState<AbortToast | null>(null);
  const [showMoveBadges, setShowMoveBadges] = useState<boolean>(true);

  const handleRestart = useCallback(() => {
    setGameState(createInitialGameState());
    setSelectedPieceId(null);
  }, []);

  const movingCount = useMemo(() => {
    return gameState.movingOrders.length;
  }, [gameState.movingOrders.length]);

  const selectedPiece = useMemo(() => {
    return gameState.pieces.find((piece) => piece.id === selectedPieceId) ?? null;
  }, [gameState.pieces, selectedPieceId]);

  const onSquareDrop = useCallback((pieceId: PieceId, targetSquare: BoardSquare) => {
    setGameState((previous) => {
      const withOrder = issueMoveOrder(previous, pieceId, targetSquare);
      // If no order was created (illegal / wrong side), do nothing.
      if (withOrder.movingOrders.length === previous.movingOrders.length) {
        return previous;
      }
      // Event-driven auto-step: immediately advance ONE step after issuing,
      // then wait for the next player's order to trigger the next step.
      return tickGameState(withOrder);
    });
    setSelectedPieceId(null);
  }, []);

  const gameStatus = useMemo(() => getGameStatus(gameState.fen), [gameState.fen]);

  const legalTargets = useMemo(() => {
    if (!selectedPieceId) return undefined;
    const piece = gameState.pieces.find((p) => p.id === selectedPieceId);
    if (!piece) return undefined;
    if (piece.team !== gameState.turn) return undefined;
    const from = `${String.fromCharCode(97 + piece.square.file)}${piece.square.rank + 1}`;
    const moves = movesFromFen(gameState.fen, from) || [];
    return moves.map((m: any) => algebraicToSquare(m.to));
  }, [selectedPieceId, gameState.fen, gameState.pieces]);

  // No timer loop. Ticks are triggered only by successful order issuance.

  return (
    <main>
      <div className="game-shell">
        <section className="hero-panel">
          <div>
            <p className="eyebrow">TimeChess RTS</p>
            <h1>Command pieces that travel instead of teleporting.</h1>
            <p className="hero-copy">
              Orders resolve over time. A queen moving five squares needs five time units to arrive,
              while your other pieces can still receive commands.
            </p>
          </div>
          <div className="hero-stats">
            <div className="stat-card">
              <span>Time Unit</span>
              <strong>{gameState.timeUnit}</strong>
            </div>
            <div className="stat-card">
              <span>Active Orders</span>
              <strong>{movingCount}</strong>
            </div>
          </div>
        </section>

        {abortToast && (
          <div className="abort-toast">
            {abortToast.message}
          </div>
        )}

        <section className="playfield">
          <div className="board-panel">
            <div className="board-toolbar">
              <div className="board-title-group">
                <span className="board-title">Battleboard</span>
                <span className="board-subtitle">Drag a piece to issue a timed move order.</span>
              </div>
              <div className="board-actions">
                <button className="secondary-button" onClick={handleRestart}>
                  Restart
                </button>
                <button
                  className="secondary-button"
                  onClick={() => setShowMoveBadges((current) => !current)}
                >
                  {showMoveBadges ? "Hide Steps" : "Show Steps"}
                </button>
              </div>
            </div>

            <ChessBoard
              gameState={gameState}
              selectedPieceId={selectedPieceId}
              onPieceDragStart={setSelectedPieceId}
              onSquareDrop={onSquareDrop}
              legalTargets={legalTargets}
              movingOrders={gameState.movingOrders}
              showMoveBadges={showMoveBadges}
            />
          </div>

          <aside className="sidebar">
            <div className="panel-card">
              <span className="panel-label">Selected Unit</span>
              <strong>{selectedPiece ? `${selectedPiece.team} ${selectedPiece.type}` : "None"}</strong>
              <p>
                {selectedPiece
                  ? `Current square: ${selectedPiece.square.file + 1}, ${selectedPiece.square.rank + 1}.`
                  : "Click and drag a piece to command it."}
              </p>
            </div>

            <div className="panel-card">
              <span className="panel-label">Game Status</span>
              <strong>
                {gameStatus.inCheckmate
                  ? gameState.turn === "white"
                    ? "Black wins (checkmate)"
                    : "White wins (checkmate)"
                  : gameStatus.inCheck
                    ? `${gameState.turn} in check`
                    : gameStatus.inStalemate
                      ? "Draw (stalemate)"
                      : `${gameState.turn}'s turn`}
              </strong>
              <p>TimeChess long-instruction rules apply (castling disabled).</p>
            </div>

            <div className="panel-card timeline-card">
              <span className="panel-label">System Tick</span>
              <div className="timeline-bar">
                <div
                  className="timeline-fill"
                  style={{ width: `${Math.min((gameState.timeUnit % 10) * 10, 100)}%` }}
                />
              </div>
              <p>
                This is a prototype loop for future multiplayer sync, move resolution, and server-authoritative
                state.
              </p>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
