const {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ApplicationCommandOptionType: Tipo,
} = require('discord.js');
const CATEGORIAS = require('../../categorias');
const { NOMES, NIVEIS, nivelDe } = require('../../servicos/permissoes');
const { COR, e } = require('../../visual');

// Transforma um comando (e seus subcomandos) em linhas "/grupo sub — descrição"
function linhasDoComando(cmd, nivelMembro) {
  const json = cmd.data.toJSON();
  const nivelDo = (chave) => NIVEIS[cmd.subPermissoes?.[chave] ?? cmd.permissao ?? 'todos'];
  const linha = (nome, desc, nivel) =>
    nivel > nivelMembro ? null : `**\`/${nome}\`**\n-# ${desc}${nivel > 0 ? ` · só ${NOMES[nivel]}` : ''}`;

  const subs = (json.options ?? []).filter((o) => o.type === Tipo.Subcommand || o.type === Tipo.SubcommandGroup);
  if (!subs.length) return [linha(json.name, json.description, nivelDo(''))];

  return subs.flatMap((s) =>
    s.type === Tipo.SubcommandGroup
      ? (s.options ?? []).map((ss) => linha(`${json.name} ${s.name} ${ss.name}`, ss.description, nivelDo(`${s.name} ${ss.name}`)))
      : [linha(`${json.name} ${s.name}`, s.description, nivelDo(s.name))],
  );
}

function telaCategoria(client, categoriaId, nivelMembro) {
  const cat = CATEGORIAS.find((c) => c.id === categoriaId) ?? CATEGORIAS[0];
  const linhas = [...client.commands.values()]
    .filter((c) => c.categoria === cat.id)
    .flatMap((c) => linhasDoComando(c, nivelMembro))
    .filter(Boolean)
    .sort();

  const corpo = linhas.length ? linhas.join('\n') : `${e('sono')} *Nenhum comando aqui ainda (ou nenhum liberado para você).*`;
  return new EmbedBuilder()
    .setColor(COR)
    .setDescription(`### ${cat.emoji} ${cat.nome}\n-# ${cat.descricao}\n\n${corpo}`.slice(0, 4096))
    .setFooter({ text: `Seu nível: ${NOMES[nivelMembro]} · escolha outra categoria no menu` });
}

function menu(selecionada) {
  return new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('ajuda:categoria')
      .setPlaceholder('Escolha uma categoria')
      .addOptions(
        CATEGORIAS.map((c) => ({ label: c.nome, value: c.id, emoji: c.emoji, description: c.descricao.slice(0, 100), default: c.id === selecionada })),
      ),
  );
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ajuda')
    .setDescription('Lista os comandos com menu por categoria')
    .setContexts(0)
    .addStringOption((o) =>
      o
        .setName('categoria')
        .setDescription('Abrir direto numa categoria')
        .addChoices(...CATEGORIAS.map((c) => ({ name: c.nome, value: c.id }))),
    ),

  async execute(interaction) {
    const nivel = nivelDe(interaction.member);
    let atual = interaction.options.getString('categoria') ?? 'server';

    const resposta = await interaction.reply({
      embeds: [telaCategoria(interaction.client, atual, nivel)],
      components: [menu(atual)],
      flags: MessageFlags.Ephemeral,
      withResponse: true,
    });

    const coletor = resposta.resource.message.createMessageComponentCollector({
      filter: (i) => i.user.id === interaction.user.id && i.customId === 'ajuda:categoria',
      idle: 120_000,
    });
    coletor.on('collect', async (i) => {
      atual = i.values[0];
      await i.update({ embeds: [telaCategoria(interaction.client, atual, nivel)], components: [menu(atual)] }).catch(() => {});
    });
    coletor.on('end', () => interaction.editReply({ components: [] }).catch(() => {}));
  },
};
