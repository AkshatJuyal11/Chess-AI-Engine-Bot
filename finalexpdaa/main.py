from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import chess
import time

app = Flask(__name__, static_folder="static", template_folder="template")
CORS(app)

board = chess.Board()
engine_quit = False

piece_values = {
    chess.PAWN: 1,
    chess.KNIGHT: 3,
    chess.BISHOP: 3,
    chess.ROOK: 5,
    chess.QUEEN: 9,
    chess.KING: 0
}

def evaluate_board(board):
    if board.is_checkmate():
        return -9999 if board.turn else 9999
    if board.is_stalemate() or board.is_insufficient_material():
        return 0

    value = 0
    for piece_type in piece_values:
        value += len(board.pieces(piece_type, chess.WHITE)) * piece_values[piece_type]
        value -= len(board.pieces(piece_type, chess.BLACK)) * piece_values[piece_type]
    return value

def minimax(board, depth, alpha, beta, maximizing):
    if depth == 0 or board.is_game_over():
        return evaluate_board(board), None

    best_move = None
    if maximizing:
        max_eval = float('-inf')
        for move in board.legal_moves:
            board.push(move)
            eval, _ = minimax(board, depth - 1, alpha, beta, False)
            board.pop()
            if eval > max_eval:
                max_eval = eval
                best_move = move
            alpha = max(alpha, eval)
            if beta <= alpha:
                break
        return max_eval, best_move
    else:
        min_eval = float('inf')
        for move in board.legal_moves:
            board.push(move)
            eval, _ = minimax(board, depth - 1, alpha, beta, True)
            board.pop()
            if eval < min_eval:
                min_eval = eval
                best_move = move
            beta = min(beta, eval)
            if beta <= alpha:
                break
        return min_eval, best_move

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/game")
def game():
    return render_template("chess.html")

@app.route("/player_move", methods=["POST"])
def player_move():
    global board, engine_quit
    data = request.get_json()
    move_uci = data.get("move")

    if engine_quit:
        return jsonify({"error": "Game is over. Please reset to start a new game."}), 200

    try:
        move = chess.Move.from_uci(move_uci)
        if move not in board.legal_moves:
            return jsonify({"error": "Illegal move"}), 200
        board.push(move)
    except:
        return jsonify({"error": "Invalid move format"}), 200

    return jsonify({
        "fen": board.fen(),
        "game_over": board.is_game_over()
    })

@app.route("/bot_move", methods=["GET"])
def bot_move():
    global board, engine_quit

    if engine_quit or board.is_game_over():
        return jsonify({
            "fen": board.fen(),
            "bot_move": None,
            "game_over": True,
            "result": board.result(),
            "winner": "Draw" if board.result() == "1/2-1/2" else "White" if board.result() == "1-0" else "Black"
        })

    time.sleep(0.5)
    _, move = minimax(board, 3, float('-inf'), float('inf'), board.turn == chess.WHITE)
    bot_uci = None

    if move:
        bot_uci = move.uci()
        board.push(move)

    result = None
    winner = None
    if board.is_game_over():
        result = board.result()
        winner = "White" if result == "1-0" else "Black" if result == "0-1" else "Draw"
        engine_quit = True

    return jsonify({
        "fen": board.fen(),
        "bot_move": bot_uci,
        "game_over": board.is_game_over(),
        "result": result,
        "winner": winner
    })

@app.route("/reset", methods=["POST"])
def reset():
    global board, engine_quit
    board = chess.Board()
    engine_quit = False
    return jsonify({"message": "Game reset", "fen": board.fen()})

@app.route("/legal_moves", methods=["POST"])
def legal_moves():
    data = request.get_json()
    square = data.get("square")
    if not square:
        return jsonify({"error": "Square not provided"}), 400

    try:
        square_index = chess.parse_square(square)
        piece = board.piece_at(square_index)
        if not piece or piece.color != board.turn:
            return jsonify({"moves": []})

        legal_moves = [move for move in board.legal_moves if move.from_square == square_index]
        moves_uci = [chess.square_name(move.to_square) for move in legal_moves]
        return jsonify({"moves": moves_uci})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True)
