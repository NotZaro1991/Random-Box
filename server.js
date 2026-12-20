'use strict';

const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

// Static-only file server for the 100% client-side JavaScript Lucky Claw 3D app
const BLOCKED_PATHS = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/metadata.json',
  '/README.md',
  '/.env',
  '/.env.example',
]);

app.use((req, res, next) => {
  if (
    BLOCKED_PATHS.has(req.path) ||
    req.path.startsWith('/node_modules/') ||
    req.path === '/node_modules'
  ) {
    return res.status(404).send('Not Found');
  }
  next();
});

app.use(
  '/vendor/three',
  express.static(path.join(__dirname, 'node_modules', 'three'), {
    dotfiles: 'ignore',
    maxAge: '1d',
  })
);

app.use(
  express.static(path.join(__dirname, 'public'), {
    dotfiles: 'ignore',
    maxAge: '1h',
  })
);

app.use(
  express.static(__dirname, {
    dotfiles: 'ignore',
    index: 'index.html',
  })
);

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Lucky Claw 3D static server listening on http://${HOST}:${PORT}`);
});
