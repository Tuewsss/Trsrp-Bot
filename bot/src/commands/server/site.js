const { SlashCommandBuilder, MessageFlags, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../../config');

module.exports = {
  data: new SlashCommandBuilder().setName('site').setDescription('Envia o link do site do TRANSEX RP').setContexts(0),

  async execute(interaction) {
    if (!config.siteUrl) {
      return interaction.reply({ content: 'O endereço do site ainda não foi configurado (SITE_URL no .env do bot).', flags: MessageFlags.Ephemeral });
    }
    const botao = new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(config.siteUrl).setLabel('Abrir o site').setEmoji('♥');
    await interaction.reply({
      content: `O site do **${interaction.guild.name}** ♥\n-# Para aparecer lá, use \`/perfil site aparecer:true\`.`,
      components: [new ActionRowBuilder().addComponents(botao)],
    });
  },
};
