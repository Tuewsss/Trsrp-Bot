// Membros ausentes: quem mencionar recebe o aviso; quem voltar a falar sai do AFK
const db = require('../db');
const { formatarDuracao } = require('./tempo');

const buscar = db.prepare('SELECT * FROM afk WHERE user_id = ?');
const marcar = db.prepare(`
  INSERT INTO afk (user_id, motivo, desde) VALUES (?, ?, ?)
  ON CONFLICT (user_id) DO UPDATE SET motivo = excluded.motivo, desde = excluded.desde
`);
const tirar = db.prepare('DELETE FROM afk WHERE user_id = ?');

// Para não responder a mesma menção várias vezes seguidas no mesmo canal
const avisados = new Map(); // `${canal}:${user}` -> timestamp
const ESPERA_AVISO_MS = 60_000;

async function aoMandarMensagem(message) {
  const eu = buscar.get(message.author.id);
  if (eu && Date.now() - eu.desde > 5_000) {
    tirar.run(message.author.id);
    const r = await message
      .reply({ content: `Bem-vindo(a) de volta, ${message.member.displayName}! Você ficou ausente por ${formatarDuracao(Date.now() - eu.desde)}.`, allowedMentions: { repliedUser: false } })
      .catch(() => null);
    if (r) setTimeout(() => r.delete().catch(() => {}), 10_000);
  }

  const linhas = [];
  for (const user of message.mentions.users.values()) {
    if (user.id === message.author.id || user.bot) continue;
    const afk = buscar.get(user.id);
    if (!afk) continue;
    const chave = `${message.channelId}:${user.id}`;
    if (Date.now() - (avisados.get(chave) ?? 0) < ESPERA_AVISO_MS) continue;
    if (avisados.size > 1000) avisados.clear();
    avisados.set(chave, Date.now());
    linhas.push(`💤 **${user.displayName ?? user.username}** está ausente desde <t:${Math.floor(afk.desde / 1000)}:R>${afk.motivo ? `: ${afk.motivo}` : '.'}`);
  }
  if (linhas.length) {
    await message.reply({ content: linhas.slice(0, 5).join('\n'), allowedMentions: { parse: [], repliedUser: false } }).catch(() => {});
  }
}

module.exports = { buscar, marcar: (id, motivo) => marcar.run(id, motivo, Date.now()), tirar: (id) => tirar.run(id), aoMandarMensagem };
