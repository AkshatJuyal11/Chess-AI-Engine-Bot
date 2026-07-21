const board = document.getElementById("chessboard");
const startBtn = document.getElementById("startBtn");
const resetBtn = document.getElementById("resetBtn");
const replayBtn = document.getElementById("replayBtn");
const downloadBtn = document.getElementById("downloadBtn");
const loadBtn = document.getElementById("loadBtn");
const loadFile = document.getElementById("loadFile");
const messageBox = document.getElementById("message");
const capturedWhite = document.getElementById("captured-white");
const capturedBlack = document.getElementById("captured-black");
const modeSelection = document.getElementById("mode-selection");
const gameControls = document.getElementById("game-controls");

const PIECES = {
  wP: "♙", wR: "♖", wN: "♘", wB: "♗", wQ: "♕", wK: "♔",
  bP: "♟", bR: "♜", bN: "♞", bB: "♝", bQ: "♛", bK: "♚"
};

let gameState = {
  board: [],
  turn: 'w',
  selected: null
};

let captured = { w: [], b: [] };
let moveHistory = [];
let gameEnded = false;
let gameMode = null;

// Load game mode from localStorage
document.addEventListener("DOMContentLoaded", () => {
  const mode = localStorage.getItem("gameMode");
  gameMode = (mode === "ai") ? "ai" : "multi";
  modeSelection.style.display = "none";
  gameControls.style.display = "block";
});

startBtn.addEventListener("click", startGame);
resetBtn.addEventListener("click", resetGame);
replayBtn.addEventListener("click", replayGame);
downloadBtn.addEventListener("click", downloadGame);
loadBtn.addEventListener("click", () => loadFile.click());
loadFile.addEventListener("change", handleFileLoad);

function startGame() {
  fetch("/reset", { method: "POST" })
    .then(res => res.json())
    .then(data => {
      updateFromFEN(data.fen);
      drawBoard();
      moveHistory = [];
      captured = { w: [], b: [] };
      updateCapturedPieces();
      messageBox.textContent = "Game started!";
      gameEnded = false;
      const gameOverEl = document.getElementById("game-over");
      gameOverEl.className = "game-over hidden";
      gameOverEl.textContent = "";
    });
}

function resetGame() {
  startGame();
}

function replayGame() {
  if (moveHistory.length === 0) {
    messageBox.textContent = "No moves to replay.";
    return;
  }

  let i = 0;
  const interval = setInterval(() => {
    if (i >= moveHistory.length) {
      clearInterval(interval);
      return;
    }
    updateFromFEN(moveHistory[i].fen);
    drawBoard();
    i++;
  }, 500);
}

function drawBoard() {
  board.innerHTML = '';

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const square = document.createElement('div');
      square.classList.add('square');
      square.classList.add((row + col) % 2 === 0 ? 'white' : 'black');
      square.dataset.row = row;
      square.dataset.col = col;
      square.id = getUci(row, col);

      const piece = gameState.board[row][col];
      if (piece) {
        const pieceEl = document.createElement('div');
        pieceEl.classList.add('piece');
        pieceEl.textContent = PIECES[piece];
        square.appendChild(pieceEl);
      }

      square.addEventListener('click', () => handleClick(square));
      board.appendChild(square);
    }
  }
}

function getUci(row, col) {
  const file = "abcdefgh"[col];
  const rank = 8 - row;
  return file + rank;
}

function updateFromFEN(fen) {
  const rows = fen.split(" ")[0].split("/");
  gameState.board = rows.map(row => {
    const expanded = [];
    for (const char of row) {
      if (isNaN(char)) {
        const isWhite = char === char.toUpperCase();
        expanded.push((isWhite ? 'w' : 'b') + char.toUpperCase());
      } else {
        for (let i = 0; i < parseInt(char); i++) expanded.push("");
      }
    }
    return expanded;
  });

  gameState.turn = fen.split(" ")[1] === "w" ? "w" : "b";
}

