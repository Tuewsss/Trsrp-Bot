const { Events } = require('discord.js');
const logs = require('../servicos/logs');
const { tipoCanal } = require('../servicos/logsUtil');

module.exports = {
  name: Events.ChannelDelete,
  async execute(canal) {
    if (!canal.guild) return;
    await logs.registrar(canal.guild, 'servidor', {
      titulo: '➖ Canal apagado',
      descricao: `\`${canal.name}\` (${tipoCanal(canal)})${canal.parent ? `\nCategoria: **${canal.parent.name}**` : ''}`,
    });
  },
};
