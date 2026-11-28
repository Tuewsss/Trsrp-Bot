const fs = require('node:fs');
const path = require('node:path');

// Lê todos os .js de uma pasta, incluindo subpastas
function arquivosJs(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return arquivosJs(full);
    return e.name.endsWith('.js') ? [full] : [];
  });
}

function carregarComandos() {
  return arquivosJs(path.join(__dirname, 'commands'))
    .map((f) => require(f))
    .filter((c) => c.data && c.execute);
}

module.exports = { arquivosJs, carregarComandos };
