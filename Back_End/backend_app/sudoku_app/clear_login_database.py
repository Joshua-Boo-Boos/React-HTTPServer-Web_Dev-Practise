import sqlite3

if __name__ == '__main__':
    dbConn = sqlite3.connect('./login_database.db')
    dbCur = dbConn.cursor()
    dbCur.execute('DROP TABLE IF EXISTS login_details')
    dbConn.commit()
    dbConn.close()