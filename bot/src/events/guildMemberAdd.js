const { Events, EmbedBuilder, time } = require('discord.js');
const config = require('../config');
const cfg = require('../servicos/configuracoes');
const logs = require('../servicos/logs');
const { COR, e } = require('../visual');
const { atualizarContador } = require('../servicos/contador');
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
    atualizarContador(member.guild);

    const diasConta = Math.floor((Date.now() - member.user.createdTimestamp) / 86_400_000);
    logs.registrar(member.guild, 'membros', {
      titulo: '📥 Entrou no servidor',
      autor: member.user,
      alvo: member.user,
      descricao: `${member} · membro nº ${member.guild.memberCount}`,
      campos: [{ name: 'Conta criada', value: `${time(member.user.createdAt, 'D')}${diasConta < 7 ? ` ⚠️ conta nova (${diasConta} dia(s))` : ''}` }],
    });

    const autorole = cfg.get(cfg.CHAVES.autorole);
    if (autorole && !member.user.bot) {
      await member.roles.add(autorole, 'Autorole').catch((e) => console.error('Autorole:', e.message));
    }

    const bv = cfg.get(cfg.CHAVES.boasVindas, {});
    const idCanal = bv.canal ?? config.canalBoasVindas;
    const canal = idCanal ? member.guild.channels.cache.get(idCanal) : member.guild.systemChannel;
    if (!canal) return;

    const embed = new EmbedBuilder()
      .setColor(COR)
      .setAuthor({ name: 'ADMITS ONE ♥' })
      .setDescription(
        `### ${e('abraco')} Bem-vindo(a), ${member.displayName}!\n${preencher(bv.mensagem || PADRAO, member)}`.slice(0, 4096),
      )
      .setThumbnail(member.displayAvatarURL({ size: 256 }))
      .setFooter({ text: `Você é o membro nº ${member.guild.memberCount}` });

    await canal.send({ content: `${member}`, embeds: [embed] }).catch((e) => console.error('Boas-vindas:', e.message));
  },
};
