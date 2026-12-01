const { Events, MessageFlags } = require('discord.js');
const { NOMES, nivelDe, nivelExigido } = require('../servicos/permissoes');

async function avisarErro(interaction, onde, err) {
  console.error(`Erro em ${onde}:`, err);
  const msg = { content: 'Deu erro ao executar isso 😢', flags: MessageFlags.Ephemeral };
  try {
    if (interaction.replied || interaction.deferred) await interaction.followUp(msg);
    else await interaction.reply(msg);
  } catch (e) {
    console.error('Falha ao avisar o erro:', e.message);
  }
}

// Botões, menus e formulários com customId "prefixo:acao:..."
async function componente(interaction) {
  const [prefixo, ...args] = interaction.customId.split(':');
  const comp = interaction.client.componentes.get(prefixo);
  if (!comp) return; // sem dono fixo: é de um coletor temporário (ex.: confirmar, ajuda)
  try {
    await comp.executar(interaction, args);
  } catch (err) {
    await avisarErro(interaction, `componente ${interaction.customId}`, err);
  }
}

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction) {
    if (interaction.isButton() || interaction.isAnySelectMenu() || interaction.isModalSubmit()) {
      return componente(interaction);
    }
    if (!interaction.isChatInputCommand() && !interaction.isAutocomplete()) return;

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
      await avisarErro(interaction, `/${interaction.commandName}`, err);
    }
  },
};
