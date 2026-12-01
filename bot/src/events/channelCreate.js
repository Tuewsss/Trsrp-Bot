const { Events } = require('discord.js');
const logs = require('../servicos/logs');
const { tipoCanal } = require('../servicos/logsUtil');

module.exports = {
  name: Events.ChannelCreate,
  async execute(canal) {
    if (!canal.guild) return;
    await logs.registrar(canal.guild, 'servidor', {
      titulo: '➕ Canal criado',
      descricao: `${canal} · \`${canal.name}\` (${tipoCanal(canal)})${canal.parent ? `\nCategoria: **${canal.parent.name}**` : ''}`,
    });
  },
};
