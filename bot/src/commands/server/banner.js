const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { COR, e } = require('../../visual');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('banner')
    .setDescription('Mostra o banner do perfil')
    .setContexts(0)
    .addUserOption((o) => o.setName('membro').setDescription('De quem? (padrão: você)')),

  async execute(interaction) {
    // O banner só vem buscando o usuário direto na API
    const user = await (interaction.options.getUser('membro') ?? interaction.user).fetch(true);
    const url = user.bannerURL({ size: 1024 });

    if (!url) {
      const cor = user.hexAccentColor ? ` A cor do perfil é **${user.hexAccentColor}**.` : '';
      return interaction.reply({ content: `${e('tchau')} ${user.displayName} não tem banner.${cor}`, flags: MessageFlags.Ephemeral });
    }

    const embed = new EmbedBuilder()
      .setColor(user.accentColor ?? COR)
      .setImage(url)
      .setDescription(`### ${e('imagem')} Banner de ${user.displayName}\n-# @${user.username} · [Abrir original](${url})`);
    await interaction.reply({ embeds: [embed] });
  },
};
