
const mysql = require('mysql2')

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'storevya_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
})

db.getConnection((err, connection) => {
    if (err) {
        console.error('Database connection failed:', err.message)
        return
    }

    console.log('Storevya MySQL Database Connected!')
    connection.release()
})

module.exports = db
