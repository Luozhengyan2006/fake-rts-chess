# TimeChess RTS

A multiplayer chess-inspired web game where pieces travel over time instead of teleporting instantly.

## Status

Initial project structure with:

- 8x8 board UI scaffold
- draggable piece interactions
- game state model
- movement orders with travel duration
- time tick/update loop

## Getting Started

1. Install Node.js 18+.
2. Install dependencies:

```bash
npm install
```

3. Run development server:

```bash
npm run dev
```

The browser opens http://localhost:3000 automatically.

One-click (Windows)
--------------------

If you'd like to start the dev server with a double-click or a single command on Windows, use the provided scripts:

- Double-click `run_dev.bat` in the project root (calls `npm install` then `npm run dev`, then opens the browser).
- Or open PowerShell and run:

```powershell
.\run_dev.ps1
```

These scripts ensure Node/npm are present in the session PATH and run the dev server for you.
