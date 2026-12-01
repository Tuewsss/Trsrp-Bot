const { SlashCommandBuilder, EmbedBuilder, time } = require('discord.js');
const db = require('../../db');
const { salvarMembro } = require('../../servicos/membros');
const { posicao } = require('../../servicos/xp');
const { calcularNivel } = require('../../../../shared/niveis');
const { COR, e, numero, data, barra, linha } = require('../../visual');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Conta, data de entrada, cargos, nível e saldo do membro')
    .setContexts(0)
    .addUserOption((o) => o.setName('membro').setDescription('De quem? (padrão: você)')),

  async execute(interaction) {
    const user = interaction.options.getUser('membro') ?? interaction.user;
    const membro = interaction.options.getMember('membro') ?? (user.id === interaction.user.id ? interaction.member : null);

    const embed = new EmbedBuilder()
      .setColor(membro?.displayColor || COR)
      .setThumbnail((membro ?? user).displayAvatarURL({ size: 256 }))
      .setFooter({ text: `ID ${user.id}` });

    if (!membro) {
      embed.setDescription(
        [
          `### ${e('coracao')} ${user.displayName}`,
          `-# @${user.username} · não está no servidor`,
          '',
          linha('conta', 'Conta criada', data(user.createdAt)),
        ].join('\n'),
      );
      return interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
    }

    salvarMembro(membro);
    const m = db.prepare('SELECT xp, mensagens, pronomes FROM membros WHERE user_id = ?').get(user.id);
    const n = calcularNivel(m?.xp ?? 0);
    const cargos = membro.roles.cache
      .filter((r) => r.id !== interaction.guild.id)
      .sort((a, b) => b.position - a.position)
      .map((r) => `${r}`);
    const listaCargos = cargos.slice(0, 20).join(' ') + (cargos.length > 20 ? ` +${cargos.length - 20}` : '');

    const descricao = [
      `### ${e('coracao')} ${membro.displayName}`,
      `-# @${user.username}${m?.pronomes ? ` · ${m.pronomes}` : ''}${user.bot ? ' · bot' : ''}`,
      '',
      `**${e('brilho')} Conta**`,
      linha('conta', 'Criada em', data(user.createdAt)),
      membro.joinedAt ? linha('entrada', 'Entrou em', data(membro.joinedAt)) : null,
      membro.premiumSince ? linha('boost', 'Booster desde', time(membro.premiumSince, 'D')) : null,
      '',
      `**${e('brilho')} Atividade**`,
      `${e('nivel')} **Nível ${n.nivel}** · #${posicao(user.id)} no ranking`,
      `${e('mensagens')} **${numero(m?.mensagens)}** mensagens`,
      `${e('xp')} \`${barra(n.xpNoNivel, n.xpProximo, 10)}\` ${numero(n.xpNoNivel)}/${numero(n.xpProximo)} XP`,
      // O saldo entra aqui quando o Money existir
      '',
      `**${e('cargos')} Cargos · ${cargos.length}**`,
      listaCargos || '-# Nenhum cargo',
    ].filter((l) => l !== null);

    embed.setDescription(descricao.join('\n').slice(0, 4096));
    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
