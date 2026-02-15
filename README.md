# Rock Paper Scissors Multiplayer

A real-time two-player Rock Paper Scissors game built with a React frontend and Express backend. Players create or join rooms using a 4-letter code and battle it out — best of 3 rounds!

![Screenshot placeholder](screenshot.png)

## How to Play

1. **Start the server:** `cd server && npm start`
2. **Start the client:** `cd client && npm run dev`
3. Open the game in two browser tabs
4. **Player 1** enters their name and clicks **Create Room** — share the 4-letter code
5. **Player 2** enters their name, types the room code, and clicks **Join**
6. Both players choose rock, paper, or scissors each round
7. First to win 2 out of 3 rounds wins the match!

## Tech Stack

- **Frontend:** React 19 + Vite + Tailwind CSS v4
- **Backend:** Node.js + Express
- **Communication:** REST API with polling (fetch + setInterval)
- **Architecture:** Monorepo (client/ + server/)

## What I Learned

- **Full stack architecture** — separate frontend and backend apps communicating over HTTP
- **REST API design** — creating endpoints for game rooms, moves, and round advancement
- **CORS** — why browsers block cross-origin requests and how to allow them
- **Vite proxy** — forwarding `/api` requests to the backend during development
- **Polling pattern** — checking the server every second for game state updates
- **Game rooms** — generating unique codes and managing multiplayer state on the server
- **Move hiding** — server-side logic to prevent cheating by hiding opponent moves until reveal

## Project Structure

```
rps-multiplayer/
├── server/
│   ├── server.js        # Express API with room management
│   └── package.json
├── client/
│   ├── src/
│   │   ├── App.jsx      # React UI with lobby, game, and results screens
│   │   └── index.css    # Tailwind import
│   ├── vite.config.js   # Proxy + Tailwind config
│   └── package.json
└── README.md
```

## Note

This project requires a running Node.js server, so it can't be deployed as a static site on GitHub Pages. Run it locally to play!

---

Project 8 of 12 in my game dev learning journey.
