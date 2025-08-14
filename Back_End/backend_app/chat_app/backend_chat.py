import http.server
import json
import threading
import sqlite3
import ssl

message_list = {}
max_message_count = 10

IP, PORT = "0.0.0.0", 8001

class MyHandler(http.server.BaseHTTPRequestHandler):

    def get_db_connection(self):
        """Create a new database connection for each request"""
        conn = sqlite3.connect('credentials.db')
        cursor = conn.cursor()
        cursor.execute('CREATE TABLE IF NOT EXISTS credentials (username TEXT, password TEXT)')
        cursor.execute('CREATE TABLE IF NOT EXISTS banned_users (username TEXT)')
        cursor.execute('CREATE TABLE IF NOT EXISTS messages (username TEXT, message TEXT)')
        return conn, cursor

    def _set_headers(self, status=200, content_type="application/json"):
        self.send_response(status)
        self.send_header('Content-type', content_type)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Credentials', 'true')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With")
        self.end_headers()

    def do_OPTIONS(self):
        self.send_response(200, "OK")
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Credentials', 'true')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE')
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, Accept, Origin")
        self.end_headers()

    def do_GET(self):
        if self.path == "/api/chat/getMessages":
            conn, cursor = self.get_db_connection()
            try:
                # Fetch messages from database
                cursor.execute('SELECT username, message FROM messages')
                allMessages = cursor.fetchall()
                message_list.clear()
                for i, (username, message) in enumerate(allMessages):
                    message_list[i] = f'{username}: {message}'
                
                self._set_headers()
                response = json.dumps(message_list).encode('utf-8')
                self.wfile.write(response)
            finally:
                conn.close()
        else:
            self._set_headers(404, "text/plain")
            self.wfile.write(b"Not Found")

    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length).decode('utf-8')
        
        if self.path == "/api/chat/submitMessage":
            conn, cursor = self.get_db_connection()
            try:
                data = json.loads(post_data)
                username = data.get("username")
                cursor.execute('SELECT COUNT(*) FROM banned_users WHERE username = ?', (username,))
                userIsBanned = cursor.fetchone()[0]
                
                if userIsBanned > 0:
                    self._set_headers(403, "text/plain")
                    self.wfile.write(b"You are banned")
                else:
                    message = data.get("message")
                    # Save message to database
                    cursor.execute('INSERT INTO messages (username, message) VALUES (?, ?)', (username, message))
                    conn.commit()
                    
                    # Update message list
                    message_list[len(message_list)] = f'{username}: ' + message
                    while len(message_list) > max_message_count:
                        # Remove oldest messages
                        message_list.pop(0)
                    
                    self._set_headers()
                    self.wfile.write(json.dumps(message_list).encode('utf-8'))
            except Exception as e:
                print(f'EXCEPTION: {e}')
                self._set_headers(500, "text/plain")
                self.wfile.write(f"Error: {str(e)}".encode('utf-8'))
            finally:
                conn.close()
                
        elif self.path == "/api/chat/submitLogin":
            conn, cursor = self.get_db_connection()
            try:
                data = json.loads(post_data)
                username = data.get("username")
                password = data.get("password")
                cursor.execute('SELECT COUNT(*) FROM credentials WHERE username = ?', (username,))
                result = cursor.fetchone()[0]
                
                if result == 0:
                    cursor.execute('INSERT INTO credentials (username, password) VALUES (?, ?)', (username, password))
                    conn.commit()
                    self._set_headers()
                    self.wfile.write(json.dumps({"loginSuccess": True}).encode('utf-8'))
                else:
                    cursor.execute('SELECT password FROM credentials WHERE username = ?', (username,))
                    row = cursor.fetchone()
                    if row and password == row[0]:
                        self._set_headers()
                        self.wfile.write(json.dumps({"loginSuccess": True}).encode('utf-8'))
                    else:
                        self._set_headers(401, "text/plain")
                        self.wfile.write(b"Invalid Login")
            except Exception as e:
                print(f'EXCEPTION: {e}')
                self._set_headers(500, "text/plain")
                self.wfile.write(f"Error: {str(e)}".encode('utf-8'))
            finally:
                conn.close()
        else:
            self._set_headers(404, "text/plain")
            self.wfile.write(b"Not Found")

def https_server_start(https_server):
    https_server.serve_forever()

# Global variable to store the server instance
https_server = None

if __name__ == "__main__":
    started_server = False
    while True:
        command = input("Command: ")
        if not started_server:
            if https_server is None:
                https_server = http.server.HTTPServer((IP, PORT), MyHandler)
                https_server_thread = threading.Thread(target=https_server_start, args=[https_server])
                context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
                context.load_cert_chain(certfile='./cert.pem', keyfile='./key.pem')
                https_server.socket = context.wrap_socket(https_server.socket, server_side=True)
                print(f"Server started on {IP}:{PORT}")
                https_server_thread.start()
            started_server = True
        if command == "clear messages":
            message_list.clear()
        elif command == "stop server":
            if https_server:
                https_server.shutdown()
                https_server = None
        elif command.startswith("ban"):
            if https_server:
                conn, cursor = https_server.RequestHandlerClass().get_db_connection()
                try:
                    user_to_ban = command[4:]
                    cursor.execute('INSERT INTO banned_users (username) VALUES (?)', (user_to_ban,))
                    conn.commit()
                    print(f"User {user_to_ban} banned")
                except Exception as e:
                    print(f"Error banning user: {e}")
                finally:
                    conn.close()
            else:
                print("Server is not running")
        elif command.startswith("unban"):
            if https_server:
                conn, cursor = https_server.RequestHandlerClass().get_db_connection()
                try:
                    user_to_unban = command[6:]
                    cursor.execute('SELECT COUNT(*) FROM banned_users WHERE username = ?', (user_to_unban,))
                    result = cursor.fetchone()[0]
                    if result > 0:
                        cursor.execute('DELETE FROM banned_users WHERE username = ?', (user_to_unban,))
                        conn.commit()
                        print(f'User {user_to_unban} unbanned')
                    else:
                        print(f'User {user_to_unban} is not banned')
                except Exception as e:
                    print(f"Error unbanning user: {e}")
                finally:
                    conn.close()
            else:
                print("Server is not running")