function handleClick(square) {
  if (gameEnded) return;

  const row = parseInt(square.dataset.row);
  const col = parseInt(square.dataset.col);
  const clickedPiece = gameState.board[row][col];
  const squareId = getUci(row, col);

  if (gameState.selected) {
    const from = getUci(gameState.selected.row, gameState.selected.col);
    const to = squareId;
    const move = from + to;
    const capturedPiece = gameState.board[row][col];

    fetch("/player_move", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ move })
    })
      .then(res => res.json())
      .then(data => {
        clearHighlights();
        if (data.error) {
          messageBox.textContent = data.error;
        } else {
          if (capturedPiece) captured[capturedPiece[0]].push(capturedPiece);
          updateFromFEN(data.fen);
          drawBoard();
          updateCapturedPieces();
          moveHistory.push({ move, fen: data.fen });
          messageBox.textContent = "";

          if (gameMode === "ai") {
            setTimeout(() => {
              fetch("/bot_move")
                .then(res => res.json())
                .then(botData => {
                  const gameOverEl = document.getElementById("game-over");
                  if (botData.bot_move) {
                    const toSq = botData.bot_move.slice(2, 4);
                    const [toCol, toRow] = [toSq.charCodeAt(0) - 97, 8 - parseInt(toSq[1])];
                    const botCaptured = gameState.board[toRow][toCol];
                    if (botCaptured) captured[botCaptured[0]].push(botCaptured);
                  }

                  updateFromFEN(botData.fen);
                  drawBoard();
                  updateCapturedPieces();
                  moveHistory.push({ move: botData.bot_move, fen: botData.fen });

                  if (botData.game_over) {
                    gameEnded = true;
                    let message = "";
                    gameOverEl.classList.remove("hidden", "game-won", "game-lost", "game-draw");

                    if (botData.winner === "Draw") {
                      message = "Game over: It's a Draw!";
                      gameOverEl.classList.add("game-draw");
                    } else if (botData.winner === "White") {
                      message = "You Win! 🎉";
                      gameOverEl.classList.add("game-won");
                    } else {
                      message = "AI Wins! 😞";
                      gameOverEl.classList.add("game-lost");
                    }

                    messageBox.textContent = message;
                    gameOverEl.textContent = message;
                    gameOverEl.classList.add("show");
                  }
                });
            }, 500);
          }
        }
        gameState.selected = null;
      });

  } else if (clickedPiece && clickedPiece[0] === gameState.turn) {
    gameState.selected = { row, col };

    fetch("/legal_moves", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ square: squareId })
    })
      .then(res => res.json())
      .then(data => {
        highlightSquares(data.moves || []);
      });
  } else {
    clearHighlights();
    gameState.selected = null;
  }
}

function updateCapturedPieces() {
  capturedWhite.innerHTML = captured.b.map(p => PIECES[p]).join(" ");
  capturedBlack.innerHTML = captured.w.map(p => PIECES[p]).join(" ");
}

function highlightSquares(squares) {
  clearHighlights();
  squares.forEach(sq => {
    const cell = document.getElementById(sq);
    if (cell) cell.classList.add("highlight");
  });
}

function clearHighlights() {
  document.querySelectorAll(".square").forEach(cell => {
    cell.classList.remove("highlight");
  });
}

function downloadGame() {
  if (moveHistory.length === 0) {
    messageBox.textContent = "No game to download.";
    return;
  }

  const dataStr = JSON.stringify(moveHistory, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "chess_game_history.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function handleFileLoad(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const loadedMoves = JSON.parse(e.target.result);
      if (!Array.isArray(loadedMoves) || !loadedMoves.every(m => m.fen)) {
        throw new Error("Invalid file format.");
      }

      moveHistory = loadedMoves;
      messageBox.textContent = "Game loaded. Replaying...";
      let i = 0;
      const interval = setInterval(() => {
        if (i >= moveHistory.length) {
          clearInterval(interval);
          messageBox.textContent = "Replay finished.";
          return;
        }
        updateFromFEN(moveHistory[i].fen);
        drawBoard();
        i++;
      }, 500);
    } catch (err) {
      messageBox.textContent = "Failed to load game: " + err.message;
    }
  };

  reader.readAsText(file);
}
