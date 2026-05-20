import type { BoardSquare, PieceType, Team } from "@/features/game/types";

export function sameSquare(a: BoardSquare, b: BoardSquare): boolean {
  return a.file === b.file && a.rank === b.rank;
}

export function distanceInSquares(from: BoardSquare, to: BoardSquare): number {
  const fileDistance = Math.abs(from.file - to.file);
  const rankDistance = Math.abs(from.rank - to.rank);
  return Math.max(fileDistance, rankDistance);
}

export function pieceLabel(type: PieceType): string {
  switch (type) {
    case "king":
      return "K";
    case "queen":
      return "Q";
    case "rook":
      return "R";
    case "bishop":
      return "B";
    case "knight":
      return "N";
    case "pawn":
      return "P";
    default:
      return "?";
  }
}

export function pieceUnicode(type: PieceType, team: Team): string {
  const unicodeMap: Record<PieceType, Record<Team, string>> = {
    king: { white: "♔", black: "♚" },
    queen: { white: "♕", black: "♛" },
    rook: { white: "♖", black: "♜" },
    bishop: { white: "♗", black: "♝" },
    knight: { white: "♘", black: "♞" },
    pawn: { white: "♙", black: "♟" }
  };
  return unicodeMap[type][team];
}
