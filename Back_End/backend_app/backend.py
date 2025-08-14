import subprocess
import os

def run_python_file_async(python_file_path):
    # Run the python file asynchronously so it doesn't block
    process = subprocess.Popen(['python', python_file_path])
    print(f"Started {python_file_path} with PID {process.pid}")
    return process

if __name__ == '__main__':
    cwd = os.getcwd()
    pythonFile1 = cwd + '/ai_app/backend_ai.py'
    pythonFile2 = cwd + '/chat_app/backend_chat.py'
    pythonFile3 = cwd + '/game_app/backend_game.py'
    pythonFile4 = cwd + '/sudoku_app/backend_sudoku.py'
    fileList = [pythonFile1, pythonFile2, pythonFile3, pythonFile4]
    for file_path in fileList:
        run_python_file_async(file_path)