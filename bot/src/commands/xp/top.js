const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { top } = require('../../servicos/xp');

const medalhas = ['🥇', '🥈', '🥉'];

module.exports = {
  data: new SlashCommandBuilder().setName('top').setDescription('Ranking de quem mais conversa no servidor').setContexts(0),
  async execute(interaction) {
    const lista = top(10);
    const texto = lista.length
      ? lista.map((m, i) => `${medalhas[i] ?? `**${i + 1}.**`} ${m.nome} — nível ${m.nivel} (${m.xp} XP)`).join('\n')
      : 'Ninguém tem XP ainda. Bora conversar!';
    const embed = new EmbedBuilder().setColor(0x1a1a1a).setTitle('Mais ativos ♥').setDescription(texto);
    await interaction.reply({ embeds: [embed] });
  },
};
