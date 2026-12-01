// Guarda os lembretes no banco (sobrevivem a reinícios) e confere a cada 15 segundos
const db = require('../db');

const MAX_POR_PESSOA = 25;

const inserir = db.prepare('INSERT INTO lembretes (user_id, canal_id, mensagem, quando) VALUES (?, ?, ?, ?)');
const contar = db.prepare('SELECT COUNT(*) AS n FROM lembretes WHERE user_id = ?');
const vencidos = db.prepare('SELECT * FROM lembretes WHERE quando <= ? ORDER BY quando LIMIT 50');
const apagar = db.prepare('DELETE FROM lembretes WHERE id = ?');

function criar(userId, canalId, mensagem, quando) {
  if (contar.get(userId).n >= MAX_POR_PESSOA) return null;
  return Number(inserir.run(userId, canalId, mensagem, quando).lastInsertRowid);
}

async function entregar(client, l) {
  const texto = `⏰ <@${l.user_id}>, você pediu para eu lembrar:\n> ${l.mensagem.replaceAll('\n', '\n> ')}`;
  const permitir = { allowedMentions: { users: [l.user_id] } };
  const canal = l.canal_id ? await client.channels.fetch(l.canal_id).catch(() => null) : null;
  if (canal?.isTextBased() && (await canal.send({ content: texto, ...permitir }).catch(() => null))) return;
  // Canal sumiu ou o bot não pode falar lá: tenta por mensagem privada
  const user = await client.users.fetch(l.user_id).catch(() => null);
  await user?.send(texto).catch(() => {});
}

function iniciar(client) {
  let rodando = false;
  setInterval(async () => {
    if (rodando) return;
    rodando = true;
    try {
      for (const l of vencidos.all(Date.now())) {
        apagar.run(l.id); // apaga antes: se der erro, não fica repetindo
        await entregar(client, l);
      }
    } catch (err) {
      console.error('Lembretes:', err.message);
    } finally {
      rodando = false;
    }
  }, 15_000);
}

module.exports = { criar, iniciar, MAX_POR_PESSOA };
