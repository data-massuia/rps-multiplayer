import { useState, useEffect, useRef } from "react";

// API base URL — uses Vite proxy in dev, direct URL in production
const API = "/api";

const MOVES = [
  { id: "rock", emoji: "🪨", label: "Rock" },
  { id: "paper", emoji: "📄", label: "Paper" },
  { id: "scissors", emoji: "✂️", label: "Scissors" },
];

function App() {
  // ---- STATE ----
  const [screen, setScreen] = useState("lobby"); // lobby, waiting, game
  const [playerName, setPlayerName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [playerNum, setPlayerNum] = useState(null); // 1 or 2
  const [room, setRoom] = useState(null);
  const [selectedMove, setSelectedMove] = useState(null);
  const [error, setError] = useState("");
  const pollRef = useRef(null);

  // ---- POLLING — check server for updates every second ----
  useEffect(() => {
    if (screen === "waiting" || screen === "game") {
      pollRef.current = setInterval(async () => {
        try {
          const res = await fetch(`${API}/rooms/${roomCode}`);
          if (res.ok) {
            const data = await res.json();
            setRoom((prev) => {
              // If server moved from "reveal" back to "playing",
              // clear selectedMove so the player can pick again
              if (prev && prev.status === "reveal" && data.status === "playing") {
                setSelectedMove(null);
              }
              return data;
            });

            // If waiting and player 2 joined, move to game
            if (screen === "waiting" && data.status === "playing") {
              setScreen("game");
            }
          }
        } catch {
          // Silently ignore poll errors
        }
      }, 1000);
    }

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [screen, roomCode]);

  // ---- CREATE ROOM ----
  async function handleCreate() {
    if (!playerName.trim()) return setError("Enter your name");
    setError("");

    const res = await fetch(`${API}/rooms`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerName: playerName.trim() }),
    });
    const data = await res.json();
    setRoomCode(data.code);
    setPlayerNum(data.player);
    setScreen("waiting");
  }

  // ---- JOIN ROOM ----
  async function handleJoin() {
    if (!playerName.trim()) return setError("Enter your name");
    if (!joinCode.trim()) return setError("Enter a room code");
    setError("");

    const res = await fetch(`${API}/rooms/${joinCode.toUpperCase()}/join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerName: playerName.trim() }),
    });

    if (!res.ok) {
      const err = await res.json();
      return setError(err.error);
    }

    const data = await res.json();
    setRoomCode(data.code);
    setPlayerNum(data.player);
    setScreen("game");
  }

  // ---- SUBMIT MOVE ----
  async function handleMove(moveId) {
    setSelectedMove(moveId);
    await fetch(`${API}/rooms/${roomCode}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ player: playerNum, move: moveId }),
    });
  }

  // ---- NEXT ROUND ----
  async function handleNextRound() {
    setSelectedMove(null);
    await fetch(`${API}/rooms/${roomCode}/next`, { method: "POST" });
  }

  // ---- PLAY AGAIN ----
  function handlePlayAgain() {
    setScreen("lobby");
    setRoomCode("");
    setJoinCode("");
    setPlayerNum(null);
    setRoom(null);
    setSelectedMove(null);
    setError("");
  }

  // ---- HELPER ----
  const myData = room && (playerNum === 1 ? room.player1 : room.player2);
  const opponentData = room && (playerNum === 1 ? room.player2 : room.player1);
  const moveEmoji = (id) => MOVES.find((m) => m.id === id)?.emoji || "❓";

  // ===========================
  // RENDER
  // ===========================

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <h1 className="text-3xl font-bold text-center mb-8 bg-gradient-to-r from-rose-400 to-orange-400 bg-clip-text text-transparent">
          Rock Paper Scissors
        </h1>

        {/* ---- LOBBY SCREEN ---- */}
        {screen === "lobby" && (
          <div className="space-y-6">
            <input
              type="text"
              placeholder="Your name"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              className="w-full p-3 bg-slate-800 border-2 border-slate-700 rounded-xl text-center
                         focus:border-rose-400 focus:outline-none"
            />

            <button
              onClick={handleCreate}
              className="w-full py-4 bg-rose-500 text-white font-bold rounded-xl
                         hover:bg-rose-600 transition-colors cursor-pointer text-lg"
            >
              Create Room
            </button>

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-slate-700" />
              <span className="text-slate-500 text-sm">or join a room</span>
              <div className="flex-1 h-px bg-slate-700" />
            </div>

            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Room code"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={4}
                className="flex-1 p-3 bg-slate-800 border-2 border-slate-700 rounded-xl text-center
                           uppercase tracking-widest focus:border-orange-400 focus:outline-none"
              />
              <button
                onClick={handleJoin}
                className="px-6 py-3 bg-orange-500 text-white font-bold rounded-xl
                           hover:bg-orange-600 transition-colors cursor-pointer"
              >
                Join
              </button>
            </div>

            {error && <p className="text-red-400 text-center text-sm">{error}</p>}
          </div>
        )}

        {/* ---- WAITING SCREEN ---- */}
        {screen === "waiting" && (
          <div className="text-center space-y-6">
            <p className="text-slate-400">Share this code with your opponent:</p>
            <div className="text-5xl font-bold tracking-[0.3em] text-rose-400">
              {roomCode}
            </div>
            <div className="text-2xl animate-pulse">Waiting for opponent...</div>
          </div>
        )}

        {/* ---- GAME SCREEN ---- */}
        {screen === "game" && room && (
          <div className="space-y-6">
            {/* Scoreboard */}
            <div className="flex justify-between items-center bg-slate-800/50 rounded-xl p-4 border border-slate-700">
              <div className="text-center">
                <p className="text-xs text-slate-500 uppercase">You</p>
                <p className="font-bold text-rose-400">{myData?.name}</p>
                <p className="text-2xl font-bold">{myData?.score}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-slate-500">Round {room.round}/{room.maxRounds}</p>
                <p className="text-slate-600 text-xl font-bold">vs</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-slate-500 uppercase">Opponent</p>
                <p className="font-bold text-orange-400">{opponentData?.name}</p>
                <p className="text-2xl font-bold">{opponentData?.score}</p>
              </div>
            </div>

            {/* Playing phase — choose a move */}
            {room.status === "playing" && (
              <div>
                {selectedMove && myData?.hasPlayed ? (
                  <div className="text-center space-y-4">
                    <p className="text-5xl">{moveEmoji(selectedMove)}</p>
                    <p className="text-slate-400">
                      {opponentData?.hasPlayed
                        ? "Both players ready..."
                        : "Waiting for opponent..."}
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-center text-slate-400 mb-4">Choose your move:</p>
                    <div className="grid grid-cols-3 gap-4">
                      {MOVES.map((move) => (
                        <button
                          key={move.id}
                          onClick={() => handleMove(move.id)}
                          className="flex flex-col items-center gap-2 py-6 bg-slate-800 border-2 border-slate-700
                                     rounded-xl hover:border-rose-400 hover:bg-slate-700
                                     transition-all cursor-pointer"
                        >
                          <span className="text-4xl">{move.emoji}</span>
                          <span className="text-sm font-semibold">{move.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Reveal phase — show both moves */}
            {room.status === "reveal" && (
              <div className="text-center space-y-6">
                <div className="flex justify-center items-center gap-8">
                  <div>
                    <p className="text-6xl mb-2">{moveEmoji(myData?.move)}</p>
                    <p className="text-sm text-slate-400">You</p>
                  </div>
                  <p className="text-2xl text-slate-600">vs</p>
                  <div>
                    <p className="text-6xl mb-2">{moveEmoji(opponentData?.move)}</p>
                    <p className="text-sm text-slate-400">{opponentData?.name}</p>
                  </div>
                </div>

                <p className="text-xl font-bold">
                  {room.roundResult === "draw" && <span className="text-yellow-400">Draw!</span>}
                  {room.roundResult === `player${playerNum}` && <span className="text-emerald-400">You win this round!</span>}
                  {room.roundResult && room.roundResult !== "draw" && room.roundResult !== `player${playerNum}` && (
                    <span className="text-red-400">You lose this round!</span>
                  )}
                </p>

                <button
                  onClick={handleNextRound}
                  className="px-8 py-3 bg-rose-500 text-white font-bold rounded-xl
                             hover:bg-rose-600 transition-colors cursor-pointer"
                >
                  Next Round
                </button>
              </div>
            )}

            {/* Finished — show final result */}
            {room.status === "finished" && (
              <div className="text-center space-y-6">
                <div className="flex justify-center items-center gap-8">
                  <div>
                    <p className="text-6xl mb-2">{moveEmoji(myData?.move)}</p>
                    <p className="text-sm text-slate-400">You</p>
                  </div>
                  <p className="text-2xl text-slate-600">vs</p>
                  <div>
                    <p className="text-6xl mb-2">{moveEmoji(opponentData?.move)}</p>
                    <p className="text-sm text-slate-400">{opponentData?.name}</p>
                  </div>
                </div>

                <div>
                  {room.result === "draw" && (
                    <p className="text-3xl font-bold text-yellow-400">It's a Draw!</p>
                  )}
                  {room.result === `player${playerNum}` && (
                    <p className="text-3xl font-bold text-emerald-400">You Win!</p>
                  )}
                  {room.result && room.result !== "draw" && room.result !== `player${playerNum}` && (
                    <p className="text-3xl font-bold text-red-400">You Lose!</p>
                  )}
                </div>

                <p className="text-slate-400">
                  Final Score: {myData?.score} - {opponentData?.score}
                </p>

                <button
                  onClick={handlePlayAgain}
                  className="px-8 py-3 border-2 border-rose-500 text-rose-400 font-bold rounded-xl
                             hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                >
                  Play Again
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
