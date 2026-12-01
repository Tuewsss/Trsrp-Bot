const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const db = require('../../db');
const { salvarMembro } = require('../../servicos/membros');
const { posicao } = require('../../servicos/xp');
const { calcularNivel } = require('../../../../shared/niveis');

const { COR, e, numero, barra } = require('../../visual');

const buscar = (id) => db.prepare('SELECT * FROM membros WHERE user_id = ?').get(id);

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
      return interaction.reply({ content: `${e('coracao')} Perfil atualizado!`, flags: MessageFlags.Ephemeral });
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

    const pct = Math.floor((n.xpNoNivel / n.xpProximo) * 100);
    const bio = m.bio
      ? m.bio
          .split('\n')
          .map((l) => `> ${l}`)
          .join('\n')
      : '> *Sem bio ainda. Use `/perfil editar`.*';

    const descricao = [
      `### ${e('coracao')} ${m.nome}`,
      `-# ${[m.pronomes, `@${alvo.user.username}`].filter(Boolean).join(' · ')}`,
      '',
      `${e('bio')} **Bio**`,
      bio,
      '',
      `${e('nivel')} **Nível ${n.nivel}** · #${posicao(alvo.id)} no ranking`,
      `${e('mensagens')} **${numero(m.mensagens)}** mensagens`,
      `${e('site')} ${m.publico ? 'Aparece no site' : 'Não aparece no site'}`,
      '',
      `${e('xp')} **XP** ${numero(n.xpNoNivel)}/${numero(n.xpProximo)} · ${pct}%`,
      `\`${barra(n.xpNoNivel, n.xpProximo, 16)}\``,
      `-# Faltam ${numero(n.xpProximo - n.xpNoNivel)} XP para o nível ${n.nivel + 1}`,
    ];

    const embed = new EmbedBuilder()
      .setColor(m.cor ? parseInt(m.cor.slice(1), 16) : COR)
      .setThumbnail(alvo.displayAvatarURL({ size: 256 }))
      .setDescription(descricao.join('\n').slice(0, 4096));
    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
