const { SlashCommandBuilder, EmbedBuilder, MessageFlags, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const logs = require('../../servicos/logs');
const { COR, e, emojiBotao } = require('../../visual');

module.exports = {
  permissao: 'adm',
  data: new SlashCommandBuilder()
    .setName('painel-tickets')
    .setDescription('Envia a mensagem fixa com botão de abrir ticket')
    .setContexts(0)
    .addChannelOption((o) =>
      o.setName('canal').setDescription('Onde colocar o painel').addChannelTypes(ChannelType.GuildText).setRequired(true),
    ),

  async execute(interaction) {
    const canal = interaction.options.getChannel('canal');
    const embed = new EmbedBuilder()
      .setColor(COR)
      .setThumbnail(interaction.guild.iconURL({ size: 256 }))
      .setDescription(
        [
          `### ${e('ticket')} Precisa falar com a Staff?`,
          'Clique no botão abaixo para abrir um **ticket**: um canal privado só entre você e a Staff.',
          '',
          `${e('ajuda')} Dúvidas`,
          `${e('ideia')} Problemas e pedidos`,
          `${e('dono')} Denúncias *(ficam em sigilo)*`,
          '',
          '-# Só um ticket aberto por pessoa.',
        ].join('\n'),
      );
    const botao = new ButtonBuilder()
      .setCustomId('ticket:abrir')
      .setLabel('Abrir ticket')
      .setEmoji(emojiBotao('ticket'))
      .setStyle(ButtonStyle.Secondary);

    try {
      await canal.send({ embeds: [embed], components: [new ActionRowBuilder().addComponents(botao)] });
    } catch {
      return interaction.reply({ content: `Não consegui enviar em ${canal}. Confira as permissões do bot lá.`, flags: MessageFlags.Ephemeral });
    }
    await interaction.reply({ content: `✅ Painel enviado em ${canal}.`, flags: MessageFlags.Ephemeral });
    await logs.acao(interaction, 'servidor', { titulo: 'Painel de tickets enviado', descricao: `${canal}` });
  },
};
