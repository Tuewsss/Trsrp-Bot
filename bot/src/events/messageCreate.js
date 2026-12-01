const { Events } = require('discord.js');
const config = require('../config');
const { salvarMembro } = require('../servicos/membros');
const { registrarMensagem } = require('../servicos/xp');
const { aoMandarMensagem } = require('../servicos/afk');
const visual = require('../visual');

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {
    if (!message.inGuild() || message.author.bot || !message.member) return;

    await aoMandarMensagem(message).catch((e) => console.error('AFK:', e.message));

    let r = registrarMensagem(message.author.id);
    // Pessoa ainda não estava no banco (ex.: entrou com o bot desligado)
    if (r.existe === false) {
      salvarMembro(message.member);
      r = registrarMensagem(message.author.id);
    }
    if (!r.subiu) return;

    const canal = (config.canalNiveis && message.guild.channels.cache.get(config.canalNiveis)) || message.channel;
    await canal
      .send(`${visual.e('nivel')} ${message.author} subiu para o **nível ${r.nivel}**! ${visual.e('coracao')}`)
      .catch((e) => console.error('Aviso de nível:', e.message));
  },
};
