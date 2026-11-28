const { Events, EmbedBuilder } = require('discord.js');
const config = require('../config');
const cfg = require('../servicos/configuracoes');
const { salvarMembro, sincronizarServidor } = require('../servicos/membros');

const PADRAO =
  'Que bom ter você no **{servidor}**, {membro}.\n' + 'Dá uma olhada nas regras e, se quiser aparecer no site, use `/perfil site`.';

const preencher = (texto, member) =>
  texto
    .replaceAll('{membro}', `${member}`)
    .replaceAll('{nome}', member.displayName)
    .replaceAll('{servidor}', member.guild.name)
    .replaceAll('{numero}', String(member.guild.memberCount));

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member) {
    salvarMembro(member);
    sincronizarServidor(member.guild).catch(() => {});

    const autorole = cfg.get(cfg.CHAVES.autorole);
    if (autorole && !member.user.bot) {
      await member.roles.add(autorole, 'Autorole').catch((e) => console.error('Autorole:', e.message));
    }

    const bv = cfg.get(cfg.CHAVES.boasVindas, {});
    const idCanal = bv.canal ?? config.canalBoasVindas;
    const canal = idCanal ? member.guild.channels.cache.get(idCanal) : member.guild.systemChannel;
    if (!canal) return;

    const embed = new EmbedBuilder()
      .setColor(0x1a1a1a)
      .setAuthor({ name: 'ADMITS ONE ♥' })
      .setTitle(`Bem-vindo(a), ${member.displayName}!`)
      .setDescription(preencher(bv.mensagem || PADRAO, member))
      .setThumbnail(member.displayAvatarURL({ size: 256 }))
      .setFooter({ text: `Você é o membro nº ${member.guild.memberCount}` });

    await canal.send({ content: `${member}`, embeds: [embed] }).catch((e) => console.error('Boas-vindas:', e.message));
  },
};
