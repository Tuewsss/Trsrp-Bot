const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder().setName('ajuda').setDescription('Lista os comandos do bot'),
  async execute(interaction) {
    const linhas = interaction.client.commands
      .map((c) => `\`/${c.data.name}\` — ${c.data.description}`)
      .sort()
      .join('\n');
    const embed = new EmbedBuilder().setColor(0x1a1a1a).setTitle('Comandos ♥').setDescription(linhas);
    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};
