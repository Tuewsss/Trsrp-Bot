const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const db = require('../../db');
const { salvarMembro } = require('../../servicos/membros');
const { posicao } = require('../../servicos/xp');
const { calcularNivel } = require('../../../../shared/niveis');

const buscar = (id) => db.prepare('SELECT * FROM membros WHERE user_id = ?').get(id);

function barra(atual, total, tamanho = 12) {
  const cheio = Math.round((atual / total) * tamanho);
  return '▰'.repeat(cheio) + '▱'.repeat(tamanho - cheio);
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('perfil')
    .setDescription('Seu perfil no servidor e no site')
    .setContexts(0)
    .addSubcommand((s) =>
      s
        .setName('ver')
        .setDescription('Mostra um perfil')
        .addUserOption((o) => o.setName('membro').setDescription('De quem? (padrão: você)')),
    )
    .addSubcommand((s) =>
      s
        .setName('editar')
        .setDescription('Muda sua bio e seus pronomes')
        .addStringOption((o) => o.setName('bio').setDescription('Fale um pouco de você').setMaxLength(280))
        .addStringOption((o) => o.setName('pronomes').setDescription('Ex.: ela/dela, ele/dele, elu/delu').setMaxLength(30)),
    )
    .addSubcommand((s) =>
      s
        .setName('site')
        .setDescription('Escolhe se seu perfil aparece no site do servidor')
        .addBooleanOption((o) => o.setName('aparecer').setDescription('Aparecer no site?').setRequired(true)),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    salvarMembro(interaction.member); // garante que a pessoa está no banco

    if (sub === 'editar') {
      const bio = interaction.options.getString('bio');
      const pronomes = interaction.options.getString('pronomes');
      if (bio === null && pronomes === null) {
        return interaction.reply({ content: 'Mande pelo menos a `bio` ou os `pronomes` 🙂', flags: MessageFlags.Ephemeral });
      }
      if (bio !== null) db.prepare('UPDATE membros SET bio = ? WHERE user_id = ?').run(bio, interaction.user.id);
      if (pronomes !== null) db.prepare('UPDATE membros SET pronomes = ? WHERE user_id = ?').run(pronomes, interaction.user.id);
      return interaction.reply({ content: 'Perfil atualizado ♥', flags: MessageFlags.Ephemeral });
    }

    if (sub === 'site') {
      const aparecer = interaction.options.getBoolean('aparecer');
      db.prepare('UPDATE membros SET publico = ? WHERE user_id = ?').run(aparecer ? 1 : 0, interaction.user.id);
      return interaction.reply({
        content: aparecer
          ? 'Pronto! Seu perfil (nome, avatar, bio, pronomes e nível) agora aparece no site ♥'
          : 'Ok, seu perfil saiu do site.',
        flags: MessageFlags.Ephemeral,
      });
    }

    // ver
    const alvo = interaction.options.getMember('membro') ?? interaction.member;
    if (alvo.id !== interaction.user.id) salvarMembro(alvo);
    const m = buscar(alvo.id);
    const n = calcularNivel(m.xp);

    const embed = new EmbedBuilder()
      .setColor(m.cor ? parseInt(m.cor.slice(1), 16) : 0x1a1a1a)
      .setAuthor({ name: m.pronomes ? `${m.nome} · ${m.pronomes}` : m.nome })
      .setThumbnail(alvo.displayAvatarURL({ size: 256 }))
      .setDescription(m.bio || '*Sem bio ainda. Use `/perfil editar`.*')
      .addFields(
        { name: 'Nível', value: `**${n.nivel}** · #${posicao(alvo.id)}`, inline: true },
        { name: 'Mensagens', value: String(m.mensagens), inline: true },
        { name: 'No site', value: m.publico ? 'Sim' : 'Não', inline: true },
        { name: `XP ${n.xpNoNivel}/${n.xpProximo}`, value: barra(n.xpNoNivel, n.xpProximo) },
      );
    await interaction.reply({ embeds: [embed] });
  },
};
