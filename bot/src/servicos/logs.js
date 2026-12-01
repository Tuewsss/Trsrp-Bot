// Envia registros para o canal de cada tipo de log (definido em /config canal-logs)
const { EmbedBuilder } = require('discord.js');
const cfg = require('./configuracoes');

const TIPOS = {
  moderacao: 'Moderação',
  mensagens: 'Mensagens',
  membros: 'Membros',
  cargos: 'Cargos',
  voz: 'Voz',
  servidor: 'Servidor',
  economia: 'Economia',
  registros: 'Registros',
};

const CORES = {
  moderacao: 0xc0392b,
  mensagens: 0x7f8c8d,
  membros: 0x2e86c1,
  cargos: 0x8e44ad,
  voz: 0x16a085,
  servidor: 0x1a1a1a,
  economia: 0xd4ac0d,
  registros: 0xca6f1e,
};

function canalDoTipo(guild, tipo) {
  if (cfg.get(cfg.CHAVES.logsDesligados, []).includes(tipo)) return null;
  const id = cfg.get(cfg.CHAVES.canaisLogs, {})[tipo];
  return id ? guild.channels.cache.get(id) ?? null : null;
}

/**
 * registrar(guild, 'moderacao', { titulo, descricao, autor (User), alvo (User), campos, cor })
 * Nunca lança erro: log que falha não pode quebrar o comando.
 */
async function registrar(guild, tipo, { titulo, descricao, autor, alvo, campos = [], cor, arquivos = [] } = {}) {
  try {
    const canal = canalDoTipo(guild, tipo);
    if (!canal?.isTextBased()) return;

    const embed = new EmbedBuilder()
      .setColor(cor ?? CORES[tipo] ?? 0x1a1a1a)
      .setTitle(titulo ?? TIPOS[tipo])
      .setFooter({ text: TIPOS[tipo] ?? tipo })
      .setTimestamp();
    if (descricao) embed.setDescription(descricao.slice(0, 4000));
    if (autor) embed.setAuthor({ name: `${autor.username} (${autor.id})`, iconURL: autor.displayAvatarURL() });
    if (alvo) embed.setThumbnail(alvo.displayAvatarURL({ size: 128 }));
    if (campos.length) embed.addFields(campos.slice(0, 25));

    await canal.send({ embeds: [embed], files: arquivos, allowedMentions: { parse: [] } });
  } catch (err) {
    console.error(`Log de ${tipo}:`, err.message);
  }
}

// Atalho para ações feitas por Staff/Adm num comando
function acao(interaction, tipo, dados) {
  return registrar(interaction.guild, tipo, { autor: interaction.user, ...dados });
}

module.exports = { TIPOS, registrar, acao, canalDoTipo };
