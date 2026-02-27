const express = require('express');
const cors = require('cors');
const db = require('./database');
const fs = require('fs');
const path = require('path');
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Crear carpeta de respaldos y tabla de textos
const backupDir = './backups';
if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir);

db.serialize(() => {
    db.run("CREATE TABLE IF NOT EXISTS config (id TEXT PRIMARY KEY, valor TEXT)");
    db.run("INSERT OR IGNORE INTO config (id, valor) VALUES ('titulo', 'MUSTANG 250cc'), ('info', 'Saludos mi estimado...')");
});

// Enviar números y textos a la web
app.get('/api/datos', (req, res) => {
    db.all("SELECT * FROM numeros ORDER BY id ASC", [], (err, numeros) => {
        db.all("SELECT * FROM config", [], (err, config) => {
            if(err) return res.json({ numeros: [], config: {} });
            res.json({ numeros, config: Object.fromEntries(config.map(c => [c.id, c.valor])) });
        });
    });
});

// Guardar ventas
app.post('/api/update', (req, res) => {
    const { ids, estado, nombre, pass } = req.body;
    if (pass !== 'admin123') return res.status(403).json({});
    const stmt = db.prepare("UPDATE numeros SET estado = ?, nombre = ? WHERE id = ?");
    ids.map(id => id.toString().trim().padStart(3, '0')).forEach(id => stmt.run(estado, nombre || '', id));
    stmt.finalize(() => res.json({ success: true }));
});

// Guardar título y texto
app.post('/api/config', (req, res) => {
    const { titulo, info, pass } = req.body;
    if (pass !== 'admin123') return res.status(403).json({});
    if (titulo) db.run("UPDATE config SET valor = ? WHERE id = 'titulo'", [titulo]);
    if (info) db.run("UPDATE config SET valor = ? WHERE id = 'info'", [info]);
    res.json({ success: true });
});

// Botón Limpiar Todo
app.post('/api/reset', (req, res) => {
    if (req.body.pass !== 'admin123') return res.status(403).json({});
    db.run("UPDATE numeros SET estado = 'disponible', nombre = ''", () => res.json({ success: true }));
});

// Botón Respaldo
app.post('/api/backup', (req, res) => {
    if (req.body.pass !== 'admin123') return res.status(403).json({});
    fs.copyFileSync('./rifa.db', path.join(backupDir, `manual_${Date.now()}.db`));
    res.json({ success: true });
});

// Botón Restaurar
app.post('/api/restore', (req, res) => {
    if (req.body.pass !== 'admin123') return res.status(403).json({});
    const files = fs.readdirSync(backupDir).sort();
    if (files.length > 0) fs.copyFileSync(path.join(backupDir, files[files.length - 1]), './rifa.db');
    res.json({ success: true });
});

app.listen(3000, () => console.log('🚀 Sistema Listo en el puerto 3000'));