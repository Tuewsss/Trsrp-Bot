const { Events } = require('discord.js');
const config = require('../config');
const logs = require('../servicos/logs');

// Avatar ou nome de usuário da conta (vale para todos os servidores)
module.exports = {
  name: Events.UserUpdate,
  async execute(antes, depois) {
    if (antes.partial || depois.bot) return;
    const guild = depois.client.guilds.cache.get(config.guildId) ?? depois.client.guilds.cache.first();
    if (!guild?.members.cache.has(depois.id)) return;

    if (antes.avatar !== depois.avatar) {
      await logs.registrar(guild, 'membros', { titulo: '🖼️ Avatar alterado', autor: depois, alvo: depois, descricao: `${depois}` });
    }
    if (antes.username !== depois.username || antes.globalName !== depois.globalName) {
      await logs.registrar(guild, 'membros', {
        titulo: '🪪 Nome da conta alterado',
        autor: depois,
        descricao: `${depois}\n**Antes:** ${antes.globalName ?? antes.username} (@${antes.username})\n**Depois:** ${depois.globalName ?? depois.username} (@${depois.username})`,
      });
    }
  },
};
