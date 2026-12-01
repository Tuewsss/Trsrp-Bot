const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const tickets = require('../../servicos/tickets');
const { confirmar } = require('../../servicos/confirmar');

module.exports = {
  subPermissoes: { fechar: 'staff' },
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Suporte e denúncias com a Staff')
    .setContexts(0)
    .addSubcommand((s) =>
      s
        .setName('abrir')
        .setDescription('Abre um canal privado com a Staff para suporte ou denúncia')
        .addStringOption((o) => o.setName('assunto').setDescription('Sobre o que é?').setMaxLength(200)),
    )
    .addSubcommand((s) =>
      s
        .setName('fechar')
        .setDescription('Fecha o ticket e salva a conversa em arquivo')
        .addStringOption((o) => o.setName('motivo').setDescription('Por que está fechando').setMaxLength(300)),
    ),

  async execute(interaction) {
    if (interaction.options.getSubcommand() === 'abrir') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const r = await tickets.abrir(interaction.member, interaction.options.getString('assunto'));
      return interaction.editReply(r.erro ?? `✅ Ticket aberto: ${r.canal}`);
    }

    // fechar
    if (!tickets.doCanalAberto(interaction.channelId)) {
      return interaction.reply({ content: 'Use isso dentro do canal do ticket.', flags: MessageFlags.Ephemeral });
    }
    if (!(await confirmar(interaction, 'Fechar este ticket? O canal será apagado (a conversa fica salva no log).', { rotulo: 'Fechar' }))) return;
    const r = await tickets.fechar(interaction.channel, interaction.user, interaction.options.getString('motivo'));
    await interaction.editReply(r.erro ?? '✅ Ticket fechado.').catch(() => {});
  },
};
