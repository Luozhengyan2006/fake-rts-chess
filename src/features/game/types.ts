export const BOARD_SIZE = 8;

export type Team = "white" | "black";
export type PieceType = "king" | "queen" | "rook" | "bishop" | "knight" | "pawn";

export type BoardSquare = {
  file: number;
  rank: number;
};

export type PieceId = string;

export type Piece = {
  id: PieceId;
  type: PieceType;
  team: Team;
  square: BoardSquare;
  isMoving: boolean;
};

export type MovementOrder = {
  pieceId: PieceId;
  path: BoardSquare[]; // ordered squares to step into (excludes origin, includes target)
  nextIndex: number; // next index in path to step into
  issuedAtTimeUnit: number;
  active: boolean;
};

export type GameState = {
  timeUnit: number;
  fen: string;
  turn: Team;
  pieces: Piece[];
  movingOrders: MovementOrder[];
};
