const { Events } = require('discord.js');
const logs = require('../servicos/logs');

module.exports = {
  name: Events.VoiceStateUpdate,
  async execute(antes, depois) {
    if (antes.channelId === depois.channelId) return; // mutar/desmutar não conta
    const membro = depois.member ?? antes.member;
    if (!membro || membro.user.bot) return;

    let titulo;
    let descricao;
    if (!antes.channelId) {
      titulo = '🔊 Entrou na call';
      descricao = `${membro} entrou em <#${depois.channelId}>`;
    } else if (!depois.channelId) {
      titulo = '🔇 Saiu da call';
      descricao = `${membro} saiu de <#${antes.channelId}>`;
    } else {
      titulo = '🔀 Trocou de call';
      descricao = `${membro}: <#${antes.channelId}> → <#${depois.channelId}>`;
    }
    await logs.registrar(depois.guild, 'voz', { titulo, descricao, autor: membro.user });
  },
};
