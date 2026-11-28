const { SlashCommandBuilder, EmbedBuilder, time } = require('discord.js');
const db = require('../../db');

module.exports = {
  data: new SlashCommandBuilder().setName('servidor').setDescription('Informações do servidor').setContexts(0),
  async execute(interaction) {
    const g = interaction.guild;
    const { publicos } = db
      .prepare('SELECT COUNT(*) AS publicos FROM membros WHERE publico = 1 AND no_servidor = 1')
      .get();

    const embed = new EmbedBuilder()
      .setColor(0x1a1a1a)
      .setTitle(g.name)
      .setThumbnail(g.iconURL({ size: 256 }))
      .setDescription(g.description || '♥')
      .addFields(
        { name: 'Membros', value: String(g.memberCount), inline: true },
        { name: 'Perfis no site', value: String(publicos), inline: true },
        { name: 'Criado em', value: time(g.createdAt, 'D'), inline: true },
      );
    await interaction.reply({ embeds: [embed] });
  },
};
