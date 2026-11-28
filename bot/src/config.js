// Lê o .env da pasta bot/ (funciona mesmo rodando de outra pasta)
const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const lista = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);
const numero = (v, padrao) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : padrao);

module.exports = {
  token: process.env.DISCORD_TOKEN,
  clientId: process.env.CLIENT_ID,
  guildId: process.env.GUILD_ID,

  canalBoasVindas: process.env.WELCOME_CHANNEL_ID,
  canalNiveis: process.env.NIVEL_CHANNEL_ID, // vazio = avisa no próprio canal da mensagem

  // IDs dos cargos de staff, do mais alto pro mais baixo (ex.: Dona,Admin,Mod)
  cargosStaff: lista(process.env.STAFF_CARGOS),

  siteUrl: process.env.SITE_URL,

  // Liga o Message Content Intent (precisa ativar no Portal do Desenvolvedor).
  // Sem ele, o log de mensagens apagadas/editadas e o arquivo do ticket não têm o texto.
  lerConteudo: ['1', 'true', 'sim'].includes(String(process.env.LER_CONTEUDO).toLowerCase()),

  // IDs de usuário com nível Dono (a dona do servidor já entra sozinha)
  donos: lista(process.env.DONOS),

  xp: {
    min: numero(process.env.XP_MIN, 15),
    max: numero(process.env.XP_MAX, 25),
    intervaloMs: numero(process.env.XP_INTERVALO_S, 60) * 1000, // evita farmar XP com spam
  },

  // De quanto em quanto tempo atualiza "membros online" no banco
  atualizarContagemMs: 5 * 60 * 1000,
};
