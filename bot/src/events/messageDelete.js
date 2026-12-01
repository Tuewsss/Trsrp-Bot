const { Events } = require('discord.js');
const logs = require('../servicos/logs');
const { resumoMensagem, ehCanalDeLog } = require('../servicos/logsUtil');

module.exports = {
  name: Events.MessageDelete,
  async execute(message) {
    if (!message.guild || message.author?.bot || ehCanalDeLog(message.channelId)) return;

    await logs.registrar(message.guild, 'mensagens', {
      titulo: '🗑️ Mensagem apagada',
      autor: message.author ?? undefined,
      descricao: `**Canal:** <#${message.channelId}>${message.author ? ` · **De:** ${message.author}` : ''}\n\n${resumoMensagem(message)}`,
    });
  },
};
