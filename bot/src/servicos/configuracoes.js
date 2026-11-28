// Configurações que a Adm muda pelo /config. Ficam na tabela "config" do banco (valor em JSON).
const db = require('../db');

const ler = db.prepare('SELECT valor FROM config WHERE chave = ?');
const gravar = db.prepare(`
  INSERT INTO config (chave, valor, atualizado_em) VALUES (?, ?, datetime('now'))
  ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor, atualizado_em = excluded.atualizado_em
`);
const apagar = db.prepare('DELETE FROM config WHERE chave = ?');

// Chaves usadas (para não espalhar texto solto pelo código)
const CHAVES = {
  canaisLogs: 'logs.canais', // { moderacao: idCanal, mensagens: idCanal, ... }
  logsDesligados: 'logs.desligados', // ['voz', ...]
  boasVindas: 'boas_vindas', // { canal, mensagem }
  cargoStaff: 'cargo_staff',
  cargoAdm: 'cargo_adm',
  autorole: 'autorole',
  regraFiltro: 'filtro.regra', // id da regra de AutoMod criada pelo bot
  statusBot: 'bot.status',
  regras: 'regras', // texto das regras do /regras
  canalSugestoes: 'sugestoes.canal',
  contador: 'contador', // { canal, formato }
  categoriaTickets: 'tickets.categoria',
};

function get(chave, padrao = null) {
  const r = ler.get(chave);
  if (!r) return padrao;
  try {
    return JSON.parse(r.valor);
  } catch {
    return padrao;
  }
}

// null/undefined apaga a chave
function set(chave, valor) {
  if (valor === null || valor === undefined) apagar.run(chave);
  else gravar.run(chave, JSON.stringify(valor));
}

module.exports = { CHAVES, get, set };
