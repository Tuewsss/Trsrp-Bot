const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const logs = require('../../servicos/logs');

module.exports = {
  permissao: 'staff',
  data: new SlashCommandBuilder()
    .setName('limpar')
    .setDescription('Apaga mensagens do canal')
    .addIntegerOption((o) =>
      o.setName('quantidade').setDescription('1 a 100').setMinValue(1).setMaxValue(100).setRequired(true),
    )
    .setContexts(0),
  async execute(interaction) {
    const qtd = interaction.options.getInteger('quantidade');
    const apagadas = await interaction.channel.bulkDelete(qtd, true);
    await interaction.reply({ content: `🧹 ${apagadas.size} mensagens apagadas.`, flags: MessageFlags.Ephemeral });
    await logs.acao(interaction, 'moderacao', {
      titulo: 'Mensagens apagadas',
      descricao: `${apagadas.size} mensagens em ${interaction.channel}`,
    });
  },
};
