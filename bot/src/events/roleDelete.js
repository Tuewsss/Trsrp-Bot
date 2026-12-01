const { Events } = require('discord.js');
const logs = require('../servicos/logs');

module.exports = {
  name: Events.GuildRoleDelete,
  async execute(cargo) {
    await logs.registrar(cargo.guild, 'cargos', { titulo: '🗑️ Cargo apagado', descricao: `\`${cargo.name}\` (${cargo.id})`, cor: cargo.color || undefined });
  },
};
