import sqlite3

if __name__ == '__main__':
    dbConn = sqlite3.connect('./sudoku_database.db')
    dbCur = dbConn.cursor()
    dbCur.execute('DROP TABLE IF EXISTS solved_sudoku_grids')
    dbConn.commit()
    dbConn.close()