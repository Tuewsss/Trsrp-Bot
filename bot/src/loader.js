const fs = require('node:fs');
const path = require('node:path');

const PASTA_COMANDOS = path.join(__dirname, 'commands');

// Lê todos os .js de uma pasta, incluindo subpastas
function arquivosJs(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return arquivosJs(full);
    return e.name.endsWith('.js') ? [full] : [];
  });
}

// Cada comando ganha a categoria = nome da pasta (commands/<categoria>/arquivo.js)
function carregarComandos() {
  const vistos = new Map();
  for (const arquivo of arquivosJs(PASTA_COMANDOS)) {
    const cmd = require(arquivo);
    if (!cmd.data || !cmd.execute) continue;
    cmd.categoria = path.relative(PASTA_COMANDOS, arquivo).split(path.sep)[0];
    const nome = cmd.data.name;
    if (vistos.has(nome)) throw new Error(`Comando /${nome} repetido em ${vistos.get(nome)} e ${arquivo}`);
    vistos.set(nome, arquivo);
  }
  return [...vistos.values()].map((f) => require(f));
}

module.exports = { arquivosJs, carregarComandos };
