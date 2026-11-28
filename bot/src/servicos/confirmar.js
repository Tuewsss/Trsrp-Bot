// Pergunta "tem certeza?" com botões antes de ações destrutivas.
// Uso: if (!(await confirmar(interaction, 'Apagar tudo?'))) return;
// Depois de confirmar, responda com interaction.editReply(...).
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js');

async function confirmar(interaction, texto, { rotulo = 'Confirmar', tempoMs = 30_000 } = {}) {
  const linha = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('confirmar:sim').setLabel(rotulo).setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId('confirmar:nao').setLabel('Cancelar').setStyle(ButtonStyle.Secondary),
  );

  const enviar = { content: texto, components: [linha], flags: MessageFlags.Ephemeral, withResponse: true };
  const resposta =
    interaction.deferred || interaction.replied
      ? { resource: { message: await interaction.editReply({ content: texto, components: [linha] }) } }
      : await interaction.reply(enviar);

  try {
    const clique = await resposta.resource.message.awaitMessageComponent({
      filter: (i) => i.user.id === interaction.user.id && i.customId.startsWith('confirmar:'),
      time: tempoMs,
    });
    const ok = clique.customId === 'confirmar:sim';
    await clique.update({ content: ok ? '⏳ Fazendo...' : 'Cancelado. Nada foi feito.', components: [] });
    return ok;
  } catch {
    await interaction.editReply({ content: 'Tempo esgotado. Nada foi feito.', components: [] }).catch(() => {});
    return false;
  }
}

module.exports = { confirmar };
