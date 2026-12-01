const { Events } = require('discord.js');
const logs = require('../servicos/logs');

module.exports = {
  name: Events.GuildRoleCreate,
  async execute(cargo) {
    await logs.registrar(cargo.guild, 'cargos', { titulo: '✨ Cargo criado', descricao: `${cargo} · \`${cargo.name}\``, cor: cargo.color || undefined });
  },
};
