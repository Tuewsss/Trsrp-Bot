const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { COR, e } = require('../../visual');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('avatar')
    .setDescription('Mostra o avatar em tamanho grande')
    .setContexts(0)
    .addUserOption((o) => o.setName('membro').setDescription('De quem? (padrão: você)')),

  async execute(interaction) {
    const user = interaction.options.getUser('membro') ?? interaction.user;
    const membro = interaction.options.getMember('membro') ?? (user.id === interaction.user.id ? interaction.member : null);

    const global = user.displayAvatarURL({ size: 1024 });
    const doServidor = membro?.avatar ? membro.displayAvatarURL({ size: 1024 }) : null;

    const links = [`[Abrir original](${doServidor ?? global})`, doServidor && `[Avatar da conta](${global})`].filter(Boolean);
    const embed = new EmbedBuilder()
      .setColor(membro?.displayColor || COR)
      .setImage(doServidor ?? global)
      .setDescription(
        [
          `### ${e('imagem')} Avatar de ${membro?.displayName ?? user.displayName}`,
          `-# ${doServidor ? 'Avatar deste servidor' : `@${user.username}`} · ${links.join(' · ')}`,
        ].join('\n'),
      );
    await interaction.reply({ embeds: [embed] });
  },
};
