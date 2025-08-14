import http.server
import json
import os
import sqlite3
import threading
import ssl

class MyHandler(http.server.BaseHTTPRequestHandler):

    def _set_headers(self, status=200, content_type='application/json'):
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
        pass

    def do_POST(self):
        if self.path == '/api/sudoku/submitLogin':
            data = self.rfile.read(int(self.headers.get('Content-Length')))
            jsonParsedData = json.loads(data.decode('utf-8'))
            if jsonParsedData:
                loginDBConn = sqlite3.connect('./login_database.db')
                loginDBCursor = loginDBConn.cursor()
                loginDBCursor.execute('''CREATE TABLE IF NOT EXISTS login_details (
                                                                        username TEXT NOT NULL,
                                                                        password TEXT NOT NULL)''')
                loginRecords = loginDBCursor.execute('SELECT * FROM login_details WHERE username = ? AND password = ?', (jsonParsedData['username'], jsonParsedData['password']))
                if loginRecords.fetchone():
                    self._set_headers()
                    loginDBConn.close()
                    self.wfile.write(json.dumps({'loginSuccess': True}).encode('utf-8'))
                else:
                    checkExistingUser = loginDBCursor.execute('SELECT * FROM login_details WHERE username = ?', (jsonParsedData['username'],))
                    if checkExistingUser.fetchone():
                        self._set_headers(403)
                        loginDBConn.close()
                        self.wfile.write(json.dumps({'error': 'Invalid password submitted!'}).encode('utf-8'))
                    else:
                        self._set_headers()
                        loginDBCursor.execute('INSERT INTO login_details (username, password) VALUES (?, ?)', (jsonParsedData['username'], jsonParsedData['password']))
                        loginDBConn.commit()
                        loginDBConn.close()
                        self.wfile.write(json.dumps({'loginSuccess': True}).encode('utf-8'))
        elif self.path == '/api/sudoku/submitSolvedPuzzle':
            data = self.rfile.read(int(self.headers.get('Content-Length')))
            jsonParsedData = json.loads(data.decode('utf-8'))
            if jsonParsedData:
                self._set_headers()
                dbConn = sqlite3.connect('./sudoku_database.db')
                dbCur = dbConn.cursor()
                dbCur.execute('''CREATE TABLE IF NOT EXISTS solved_sudoku_grids (
                                                                username TEXT NOT NULL,
                                                                grid_json_string TEXT NOT NULL,
                                                                used_solver BOOLEAN)''')
                dbCur.execute('INSERT INTO solved_sudoku_grids (username, grid_json_string, used_solver) VALUES (?, ?, ?)', (jsonParsedData['username'], json.dumps(jsonParsedData['grid_json_string']), jsonParsedData['used_solver']))
                dbConn.commit()
                dbConn.close()
                self.wfile.write(json.dumps({'success': True}).encode('utf-8'))
            else:
                self._set_headers(400, 'text/plain')
                self.wfile.write('Please provide a valid JSON object'.encode('utf-8'))
        elif self.path == '/api/sudoku/getSolvedPuzzles':
            data = self.rfile.read(int(self.headers.get('Content-Length')))
            print('data', data)
            jsonParsedData = json.loads(data.decode('utf-8'))
            print('jsonParsedData', jsonParsedData)
            if jsonParsedData:
                usernameString = jsonParsedData['username']
                print('usernameString', usernameString)
                if usernameString:
                    try:
                        dbConn = sqlite3.connect('./sudoku_database.db')
                        dbCur = dbConn.cursor()
                        dbCur.execute('''CREATE TABLE IF NOT EXISTS solved_sudoku_grids (
                                                                        username TEXT NOT NULL,
                                                                        grid_json_string TEXT NOT NULL,
                                                                        used_solver BOOLEAN)''')
                        dbCur.execute('SELECT * FROM solved_sudoku_grids WHERE username = ?', (usernameString,))
                        dbRecords = dbCur.fetchall()
                        print('dbRecords', dbRecords)
                        jsObject = []
                        for index, record in enumerate(dbRecords):
                            jsObject.append({'username': record[0], 'grid': json.loads(record[1]), 'used_solver': record[2]})
                        print('jsObject', jsObject)
                        dbConn.close()
                        self._set_headers()
                        self.wfile.write(json.dumps(jsObject).encode('utf-8'))
                    except:
                        self._set_headers(500, 'text/plain')
                        self.wfile.write('Error retrieving database information')

if __name__ == '__main__':
    try:
        server_address = ('', 8003)
        httpd = http.server.HTTPServer(server_address, MyHandler)
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.load_cert_chain(certfile='./cert.pem', keyfile='./key.pem')
        httpd.socket = context.wrap_socket(httpd.socket, server_side=True)
        print("Starting HTTPS server on port 8003...")
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("Shutting down server...")
        httpd.shutdown()
