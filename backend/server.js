
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const DATA_PATH = path.join(__dirname, 'data', 'collegeInfo.json');

function readInfo() {
  try {
    const raw = fs.readFileSync(DATA_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to read collegeInfo.json', e);
    return null;
  }
}
 
app.get('/api/info', (req, res) => {
  const info = readInfo();
  if (!info) return res.status(500).json({ error: 'info not available' });
  res.json(info);
});


app.post('/api/info', (req, res) => {
  const payload = req.body;
  try {
    fs.writeFileSync(DATA_PATH, JSON.stringify(payload, null, 2), 'utf8');
    return res.json({ ok: true });
  } catch (err) {
    console.error('Failed to write file', err);
    return res.status(500).json({ error: 'write failed' });
  }
});

let messages = [];
app.get('/api/messages', (req, res) => res.json(messages));
app.post('/api/messages', (req, res) => {
  const { sender, text } = req.body;
  const msg = { sender: sender || 'user', text: text || '', ts: Date.now() };
  messages.push(msg);
  if (messages.length > 1000) messages = messages.slice(-500);
  res.json({ ok: true, msg });
});

const port = process.env.PORT || 5000;
app.listen(port, () => console.log('Backend listening on', port));
