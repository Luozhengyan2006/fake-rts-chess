# TimeChess — Movement Rules (Long-Instruction Mode)

Version: 1.0

Purpose
--
This document records the finalized movement rules for the "Long-Instruction Mode" you selected. It is written to be both human-readable and actionable for implementation.

Summary (one line)
--
Players may issue a target square for a piece; each turn the piece advances 1 square toward its target along a legal path. If the path is blocked by a friendly piece the instruction immediately aborts and the piece stops until the player issues a new instruction. Pawn captures are diagonal-only; sliding pieces capture normally when entering a square with an enemy and continue executing the original instruction.

Core Concepts
--
- Instruction: a player command that assigns a target square to a piece.
- Turn-step: a single game tick where each moving piece advances exactly one board square along its instruction path (if possible).
- Abort: when an instruction is invalidated because the next-step square is occupied by a friendly piece  the instruction ends and the piece remains where it is.

High-level Rules
--
1. Movement model
   - A move instruction is given as a target square (like `a6`).
   - The engine computes a legal path from current square to target using the standard chess movement rules for that piece type (sliding along a ray, knight jumps, pawn forward/captures rules, etc.).
   - Execution: on each Tick (turn-step) the piece attempts to advance 1 square along that path.
   - If the next square is empty, the piece moves into it and the instruction remains active (unless it reached target).
   - If the next square contains an enemy piece:
     - For pawns: they cannot capture straight ahead  forward-occupied squares cause immediate Abort (instruction ends).
     - For sliding pieces (rook, bishop, queen): stepping into the occupied square captures the enemy (the piece occupies the square) and the overall instruction remains active; subsequent ticks will continue the remainder of the original path (unless later aborted).
     - For knights: they jump directly to their target square; if the target square contains an enemy, the knight captures it and the instruction ends for that command (knights do not have multi-square pathing by default).
   - If the next square contains a friendly piece, the instruction Aborts immediately; the moving piece remains in its current square and its instruction is cleared.

2. Pawn specifics
   - Pawns move forward (toward opponent side) along file; they can be issued forward targets multiple squares ahead.
   - Pawns capture only diagonally. If a pawn's next forward square is occupied (enemy or friendly), the instruction Aborts (no automatic diagonal capture or waiting).
   - Diagonal captures only happen when the next-step is that diagonal square and contains an enemy  then the pawn captures and occupies that diagonal square; instruction ends if the target equals that square, otherwise the pawn can continue if the original path contains more forward steps (rare/edge cases).
   - Two-square first moves: allowed as a multi-step target (e.g., `e2 -> e4`) but they are executed as two 1-square ticks (first `e2->e3`, next `e3->e4`). If `e3` is blocked the instruction Aborts at `e2`.

3. Sliding pieces (rook / bishop / queen)
   - Path is the straight ray(s) toward the target.
   - When a sliding piece moves into an occupied square containing an enemy, it captures and occupies that square and the instruction stays active for remaining steps.
   - If a sliding piece's next square contains a friendly piece, the instruction Aborts immediately (the moving piece stays on its previous square).

4. Knights
   - Knights perform single-hop commands. Long-distance multi-hop knight commands are not supported by default; to move further you must issue new knight commands.
   - Knights ignore intervening pieces when checking movement legality.

5. King and castling
   - King moves are limited to one square per tick.
   - Castling is permanently disabled in this mode; the UI must convey this to players.

6. Promotion / en-passant / other chess rules
   - Promotion: when a pawn reaches the far rank the promotion UI triggers immediately when the pawn lands there (on that tick). The promotion choice resolves before the next tick.
   - En-passant: disabled for now (or treated as standard chess only if you want to support it later). NOTE: implementing en-passant in per-step ticks is tricky  suggest to keep disabled unless requested.

7. Instruction lifecycle
   - Create: player issues an instruction (server checks initial legality and computes path). If initial validation fails, the instruction is rejected immediately.
   - Execute: each tick the engine attempts to step 1 square along the path.
   - Abort: if the next square is occupied by friendly piece or instruction is otherwise invalidated, the instruction ends and must be re-issued by the player.
   - Completion: when the piece reaches the target square, instruction completes and is removed.

Data model changes (suggested)
--
- `MovementOrder` (revised)
  - `pieceId: PieceId`
  - `path: BoardSquare[]` // precomputed squares from current -> target in order
  - `nextIndex: number` // next index in `path` to step into
  - `issuedAtTimeUnit: number`
  - `active: boolean`

- `Piece` additional fields (optional)
  - `isMoving?: boolean` (derived, can omit if `MovementOrder` kept globally)

Execution notes for implementers
--
- Use `chess.js` for initial legality checks and for per-step move validation where possible. However do NOT rely on a single `move()` call for an entire long instruction  instead perform per-step moves.
- For sliding-piece mid-path captures: perform a per-step `move()` for the step that lands on the enemy square (this keeps `chess.js`'s internal state consistent). After the capture, recompute remaining path if needed (but normally the precomputed path is still valid because the piece simply occupies that square and the squares after remain the same).
- For pawn forward blocking: the per-step `move()` to a forward-occupied square will fail  treat as Abort and clear the order.
- Store orders in `gameState.movingOrders` and handle them in `tickGameState()` in a deterministic order (e.g., by `issuedAtTimeUnit` then piece id) to avoid race conditions.

UI and UX suggestions
--
- Show each moving piece a small badge: remaining steps or target marker.
- When an instruction Aborts due to friendly blocking, show a short toast: "Instruction aborted  path blocked by friendly unit."
- When a capture happens mid-path (sliding pieces), show a capture animation and keep the moving indicator active (player can see that instruction continues).
- Disable or gray-out castling controls and show a note: "Castling disabled in TimeChess mode."

Examples (concise)
--
- Pawn `e2 -> e4`, empty path: tick1 `e3`, tick2 `e4` (then promotion or completion). If `e3` occupied at tick1 -> Abort at `e2`.
- Rook `a1 -> a6`, enemy at `a4`: tick1 `a2`, tick2 `a3`, tick3 `a4` (capture happens, rook occupies `a4`), tick4 `a5`, tick5 `a6` (instruction complete)  if instead `a4` had been own piece at tick3 -> Abort at `a3`.
- Knight `g1 -> f3`: single tick jump to `f3`; if `f3` contains enemy, capture occurs and instruction completes.

Open questions / future extensions
--
- En-passant  if needed later, we'll define a clear per-step semantics.
- Support for long-distance knight paths (algorithm to pick hop sequence).
- Server-authoritative execution ordering for multiplayer (we should serialize tick handling on server to avoid client drift).

Status
--
This doc is ready for review. After your approval I will implement changes to `MovementOrder`, `tickGameState()`, and the UI hooks described above.
