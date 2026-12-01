// Botões fixos dos tickets: "ticket:abrir" (painel), "ticket:assunto" (formulário) e "ticket:fechar" (no canal do ticket)
const { MessageFlags, ModalBuilder, ActionRowBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const tickets = require('../servicos/tickets');
const { pode } = require('../servicos/permissoes');
const { confirmar } = require('../servicos/confirmar');

module.exports = {
  prefixo: 'ticket',
  async executar(interaction, [acao]) {
    if (acao === 'abrir' && interaction.isButton()) {
      const modal = new ModalBuilder()
        .setCustomId('ticket:assunto')
        .setTitle('Abrir ticket')
        .addComponents(
          new ActionRowBuilder().addComponents(
            new TextInputBuilder()
              .setCustomId('assunto')
              .setLabel('Sobre o que é? (opcional)')
              .setStyle(TextInputStyle.Short)
              .setMaxLength(200)
              .setRequired(false),
          ),
        );
      return interaction.showModal(modal);
    }

    if (acao === 'assunto' && interaction.isModalSubmit()) {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const r = await tickets.abrir(interaction.member, interaction.fields.getTextInputValue('assunto').trim() || null);
      return interaction.editReply(r.erro ?? `✅ Ticket aberto: ${r.canal}`);
    }

    if (acao === 'fechar' && interaction.isButton()) {
      if (!pode(interaction.member, 'staff')) {
        return interaction.reply({ content: '🔒 Só a Staff pode fechar o ticket.', flags: MessageFlags.Ephemeral });
      }
      if (!(await confirmar(interaction, 'Fechar este ticket? O canal será apagado (a conversa fica salva no log).', { rotulo: 'Fechar' }))) return;
      const r = await tickets.fechar(interaction.channel, interaction.user, null);
      return interaction.editReply(r.erro ?? '✅ Ticket fechado.').catch(() => {});
    }
  },
};
