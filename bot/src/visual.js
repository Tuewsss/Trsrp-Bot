// Identidade visual dos embeds: cor do tema, emojis do servidor e formatação.
// Para trocar um emoji, mude só aqui. Se o emoji sumir do servidor, usa a "reserva".
const { time } = require('discord.js');

const COR = 0xf4b6cc; // rosa claro do tema

// [nome no servidor, id, animado?, reserva]
const EMOJIS = {
  brilho: ['melody_sparkle', '1532818459560513686', true, '✨'],
  coracao: ['bunny_heartbounce', '1532799541244330205', true, '💗'],
  abraco: ['bunny_hug', '1532799550656483390', true, '🤗'],
  dono: ['kuromi_rose', '1532800060474003688', false, '👑'],
  calendario: ['cinnamoroll_cute', '1532799760614817974', false, '📅'],
  entrada: ['bunny_happy', '1532799531475800124', false, '📥'],
  conta: ['cinnamoroll_earsup', '1532799780240097472', false, '🪪'],
  membros: ['bunny_love', '1532799573406253107', false, '👥'],
  bot: ['melody_glasses', '1532817946588483644', true, '🤖'],
  site: ['melody_read', '1532818319059587083', true, '🌐'],
  canais: ['melody_phone', '1532818238336012288', true, '💬'],
  cargos: ['kuromi_wink', '1532814614134394901', false, '🎀'],
  emojis: ['melody_cheerful', '1532814643276288031', false, '😊'],
  boost: ['cinnamoroll_fly', '1532799790075740351', false, '🚀'],
  nivel: ['melody_clap', '1532814653699264512', true, '⭐'],
  mensagens: ['melody_giggle', '1532817936983527515', true, '💬'],
  xp: ['cinnamoroll_cheerful1', '1532799740859781160', false, '✨'],
  apelido: ['bunny_blush', '1532799500610048145', false, '🏷️'],
  bio: ['bunny_plush', '1532799592033157263', false, '📝'],
  regras: ['melody_reading', '1532818328878448744', true, '📜'],
  ideia: ['melody_idea', '1532818037533704272', true, '💡'],
  ticket: ['melody_ok1', '1532818219499262105', true, '🎫'],
  ajuda: ['melody_question', '1532818293520601219', true, '❔'],
  ranking: ['kuromi_heart_eyes', '1532800039263535174', false, '🏆'],
  imagem: ['cinnamoroll_wow', '1532799962637668445', false, '🖼️'],
  tchau: ['cinnamoroll_sad', '1532799906232930466', false, '👋'],
  sono: ['kuromi_sleeping', '1532800099246280727', true, '💤'],
};

let cliente = null;
/** Chamado no index.js: com o cliente, dá para saber se o emoji ainda existe */
const usarCliente = (c) => {
  cliente = c;
};

const disponivel = (id) => !cliente?.isReady() || cliente.emojis.cache.has(id);

/** Emoji pronto para texto: e('coracao') -> <a:bunny_heartbounce:123> */
function e(chave) {
  const [nome, id, animado, reserva] = EMOJIS[chave];
  return disponivel(id) ? `<${animado ? 'a' : ''}:${nome}:${id}>` : reserva;
}

/** Emoji para botões e menus */
function emojiBotao(chave) {
  const [nome, id, animado, reserva] = EMOJIS[chave];
  return disponivel(id) ? { id, name: nome, animated: animado } : { name: reserva };
}

const numero = (n) => Number(n ?? 0).toLocaleString('pt-BR');
const plural = (n, um, varios) => `${numero(n)} ${n === 1 ? um : varios}`;
const data = (d) => `${time(d, 'D')} · ${time(d, 'R')}`;

function barra(atual, total, tamanho = 12) {
  const cheio = Math.max(0, Math.min(tamanho, Math.round((atual / total) * tamanho)));
  return '▰'.repeat(cheio) + '▱'.repeat(tamanho - cheio);
}

/** Linha "emoji **Rótulo** valor" */
const linha = (chave, rotulo, valor) => `${e(chave)} **${rotulo}** ${valor}`;

module.exports = { COR, EMOJIS, usarCliente, e, emojiBotao, numero, plural, data, barra, linha };
