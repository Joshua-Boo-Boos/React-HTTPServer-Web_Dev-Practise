import http.server
import json
import ssl

PORT = 8002

class GameState:
    def __init__(self):
        self.grid = [[None for _ in range(3)] for _ in range(3)]
        self.players = []
        self.current_turn = None
        self.winner = None
        self.names_locked = set()
        self.hasTwoPlayers = False

    def add_player(self, name):
        if name in self.players or len(self.players) >= 2:
            return False
        self.players.append(name)
        if not self.current_turn:
            self.current_turn = name
        return True

    def lock_name(self, name):
        self.names_locked.add(name)

    def is_name_locked(self, name):
        return name in self.names_locked

    def make_move(self, name, index):
        if self.winner:
            return False, "Game already won"
        if len(self.names_locked) < 2:
            return False, "Both players must lock their names before making moves"
        if name != self.current_turn:
            return False, "Not your turn"
        row = index // 3
        col = index % 3
        if self.grid[row][col] is not None:
            return False, "Cell already taken"
        self.grid[row][col] = name
        self.check_winner()
        self.switch_turn()
        return True, "Move accepted"

    def switch_turn(self):
        if len(self.players) < 2:
            return
        self.current_turn = self.players[1] if self.current_turn == self.players[0] else self.players[0]

    def check_winner(self):
        lines = []
        # Rows
        lines.extend(self.grid)
        # Columns
        lines.extend([[self.grid[r][c] for r in range(3)] for c in range(3)])
        # Diagonals
        lines.append([self.grid[i][i] for i in range(3)])
        lines.append([self.grid[i][2 - i] for i in range(3)])

        for line in lines:
            if line[0] and line.count(line[0]) == 3:
                self.winner = line[0]
                return
        # Check for draw (no empty cells and no winner)
        if all(all(cell is not None for cell in row) for row in self.grid):
            self.winner = "Draw"
            self.current_turn = None

    def reset_game(self):
        self.grid = [[None for _ in range(3)] for _ in range(3)]
        self.players = []
        self.current_turn = None
        self.winner = None
        self.names_locked = set()

    def to_dict(self):
        return {
            "grid": self.grid,
            "players": self.players,
            "current_turn": self.current_turn,
            "winner": self.winner,
            "names_locked": list(self.names_locked)
        }

game_state = GameState()

class MyHandler(http.server.BaseHTTPRequestHandler):
    def _set_headers(self, status=200, content_type="application/json"):
        self.send_response(status)
        self.send_header('Content-type', content_type)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()

    def do_OPTIONS(self):
        self.send_response(200, "ok")
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def do_GET(self):
        if self.path == "/api/game/game_state":
            if len(game_state.players) == 2:
                game_state.hasTwoPlayers = True
            if game_state.hasTwoPlayers:
                if len(game_state.players) < 2:
                    try:
                        game_state.hasTwoPlayers = False
                        game_state.reset_game()
                        self._set_headers()
                        self.wfile.write(json.dumps({"status": "game reset"}).encode('utf-8'))
                    except Exception as e:
                        self._set_headers(500, "text/plain")
                        self.wfile.write(f"Error: {str(e)}".encode('utf-8'))
                    return
            self._set_headers()
            response = json.dumps(game_state.to_dict()).encode('utf-8')
            self.wfile.write(response)
        else:
            self._set_headers(404, "text/plain")
            self.wfile.write(b"Not Found")

    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length).decode('utf-8')
        if self.path == "/api/game/set_name":
            try:
                data = json.loads(post_data)
                name = data.get("name")
                if not name:
                    self._set_headers(400, "text/plain")
                    self.wfile.write(b"Name is required")
                    return
                if game_state.is_name_locked(name):
                    self._set_headers(400, "text/plain")
                    self.wfile.write(b"Name already locked")
                    return
                added = game_state.add_player(name)
                if not added:
                    self._set_headers(400, "text/plain")
                    self.wfile.write(b"Cannot add player")
                    return
                game_state.lock_name(name)
                self._set_headers()
                self.wfile.write(json.dumps({"status": "name set"}).encode('utf-8'))
            except Exception as e:
                self._set_headers(500, "text/plain")
                self.wfile.write(f"Error: {str(e)}".encode('utf-8'))
        elif self.path == "/api/game/make_move":
            try:
                data = json.loads(post_data)
                name = data.get("name")
                index = data.get("index")
                if name is None or index is None:
                    self._set_headers(400, "text/plain")
                    self.wfile.write(b"Name and index are required")
                    return
                success, message = game_state.make_move(name, index)
                if success:
                    self._set_headers()
                    self.wfile.write(json.dumps({"status": "move accepted"}).encode('utf-8'))
                else:
                    self._set_headers(400, "text/plain")
                    self.wfile.write(message.encode('utf-8'))
            except Exception as e:
                self._set_headers(500, "text/plain")
                self.wfile.write(f"Error: {str(e)}".encode('utf-8'))
        elif self.path == "/api/game/reset_game":
            try:
                game_state.reset_game()
                self._set_headers()
                self.wfile.write(json.dumps({"status": "game reset"}).encode('utf-8'))
            except Exception as e:
                self._set_headers(500, "text/plain")
                self.wfile.write(f"Error: {str(e)}".encode('utf-8'))
        else:
            self._set_headers(404, "text/plain")
            self.wfile.write(b"Not Found")

if __name__ == "__main__":
    with http.server.HTTPServer(("", PORT), MyHandler) as httpd:
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.load_cert_chain(certfile='./cert.pem', keyfile='./key.pem')
        httpd.socket = context.wrap_socket(httpd.socket, server_side=True)
        print("Starting HTTPS server on port 8002...")
        httpd.serve_forever()