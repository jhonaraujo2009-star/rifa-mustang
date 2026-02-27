const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./rifa.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS numeros (
        id TEXT PRIMARY KEY,
        estado TEXT DEFAULT 'disponible',
        nombre TEXT DEFAULT '',
        telefono TEXT DEFAULT '',
        notas TEXT DEFAULT ''
    )`);

    db.get("SELECT COUNT(*) as count FROM numeros", (err, row) => {
        if (row && row.count === 0) {
            const stmt = db.prepare("INSERT INTO numeros (id) VALUES (?)");
            for (let i = 0; i < 1000; i++) {
                stmt.run(i.toString().padStart(3, '0'));
            }
            stmt.finalize();
        }
    });
});

module.exports = db;