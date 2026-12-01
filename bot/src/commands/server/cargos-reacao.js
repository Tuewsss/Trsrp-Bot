const {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  RoleSelectMenuBuilder,
} = require('discord.js');
const logs = require('../../servicos/logs');
const { cargoPerigoso } = require('../../componentes/cargo');
const { COR, e } = require('../../visual');

// Cargo que o bot pode dar e que não dá poder de moderação
function problema(cargo) {
  if (cargo.id === cargo.guild.id) return 'é o @everyone';
  if (cargo.managed) return 'é de uma integração';
  if (cargoPerigoso(cargo)) return 'tem permissões de moderação/administração';
  if (cargo.comparePositionTo(cargo.guild.members.me.roles.highest) >= 0) return 'está acima do cargo do bot';
  return null;
}

module.exports = {
  permissao: 'adm',
  data: new SlashCommandBuilder()
    .setName('cargos-reacao')
    .setDescription('Cria um painel de botões para os membros pegarem cargos')
    .setContexts(0)
    .addChannelOption((o) =>
      o.setName('canal').setDescription('Onde colocar o painel').addChannelTypes(ChannelType.GuildText).setRequired(true),
    )
    .addStringOption((o) => o.setName('titulo').setDescription('Ex.: Pronomes, Notificações, Cores').setMaxLength(100))
    .addStringOption((o) => o.setName('descricao').setDescription('Texto em cima dos botões').setMaxLength(1000)),

  async execute(interaction) {
    const canal = interaction.options.getChannel('canal');
    const titulo = interaction.options.getString('titulo') ?? 'Escolha seus cargos';
    const descricao = interaction.options.getString('descricao') ?? 'Clique para pegar um cargo. Clique de novo para tirar.';

    const menu = new RoleSelectMenuBuilder().setCustomId('cargosreacao:escolher').setPlaceholder('Escolha até 25 cargos').setMinValues(1).setMaxValues(25);
    const resp = await interaction.reply({
      content: `Quais cargos vão no painel **${titulo}**?`,
      components: [new ActionRowBuilder().addComponents(menu)],
      flags: MessageFlags.Ephemeral,
      withResponse: true,
    });

    const escolha = await resp.resource.message
      .awaitMessageComponent({ filter: (i) => i.user.id === interaction.user.id, time: 120_000 })
      .catch(() => null);
    if (!escolha) return interaction.editReply({ content: 'Tempo esgotado.', components: [] });

    const cargos = [...escolha.roles.values()].sort((a, b) => b.position - a.position);
    const ruins = cargos.map((c) => [c, problema(c)]).filter(([, p]) => p);
    if (ruins.length) {
      return escolha.update({
        content: `Não posso usar estes cargos:\n${ruins.map(([c, p]) => `• ${c}: ${p}`).join('\n')}`,
        components: [],
      });
    }

    const linhas = [];
    for (let i = 0; i < cargos.length; i += 5) {
      linhas.push(
        new ActionRowBuilder().addComponents(
          cargos.slice(i, i + 5).map((c) => new ButtonBuilder().setCustomId(`cargo:${c.id}`).setLabel(c.name.slice(0, 80)).setStyle(ButtonStyle.Secondary)),
        ),
      );
    }
    const embed = new EmbedBuilder()
      .setColor(COR)
      .setDescription(`### ${e('cargos')} ${titulo}\n${descricao}\n\n-# Clique de novo no mesmo botão para tirar o cargo.`);

    try {
      await canal.send({ embeds: [embed], components: linhas });
    } catch {
      return escolha.update({ content: `Não consegui enviar em ${canal}. Confira as permissões do bot lá.`, components: [] });
    }
    await escolha.update({ content: `✅ Painel enviado em ${canal}.`, components: [] });
    await logs.acao(interaction, 'servidor', {
      titulo: 'Painel de cargos enviado',
      descricao: `${canal} · **${titulo}**\n${cargos.map((c) => `${c}`).join(' ')}`,
    });
  },
};
