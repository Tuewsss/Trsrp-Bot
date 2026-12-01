const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const afk = require('../../servicos/afk');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('afk')
    .setDescription('Marca você como ausente e avisa quem te mencionar')
    .setContexts(0)
    .addStringOption((o) => o.setName('motivo').setDescription('Ex.: dormindo, trabalhando').setMaxLength(200)),

  async execute(interaction) {
    const motivo = interaction.options.getString('motivo');
    afk.marcar(interaction.user.id, motivo);
    await interaction.reply({
      content: `💤 Você está ausente${motivo ? `: ${motivo}` : ''}. Quando mandar uma mensagem, eu tiro o AFK.`,
      flags: MessageFlags.Ephemeral,
    });
  },
};
