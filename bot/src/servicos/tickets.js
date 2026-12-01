// Tickets: canal privado entre o membro e a Staff
const {
  ChannelType,
  PermissionFlagsBits: P,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder,
} = require('discord.js');
const db = require('../db');
const config = require('../config');
const cfg = require('./configuracoes');
const logs = require('./logs');
const { COR, e } = require('../visual');

const abertoDe = db.prepare('SELECT * FROM tickets WHERE user_id = ? AND fechado_em IS NULL');
const doCanal = db.prepare('SELECT * FROM tickets WHERE canal_id = ? AND fechado_em IS NULL');

// IDs de cargo que enxergam os tickets
function cargosDaStaff(guild) {
  const ids = [cfg.get(cfg.CHAVES.cargoStaff), cfg.get(cfg.CHAVES.cargoAdm), ...config.cargosStaff];
  return [...new Set(ids.filter((id) => id && guild.roles.cache.has(id)))];
}

async function categoria(guild) {
  const atual = guild.channels.cache.get(cfg.get(cfg.CHAVES.categoriaTickets));
  if (atual?.type === ChannelType.GuildCategory) return atual;
  const nova = await guild.channels.create({
    name: '🎫 Tickets',
    type: ChannelType.GuildCategory,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [P.ViewChannel] },
      { id: guild.members.me.id, allow: [P.ViewChannel, P.ManageChannels] },
    ],
  });
  cfg.set(cfg.CHAVES.categoriaTickets, nova.id);
  return nova;
}

const nomeCanal = (member, id) =>
  `ticket-${id}-${member.user.username}`
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '')
    .slice(0, 90);

const botaoFechar = () =>
  new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('ticket:fechar').setLabel('Fechar ticket').setEmoji('🔒').setStyle(ButtonStyle.Secondary),
  );

/** Devolve { canal } ou { erro } */
async function abrir(member, assunto) {
  const ja = abertoDe.get(member.id);
  if (ja && member.guild.channels.cache.has(ja.canal_id)) return { erro: `Você já tem um ticket aberto: <#${ja.canal_id}>` };
  if (ja) db.prepare("UPDATE tickets SET fechado_em = datetime('now'), motivo = 'Canal apagado' WHERE id = ?").run(ja.id);

  const guild = member.guild;
  const id = Number(db.prepare('INSERT INTO tickets (user_id, assunto) VALUES (?, ?)').run(member.id, assunto).lastInsertRowid);
  const pode = [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles, P.EmbedLinks];

  let canal;
  try {
    canal = await guild.channels.create({
      name: nomeCanal(member, id),
      type: ChannelType.GuildText,
      parent: await categoria(guild),
      topic: `Ticket #${id} de ${member.user.username}${assunto ? ` · ${assunto}` : ''}`.slice(0, 1024),
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: [P.ViewChannel] },
        { id: guild.members.me.id, allow: [...pode, P.ManageChannels] },
        { id: member.id, allow: pode },
        ...cargosDaStaff(guild).map((r) => ({ id: r, allow: pode })),
      ],
    });
  } catch (err) {
    db.prepare('DELETE FROM tickets WHERE id = ?').run(id);
    if (err.code === 50013) return { erro: 'O bot precisa de **Gerenciar Canais** e **Gerenciar Cargos** para abrir tickets. Avise a Staff.' };
    throw err;
  }
  db.prepare('UPDATE tickets SET canal_id = ? WHERE id = ?').run(canal.id, id);

  const staff = cargosDaStaff(guild);
  const embed = new EmbedBuilder()
    .setColor(COR)
    .setThumbnail(member.displayAvatarURL({ size: 128 }))
    .setDescription(
      [
        `### ${e('ticket')} Ticket #${id}`,
        `Oi, ${member}! Conte aqui o que aconteceu e a Staff já vem te ajudar ${e('abraco')}`,
        assunto ? `\n${e('ideia')} **Assunto**\n> ${assunto}` : null,
        '',
        '-# Só você e a Staff veem este canal.',
      ]
        .filter((l) => l !== null)
        .join('\n'),
    );
  await canal.send({
    content: [`${member}`, ...staff.map((r) => `<@&${r}>`)].join(' '),
    embeds: [embed],
    components: [botaoFechar()],
    allowedMentions: { users: [member.id], roles: staff },
  });

  await logs.registrar(guild, 'moderacao', {
    titulo: `Ticket #${id} aberto`,
    autor: member.user,
    descricao: `${canal}${assunto ? `\n**Assunto:** ${assunto}` : ''}`,
  });
  return { canal };
}

// Junta a conversa toda num .txt
async function transcricao(canal, ticket) {
  const msgs = [];
  let antes;
  while (msgs.length < 2000) {
    const lote = await canal.messages.fetch({ limit: 100, before: antes });
    if (!lote.size) break;
    msgs.push(...lote.values());
    antes = lote.last().id;
  }
  msgs.reverse();

  const linhas = [
    `Ticket #${ticket.id} · ${canal.guild.name}`,
    `Aberto por: ${ticket.user_id} em ${ticket.aberto_em} (UTC)`,
    ticket.assunto ? `Assunto: ${ticket.assunto}` : null,
    config.lerConteudo ? null : '(Sem o Message Content Intent o texto das mensagens dos membros não aparece aqui.)',
    '',
    ...msgs.map((m) => {
      const extra = [
        ...m.attachments.map((a) => `[anexo] ${a.url}`),
        ...m.embeds.map((e) => `[embed] ${[e.title, e.description].filter(Boolean).join(' - ')}`),
      ];
      return `[${m.createdAt.toISOString().replace('T', ' ').slice(0, 19)}] ${m.author.username}: ${m.content}${extra.length ? ` ${extra.join(' ')}` : ''}`;
    }),
  ].filter((l) => l !== null);

  return Buffer.from(linhas.join('\n'), 'utf8');
}

const doCanalAberto = (canalId) => doCanal.get(canalId);

/** Fecha o ticket do canal. Devolve { erro } ou {} */
async function fechar(canal, quem, motivo) {
  const ticket = doCanal.get(canal.id);
  if (!ticket) return { erro: 'Este canal não é um ticket aberto.' };

  const conteudo = await transcricao(canal, ticket);
  const arquivo = () => new AttachmentBuilder(conteudo, { name: `ticket-${ticket.id}.txt` });
  db.prepare("UPDATE tickets SET fechado_em = datetime('now'), fechado_por = ?, motivo = ? WHERE id = ?").run(quem.id, motivo, ticket.id);

  await logs.registrar(canal.guild, 'moderacao', {
    titulo: `Ticket #${ticket.id} fechado`,
    autor: quem,
    descricao: `De <@${ticket.user_id}>${ticket.assunto ? ` · ${ticket.assunto}` : ''}\n**Motivo:** ${motivo ?? '—'}`,
    arquivos: [arquivo()],
  });

  // Cópia para quem abriu (se a DM estiver aberta)
  const autor = await canal.client.users.fetch(ticket.user_id).catch(() => null);
  await autor
    ?.send({
      content: `Seu ticket #${ticket.id} no **${canal.guild.name}** foi fechado.${motivo ? `\n**Motivo:** ${motivo}` : ''}`,
      files: [arquivo()],
    })
    .catch(() => {});

  await canal.send(`🔒 Ticket fechado por ${quem}. Este canal some em 5 segundos.`).catch(() => {});
  setTimeout(() => canal.delete(`Ticket #${ticket.id} fechado`).catch(() => {}), 5_000);
  return {};
}

module.exports = { abrir, fechar, doCanalAberto, botaoFechar };
