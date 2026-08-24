import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import db, { setupDatabase } from './database';

async function startServer() {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const app = express();
  const PORT = 3000;

app.use(express.json());

setupDatabase();

// Get all keys with optional search
app.get('/api/keys', (req, res) => {
  const { building, resident_name } = req.query;
  try {
    let query = 'SELECT * FROM keys';
    const params = [];
    const conditions = [];

    if (building) {
      conditions.push('building LIKE ?');
      params.push(`%${building}%`);
    }

    if (resident_name) {
      conditions.push('resident_name LIKE ?');
      params.push(`%${resident_name}%`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    const stmt = db.prepare(query);
    const keys = stmt.all(params);
    res.json(keys);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch keys' });
  }
});

// Add a new key
app.post('/api/keys', (req, res) => {
  const { building, resident_name, key_code, notes } = req.body;
  if (!building || !resident_name || !key_code) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    const stmt = db.prepare('INSERT INTO keys (building, resident_name, key_code, notes) VALUES (?, ?, ?, ?)');
    const info = stmt.run(building, resident_name, key_code, notes);
    res.status(201).json({ id: info.lastInsertRowid });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({ error: 'Key code must be unique.' });
    }
    res.status(500).json({ error: 'Failed to add key' });
  }
});

// Get movements for a key
app.get('/api/keys/:key_id/movements', (req, res) => {
    const { key_id } = req.params;
    try {
        const stmt = db.prepare('SELECT * FROM movements WHERE key_id = ? ORDER BY checkout_date DESC');
        const movements = stmt.all(key_id);
        res.json(movements);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch movements' });
    }
});

// Add a new movement (checkout)
app.post('/api/keys/:key_id/movements', (req, res) => {
    const { key_id } = req.params;
    const { person_name, notes } = req.body;
    if (!person_name) {
        return res.status(400).json({ error: 'Person name is required' });
    }
    try {
        const checkout_date = new Date().toISOString();
        const stmt = db.prepare('INSERT INTO movements (key_id, person_name, checkout_date, notes) VALUES (?, ?, ?, ?)');
        const info = stmt.run(key_id, person_name, checkout_date, notes);
        res.status(201).json({ id: info.lastInsertRowid });
    } catch (error) {
        res.status(500).json({ error: 'Failed to add movement' });
    }
});

// Update a movement (checkin)
app.put('/api/movements/:movement_id', (req, res) => {
    const { movement_id } = req.params;
    try {
        const checkin_date = new Date().toISOString();
        const stmt = db.prepare('UPDATE movements SET checkin_date = ? WHERE id = ?');
        const info = stmt.run(checkin_date, movement_id);
        if (info.changes > 0) {
            res.status(200).json({ message: 'Key checked in successfully.' });
        } else {
            res.status(404).json({ error: 'Movement not found.' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to check in key' });
    }
});


  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
        app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) {
        return next();
      }
      try {
        const template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).send(html);
      } catch (e) {
        const err = e as Error;
        vite.ssrFixStacktrace(err);
        next(err);
      }
    });
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist/index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
