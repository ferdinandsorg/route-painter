#!/usr/bin/env node

const [major, minor] = process.versions.node.split(".").map(Number);

if (major < 20 || (major === 20 && minor < 19)) {
  console.error(`
❌ Node.js ${process.versions.node} ist zu alt.

Dieses Projekt benötigt mindestens Node.js 20.19 (für Vite 8).

Installation (ohne nvm):

  brew install node
  # oder von https://nodejs.org/ die LTS-Version installieren

Danach:

  cd client && rm -rf node_modules package-lock.json && npm install
  cd .. && npm run dev
`);
  process.exit(1);
}
