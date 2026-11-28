const { Events } = require('discord.js');
const { salvarMembro } = require('../servicos/membros');

// Trocou apelido, avatar do servidor ou cargos? Atualiza no banco do site.
module.exports = {
  name: Events.GuildMemberUpdate,
  async execute(_antes, depois) {
    salvarMembro(depois);
  },
};
