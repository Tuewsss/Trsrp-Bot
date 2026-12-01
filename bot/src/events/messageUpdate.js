const { Events } = require('discord.js');
const config = require('../config');
const logs = require('../servicos/logs');
const { cortar, ehCanalDeLog } = require('../servicos/logsUtil');

module.exports = {
  name: Events.MessageUpdate,
  async execute(antes, depois) {
    // Sem o texto não dá para mostrar o antes/depois (e evita log quando só carregou uma prévia de link)
    if (!config.lerConteudo || !depois.guild || depois.author?.bot || ehCanalDeLog(depois.channelId)) return;
    if (antes.partial || antes.content === depois.content) return;

    await logs.registrar(depois.guild, 'mensagens', {
      titulo: '✏️ Mensagem editada',
      autor: depois.author,
      descricao: `**Canal:** <#${depois.channelId}> · **De:** ${depois.author} · [ir para a mensagem](${depois.url})`,
      campos: [
        { name: 'Antes', value: cortar(antes.content) || '*(vazia)*' },
        { name: 'Depois', value: cortar(depois.content) || '*(vazia)*' },
      ],
    });
  },
};
