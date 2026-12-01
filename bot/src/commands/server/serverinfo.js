const { SlashCommandBuilder, EmbedBuilder, ChannelType } = require('discord.js');
const db = require('../../db');
const { COR, e, numero, plural, data, linha } = require('../../visual');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Dono, data de criação, membros, canais, cargos e boosts')
    .setContexts(0),

  async execute(interaction) {
    const g = interaction.guild;
    const dono = await g.fetchOwner().catch(() => null);
    const canais = g.channels.cache;
    const conta = (...tipos) => canais.filter((c) => tipos.includes(c.type)).size;
    const { publicos } = db
      .prepare('SELECT COUNT(*) AS publicos FROM membros WHERE publico = 1 AND no_servidor = 1')
      .get();
    const { bots } = db.prepare('SELECT COUNT(*) AS bots FROM membros WHERE bot = 1 AND no_servidor = 1').get();

    const texto = conta(ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildForum);
    const voz = conta(ChannelType.GuildVoice, ChannelType.GuildStageVoice);
    const categorias = conta(ChannelType.GuildCategory);

    const descricao = [
      `### ${e('brilho')} ${g.name}`,
      g.description ? `-# ${g.description}` : null,
      '',
      linha('dono', 'Dono(a)', dono ? `${dono}` : '—'),
      linha('calendario', 'Criado em', data(g.createdAt)),
      '',
      `**${e('coracao')} Membros**`,
      `${e('membros')} ${plural(g.memberCount - bots, 'pessoa', 'pessoas')} · ${e('bot')} ${plural(bots, 'bot', 'bots')}`,
      `${e('site')} ${plural(publicos, 'perfil', 'perfis')} no site`,
      '',
      `**${e('coracao')} Servidor**`,
      `${e('canais')} ${numero(texto)} de texto · ${numero(voz)} de voz · ${plural(categorias, 'categoria', 'categorias')}`,
      `${e('cargos')} ${plural(g.roles.cache.size - 1, 'cargo', 'cargos')} · ${e('emojis')} ${plural(g.emojis.cache.size, 'emoji', 'emojis')}`,
      `${e('boost')} ${plural(g.premiumSubscriptionCount ?? 0, 'boost', 'boosts')} · nível ${g.premiumTier}`,
    ].filter((l) => l !== null);

    const embed = new EmbedBuilder()
      .setColor(COR)
      .setThumbnail(g.iconURL({ size: 256 }))
      .setDescription(descricao.join('\n'))
      .setFooter({ text: `ID ${g.id}` });
    if (g.bannerURL()) embed.setImage(g.bannerURL({ size: 1024 }));
    await interaction.reply({ embeds: [embed], allowedMentions: { parse: [] } });
  },
};
