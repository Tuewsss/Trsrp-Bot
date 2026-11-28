const { Events, EmbedBuilder } = require('discord.js');
const config = require('../config');
const { salvarMembro, sincronizarServidor } = require('../servicos/membros');

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member) {
    salvarMembro(member);
    sincronizarServidor(member.guild).catch(() => {});

    const canal = config.canalBoasVindas
      ? member.guild.channels.cache.get(config.canalBoasVindas)
      : member.guild.systemChannel;
    if (!canal) return;

    const embed = new EmbedBuilder()
      .setColor(0x1a1a1a)
      .setAuthor({ name: 'ADMITS ONE ♥' })
      .setTitle(`Bem-vindo(a), ${member.displayName}!`)
      .setDescription(
        `Que bom ter você no **${member.guild.name}**, ${member}.\n` +
          'Dá uma olhada nas regras e, se quiser aparecer no site, use `/perfil site`.',
      )
      .setThumbnail(member.displayAvatarURL({ size: 256 }))
      .setFooter({ text: `Você é o membro nº ${member.guild.memberCount}` });

    await canal.send({ content: `${member}`, embeds: [embed] }).catch((e) => console.error('Boas-vindas:', e.message));
  },
};
