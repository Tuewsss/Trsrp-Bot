const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { top, posicao } = require('../../servicos/xp');
const { COR, e, numero } = require('../../visual');

const medalhas = ['🥇', '🥈', '🥉'];

module.exports = {
  data: new SlashCommandBuilder().setName('top').setDescription('Ranking de quem mais conversa no servidor').setContexts(0),
  async execute(interaction) {
    const lista = top(10);
    const linhas = lista.map(
      (m, i) => `${medalhas[i] ?? `\`#${i + 1}\``} <@${m.user_id}>\n-# Nível ${m.nivel} · ${numero(m.xp)} XP`,
    );

    const estaNoTop = lista.some((m) => m.user_id === interaction.user.id);
    const descricao = [
      `### ${e('ranking')} Mais ativos do servidor`,
      '',
      linhas.length ? linhas.join('\n') : `${e('sono')} Ninguém tem XP ainda. Bora conversar!`,
    ];
    if (linhas.length && !estaNoTop) descricao.push('', `-# Você está em #${posicao(interaction.user.id)} no ranking`);

    const embed = new EmbedBuilder()
      .setColor(COR)
      .setThumbnail(interaction.guild.iconURL({ size: 256 }))
      .setDescription(descricao.join('\n'));
    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
