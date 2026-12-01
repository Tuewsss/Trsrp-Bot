// Pequenas ajudas para os eventos de log
const { ChannelType } = require('discord.js');
const config = require('../config');
const cfg = require('./configuracoes');

const cortar = (texto, max = 1000) => (texto && texto.length > max ? `${texto.slice(0, max - 1)}…` : texto ?? '');

// Não loga o que acontece dentro dos próprios canais de log (evita bagunça)
const ehCanalDeLog = (canalId) => Object.values(cfg.get(cfg.CHAVES.canaisLogs, {})).includes(canalId);

function resumoMensagem(m) {
  if (m.partial) return '*Mensagem antiga: não estava na memória do bot, então o conteúdo não é conhecido.*';
  const partes = [];
  if (m.content) partes.push(cortar(m.content, 3000));
  else if (!config.lerConteudo) partes.push('*Texto indisponível (Message Content Intent desligado).*');
  if (m.attachments.size) partes.push(`📎 ${m.attachments.map((a) => a.name).join(', ')}`);
  if (m.stickers.size) partes.push(`🏷️ ${m.stickers.map((s) => s.name).join(', ')}`);
  return partes.join('\n') || '*(sem texto)*';
}

const TIPOS_CANAL = {
  [ChannelType.GuildText]: 'texto',
  [ChannelType.GuildVoice]: 'voz',
  [ChannelType.GuildCategory]: 'categoria',
  [ChannelType.GuildAnnouncement]: 'anúncios',
  [ChannelType.GuildStageVoice]: 'palco',
  [ChannelType.GuildForum]: 'fórum',
  [ChannelType.GuildMedia]: 'mídia',
};
const tipoCanal = (c) => TIPOS_CANAL[c.type] ?? 'outro';

module.exports = { cortar, ehCanalDeLog, resumoMensagem, tipoCanal };
