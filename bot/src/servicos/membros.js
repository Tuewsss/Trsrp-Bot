// Tudo que guarda informações do Discord no banco, pro site poder mostrar
const db = require('../db');
const config = require('../config');

const agora = () => new Date().toISOString();

// Cargo de staff mais alto da pessoa (segue a ordem do STAFF_CARGOS)
function cargoStaff(member) {
  for (const [ordem, id] of config.cargosStaff.entries()) {
    const cargo = member.roles.cache.get(id);
    if (cargo) return { nome: cargo.name, ordem };
  }
  return null;
}

const upsert = db.prepare(`
  INSERT INTO membros (user_id, nome, username, avatar_url, cor, cargo, staff_cargo, staff_ordem,
                       entrou_em, no_servidor, bot, atualizado_em)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  ON CONFLICT (user_id) DO UPDATE SET
    nome = excluded.nome, username = excluded.username, avatar_url = excluded.avatar_url,
    cor = excluded.cor, cargo = excluded.cargo, staff_cargo = excluded.staff_cargo,
    staff_ordem = excluded.staff_ordem, entrou_em = excluded.entrou_em,
    no_servidor = 1, bot = excluded.bot, atualizado_em = excluded.atualizado_em
`);

// Cria ou atualiza o membro (não mexe em XP, bio, pronomes nem na escolha de aparecer no site)
function salvarMembro(member) {
  const maisAlto = member.roles.highest;
  const staff = cargoStaff(member);
  upsert.run(
    member.id,
    member.displayName,
    member.user.username,
    member.displayAvatarURL({ size: 256, extension: 'png' }),
    member.displayHexColor === '#000000' ? null : member.displayHexColor,
    maisAlto && maisAlto.id !== member.guild.id ? maisAlto.name : null, // ignora o @everyone
    staff?.nome ?? null,
    staff?.ordem ?? null,
    member.joinedAt ? member.joinedAt.toISOString() : null,
    member.user.bot ? 1 : 0,
    agora(),
  );
}

function marcarSaida(userId) {
  db.prepare('UPDATE membros SET no_servidor = 0, atualizado_em = ? WHERE user_id = ?').run(agora(), userId);
}

// Resumo do servidor + contagem de online (sem precisar do intent de presença)
async function sincronizarServidor(guild) {
  const g = await guild.client.guilds.fetch({ guild: guild.id, withCounts: true, force: true });
  db.prepare(`
    UPDATE servidor SET guild_id = ?, nome = ?, icone_url = ?, banner_url = ?, descricao = ?,
      membros_total = ?, membros_online = ?, criado_em = ?, atualizado_em = ?
    WHERE id = 1
  `).run(
    g.id,
    g.name,
    g.iconURL({ size: 256, extension: 'png' }),
    g.bannerURL({ size: 1024, extension: 'png' }),
    g.description,
    g.approximateMemberCount ?? g.memberCount,
    g.approximatePresenceCount ?? 0,
    g.createdAt.toISOString(),
    agora(),
  );
}

// Na hora que o bot liga: busca todo mundo e atualiza o banco de uma vez
async function sincronizarTudo(guild) {
  const membros = await guild.members.fetch();
  const presentes = new Set(membros.keys());

  db.exec('BEGIN');
  try {
    for (const m of membros.values()) salvarMembro(m);
    // Quem saiu enquanto o bot estava desligado
    for (const { user_id } of db.prepare('SELECT user_id FROM membros WHERE no_servidor = 1').all()) {
      if (!presentes.has(user_id)) marcarSaida(user_id);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  await sincronizarServidor(guild);
  return membros.size;
}

module.exports = { salvarMembro, marcarSaida, sincronizarServidor, sincronizarTudo };
