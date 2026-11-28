const { Events, MessageFlags } = require('discord.js');
const { NOMES, nivelDe, nivelExigido } = require('../servicos/permissoes');

async function avisarErro(interaction, err) {
  console.error(`Erro no /${interaction.commandName}:`, err);
  const msg = { content: 'Deu erro ao executar isso 😢', flags: MessageFlags.Ephemeral };
  try {
    if (interaction.replied || interaction.deferred) await interaction.followUp(msg);
    else await interaction.reply(msg);
  } catch (e) {
    console.error('Falha ao avisar o erro:', e.message);
  }
}

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction) {
    const ehComando = interaction.isChatInputCommand();
    if (!ehComando && !interaction.isAutocomplete()) return;

    const cmd = interaction.client.commands.get(interaction.commandName);
    if (!cmd) return;

    if (interaction.isAutocomplete()) {
      return cmd.autocomplete?.(interaction).catch((e) => console.error(`Autocomplete /${cmd.data.name}:`, e.message));
    }

    const exigido = nivelExigido(cmd, interaction);
    if (nivelDe(interaction.member) < exigido) {
      return interaction.reply({
        content: `🔒 Esse comando é só para **${NOMES[exigido]}**.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    try {
      await cmd.execute(interaction);
    } catch (err) {
      await avisarErro(interaction, err);
    }
  },
};
