const { Events } = require('discord.js');
const { marcarSaida, sincronizarServidor } = require('../servicos/membros');

module.exports = {
  name: Events.GuildMemberRemove,
  async execute(member) {
    // Não apaga: se a pessoa voltar, o XP e o perfil continuam lá
    marcarSaida(member.id);
    sincronizarServidor(member.guild).catch(() => {});
  },
};
