const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const cfg = require('../../servicos/configuracoes');
const { COR, e } = require('../../visual');

module.exports = {
  data: new SlashCommandBuilder().setName('regras').setDescription('Mostra as regras do servidor').setContexts(0),

  async execute(interaction) {
    const texto = cfg.get(cfg.CHAVES.regras);
    const canal = interaction.guild.rulesChannel;

    if (!texto) {
      return interaction.reply({
        content: canal ? `As regras estão em ${canal}.` : 'As regras ainda não foram escritas. A Adm pode usar `/config regras`.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const embed = new EmbedBuilder()
      .setColor(COR)
      .setDescription(`### ${e('regras')} Regras do ${interaction.guild.name}\n\n${texto}`.slice(0, 4096))
      .setThumbnail(interaction.guild.iconURL({ size: 128 }));
    if (canal) embed.setFooter({ text: `Mais detalhes em #${canal.name}` });
    await interaction.reply({ embeds: [embed] });
  },
};
