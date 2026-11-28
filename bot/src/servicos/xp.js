// Sistema de XP por mensagens
const db = require('../db');
const config = require('../config');
const { calcularNivel } = require('../../../shared/niveis');

const sortear = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

/**
 * Conta a mensagem e, se passou o intervalo, dá XP.
 * Devolve { subiu: true, nivel } quando a pessoa sobe de nível.
 */
function registrarMensagem(userId) {
  const m = db.prepare('SELECT xp, nivel, ultimo_xp_em FROM membros WHERE user_id = ?').get(userId);
  if (!m) return { existe: false, subiu: false };

  const agora = Date.now();
  if (agora - m.ultimo_xp_em < config.xp.intervaloMs) {
    db.prepare('UPDATE membros SET mensagens = mensagens + 1 WHERE user_id = ?').run(userId);
    return { subiu: false };
  }

  const xp = m.xp + sortear(config.xp.min, config.xp.max);
  const { nivel } = calcularNivel(xp);
  db.prepare(
    'UPDATE membros SET xp = ?, nivel = ?, mensagens = mensagens + 1, ultimo_xp_em = ? WHERE user_id = ?',
  ).run(xp, nivel, agora, userId);

  return { subiu: nivel > m.nivel, nivel };
}

// Posição no ranking (1 = primeiro). Conta só quem está no servidor e não é bot.
function posicao(userId) {
  const r = db.prepare(`
    SELECT COUNT(*) + 1 AS pos FROM membros
    WHERE no_servidor = 1 AND bot = 0 AND xp > (SELECT xp FROM membros WHERE user_id = ?)
  `).get(userId);
  return r.pos;
}

function top(limite = 10) {
  return db.prepare(`
    SELECT user_id, nome, xp, nivel FROM membros
    WHERE no_servidor = 1 AND bot = 0 AND xp > 0
    ORDER BY xp DESC LIMIT ?
  `).all(limite);
}

module.exports = { registrarMensagem, posicao, top };
