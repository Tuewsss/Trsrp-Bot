const { Events, AttachmentBuilder } = require('discord.js');
const logs = require('../servicos/logs');
const { ehCanalDeLog } = require('../servicos/logsUtil');

// Quando o /limpar (ou outro bot) apaga várias de uma vez
module.exports = {
  name: Events.MessageBulkDelete,
  async execute(mensagens, canal) {
    if (!canal.guild || ehCanalDeLog(canal.id)) return;

    const linhas = [...mensagens.values()]
      .sort((a, b) => a.createdTimestamp - b.createdTimestamp)
      .map((m) =>
        m.partial
          ? `[${m.id}] (mensagem antiga, não estava na memória do bot)`
          : `[${m.createdAt.toISOString().replace('T', ' ').slice(0, 19)}] ${m.author.username}: ${m.content}${m.attachments.size ? ` [${m.attachments.size} anexo(s)]` : ''}`,
      );

    await logs.registrar(canal.guild, 'mensagens', {
      titulo: '🧹 Mensagens apagadas em massa',
      descricao: `**${mensagens.size}** mensagens em ${canal}`,
      arquivos: [new AttachmentBuilder(Buffer.from(linhas.join('\n'), 'utf8'), { name: `apagadas-${canal.name}.txt` })],
    });
  },
};
