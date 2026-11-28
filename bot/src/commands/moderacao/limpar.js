const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('limpar')
    .setDescription('Apaga mensagens do canal')
    .addIntegerOption((o) =>
      o.setName('quantidade').setDescription('1 a 100').setMinValue(1).setMaxValue(100).setRequired(true),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setContexts(0),
  async execute(interaction) {
    const qtd = interaction.options.getInteger('quantidade');
    const apagadas = await interaction.channel.bulkDelete(qtd, true);
    await interaction.reply({ content: `🧹 ${apagadas.size} mensagens apagadas.`, flags: MessageFlags.Ephemeral });
  },
};
