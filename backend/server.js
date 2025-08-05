const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(cors());
app.use(express.json());

const urlDatabase = {};

// Create short URL
app.post('/shorten', (req, res) => {
  const { originalUrl, expiryMinutes = 30, customCode } = req.body;

  const code = customCode || uuidv4().slice(0, 6);
  const expiry = Date.now() + expiryMinutes * 60 * 1000;

  if (urlDatabase[code]) {
    return res.status(400).json({ error: 'Shortcode already in use' });
  }

  urlDatabase[code] = {
    originalUrl,
    expiry,
    createdAt: Date.now(),
    clicks: []
  };

  res.json({
    shortUrl: `http://localhost:5000/${code}`,
    code,
    expiry: new Date(expiry).toISOString(),
  });
});

// Redirect short URL
app.get('/:code', (req, res) => {
  const { code } = req.params;
  const entry = urlDatabase[code];

  if (!entry || entry.expiry < Date.now()) {
    return res.status(404).json({ error: 'URL expired or not found' });
  }

  // Log the click
  entry.clicks.push({
    timestamp: new Date().toISOString(),
    source: req.headers.referer || 'direct',
    geo: 'unknown'
  });

  res.redirect(entry.originalUrl);
});

// Get stats
app.get('/stats/:code', (req, res) => {
  const { code } = req.params;
  const entry = urlDatabase[code];

  if (!entry) {
    return res.status(404).json({ error: 'URL not found' });
  }

  res.json({
    originalUrl: entry.originalUrl,
    createdAt: new Date(entry.createdAt).toISOString(),
    expiry: new Date(entry.expiry).toISOString(),
    clickCount: entry.clicks.length,
    clicks: entry.clicks
  });
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});