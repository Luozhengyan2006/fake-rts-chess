import { Chess } from "chess.js";
import type { BoardSquare, Piece, PieceType, Team } from "@/features/game/types";

function fileIndexToChar(file: number) {
  return String.fromCharCode(97 + file);
}

function squareToAlgebraic(square: BoardSquare) {
  return `${fileIndexToChar(square.file)}${square.rank + 1}`;
}

function algebraicToSquare(coord: string): BoardSquare {
  const file = coord.charCodeAt(0) - 97;
  const rank = parseInt(coord[1], 10) - 1;
  return { file, rank };
}

function mapType(letter: string): PieceType {
  switch (letter.toLowerCase()) {
    case "p":
      return "pawn";
    case "r":
      return "rook";
    case "n":
      return "knight";
    case "b":
      return "bishop";
    case "q":
      return "queen";
    case "k":
      return "king";
    default:
      return "pawn";
  }
}

export function initialFen(): string {
  const c = new Chess();
  return c.fen();
}

export function movesFromFen(fen: string, squareCoord: string) {
  const c = new Chess(fen);
  // chess.js typings expect a literal Square type; cast to any for runtime flexibility
  return c.moves({ square: squareCoord as any, verbose: true });
}

export function applyMove(fen: string, from: string, to: string, promotion?: string) {
  const c = new Chess(fen);
  try {
    const move = c.move({ from, to, promotion });
    if (!move) return null;
    return { fen: c.fen(), move };
  } catch (err) {
    // chess.js throws on invalid moves in some versions — handle gracefully
    return null;
  }
}

export function piecesFromFen(fen: string): Piece[] {
  const c = new Chess(fen);
  const board = c.board();
  const pieces: Piece[] = [];

  for (let rank = 0; rank < 8; rank += 1) {
    for (let file = 0; file < 8; file += 1) {
      const sq = board[7 - rank][file];
      if (sq) {
        const team: Team = sq.color === "w" ? "white" : "black";
        const type = mapType(sq.type);
        const piece: Piece = {
          id: `${sq.color}${sq.type}@${fileIndexToChar(file)}${rank + 1}`,
          type,
          team,
          square: { file, rank },
          isMoving: false
        };
        pieces.push(piece);
      }
    }
  }

  return pieces;
}

export function getGameStatus(fen: string): { inCheck: boolean; inCheckmate: boolean; inStalemate: boolean } {
  const c = new Chess(fen);
  return {
    inCheck: c.inCheck(),
    inCheckmate: c.isCheckmate(),
    inStalemate: c.isStalemate()
  };
}

export function getTurn(fen: string): Team {
  const c = new Chess(fen);
  return c.turn() === "w" ? "white" : "black";
}

export function isLegalTarget(fen: string, from: string, to: string): boolean {
  const moves = movesFromFen(fen, from) || [];
  return moves.some((m: any) => m.to === to);
}

export function computePath(fen: string, from: string, to: string) {
  // returns array of algebraic squares to step into, excluding `from`, including `to`
  const fromSq = algebraicToSquare(from);
  const toSq = algebraicToSquare(to);
  const path: string[] = [];

  const df = Math.sign(toSq.file - fromSq.file);
  const dr = Math.sign(toSq.rank - fromSq.rank);

  // knight or same-square
  if (Math.abs(toSq.file - fromSq.file) === 1 && Math.abs(toSq.rank - fromSq.rank) === 2 || Math.abs(toSq.file - fromSq.file) === 2 && Math.abs(toSq.rank - fromSq.rank) === 1) {
    path.push(to);
    return path;
  }

  // step from next square until reach to
  let curFile = fromSq.file + df;
  let curRank = fromSq.rank + dr;
  while (curFile !== toSq.file || curRank !== toSq.rank) {
    path.push(fileIndexToChar(curFile) + String(curRank + 1));
    curFile += df;
    curRank += dr;
  }
  path.push(to);
  return path;
}

export function piecesToFen(pieces: Piece[], turn: Team): string {
  // build 8x8 board with nulls
  const board: (string | null)[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (const p of pieces) {
    const file = p.square.file;
    const rank = p.square.rank;
    
    // Handle pawn promotion: if pawn is on edge rank, auto-promote to queen
    let type = p.type;
    if (p.type === "pawn" && (rank === 0 || rank === 7)) {
      type = "queen";
    }
    
    let ch = "?";
    switch (type) {
      case "pawn": ch = "p"; break;
      case "rook": ch = "r"; break;
      case "knight": ch = "n"; break;
      case "bishop": ch = "b"; break;
      case "queen": ch = "q"; break;
      case "king": ch = "k"; break;
    }
    if (p.team === "white") ch = ch.toUpperCase();
    // fen ranks go from 8..1, we store by rank index 0..7 as 0=rank1
    board[rank][file] = ch;
  }

  const ranks: string[] = [];
  for (let r = 7; r >= 0; r--) {
    let row = "";
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const val = board[r][f];
      if (val === null) {
        empty++;
      } else {
        if (empty > 0) { row += String(empty); empty = 0; }
        row += val;
      }
    }
    if (empty > 0) row += String(empty);
    ranks.push(row);
  }

  const fenBody = ranks.join("/");
  const fenTurn = turn === "white" ? "w" : "b";
  // no castling, no en-passant, halfmove 0, fullmove 1
  return `${fenBody} ${fenTurn} - - 0 1`;
}

export { squareToAlgebraic, algebraicToSquare };
