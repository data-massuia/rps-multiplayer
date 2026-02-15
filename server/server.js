const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3001;

// ---- MIDDLEWARE ----
app.use(express.json());

// CORS — allows the React dev server (port 5173) to talk to this server (port 3001)
// Without this, the browser would BLOCK requests between different origins
app.use(cors());

// ---- IN-MEMORY STORAGE ----
const rooms = {};

// ---- HELPERS ----

// Generate a 4-character room code
function generateRoomCode() {
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}

// Determine the winner of a round
function getResult(move1, move2) {
  if (move1 === move2) return "draw";
  const wins = { rock: "scissors", paper: "rock", scissors: "paper" };
  return wins[move1] === move2 ? "player1" : "player2";
}

// ---- API ROUTES ----

// POST /api/rooms — Create a new room
app.post("/api/rooms", (req, res) => {
  const { playerName } = req.body;
  if (!playerName) return res.status(400).json({ error: "Player name required" });

  const code = generateRoomCode();
  rooms[code] = {
    code,
    player1: { name: playerName, move: null, score: 0 },
    player2: null,
    round: 1,
    maxRounds: 3,
    status: "waiting", // waiting → playing → reveal → finished
    result: null,
    roundResult: null,
  };

  res.json({ code, player: 1 });
});

// POST /api/rooms/:code/join — Join an existing room
app.post("/api/rooms/:code/join", (req, res) => {
  const { code } = req.params;
  const { playerName } = req.body;
  const room = rooms[code];

  if (!room) return res.status(404).json({ error: "Room not found" });
  if (room.player2) return res.status(400).json({ error: "Room is full" });
  if (!playerName) return res.status(400).json({ error: "Player name required" });

  room.player2 = { name: playerName, move: null, score: 0 };
  room.status = "playing";

  res.json({ code, player: 2 });
});

// POST /api/rooms/:code/move — Submit a move
app.post("/api/rooms/:code/move", (req, res) => {
  const { code } = req.params;
  const { player, move } = req.body;
  const room = rooms[code];

  if (!room) return res.status(404).json({ error: "Room not found" });
  if (!["rock", "paper", "scissors"].includes(move)) {
    return res.status(400).json({ error: "Invalid move" });
  }

  // Record the move
  if (player === 1) room.player1.move = move;
  else if (player === 2) room.player2.move = move;

  // If both players have moved, resolve the round
  if (room.player1.move && room.player2.move) {
    room.roundResult = getResult(room.player1.move, room.player2.move);

    if (room.roundResult === "player1") room.player1.score++;
    else if (room.roundResult === "player2") room.player2.score++;

    room.status = "reveal";

    // Check if match is over (best of 3)
    const winsNeeded = Math.ceil(room.maxRounds / 2);
    if (room.player1.score >= winsNeeded || room.player2.score >= winsNeeded || room.round >= room.maxRounds) {
      if (room.player1.score > room.player2.score) room.result = "player1";
      else if (room.player2.score > room.player1.score) room.result = "player2";
      else room.result = "draw";
      room.status = "finished";
    }
  }

  res.json({ message: "Move recorded" });
});

// POST /api/rooms/:code/next — Advance to next round
app.post("/api/rooms/:code/next", (req, res) => {
  const { code } = req.params;
  const room = rooms[code];

  if (!room) return res.status(404).json({ error: "Room not found" });
  if (room.status !== "reveal") return res.status(400).json({ error: "Not in reveal phase" });

  room.player1.move = null;
  room.player2.move = null;
  room.round++;
  room.roundResult = null;
  room.status = "playing";

  res.json({ message: "Next round started" });
});

// GET /api/rooms/:code — Get room state (this is what polling hits)
app.get("/api/rooms/:code", (req, res) => {
  const { code } = req.params;
  const room = rooms[code];

  if (!room) return res.status(404).json({ error: "Room not found" });

  // Send room state but HIDE the opponent's move during "playing" phase
  // (so you can't cheat by reading the API response)
  res.json({
    code: room.code,
    status: room.status,
    round: room.round,
    maxRounds: room.maxRounds,
    roundResult: room.roundResult,
    result: room.result,
    player1: {
      name: room.player1.name,
      score: room.player1.score,
      hasPlayed: room.player1.move !== null,
      move: room.status === "reveal" || room.status === "finished" ? room.player1.move : null,
    },
    player2: room.player2
      ? {
          name: room.player2.name,
          score: room.player2.score,
          hasPlayed: room.player2.move !== null,
          move: room.status === "reveal" || room.status === "finished" ? room.player2.move : null,
        }
      : null,
  });
});

// ---- START ----
app.listen(PORT, () => {
  console.log(`🎮 RPS Server running at http://localhost:${PORT}`);
});
