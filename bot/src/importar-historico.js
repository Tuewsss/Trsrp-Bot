// Importa o histórico do servidor: lê as mensagens antigas de todos os canais e
// recalcula, para cada membro, o total de mensagens e o XP (com a mesma regra do bot).
//
//   npm run importar             -> lê tudo e grava no banco
//   npm run importar -- --simular -> só mostra o resultado, não grava nada
//
// Rode com o BOT DESLIGADO: o script substitui mensagens/XP de quem já está no banco.
// Antes de gravar, faz uma cópia do banco em data/ (ignorada no git).
// Não precisa ler o conteúdo das mensagens: só quem mandou e quando.
const path = require('node:path');
const { Client, Events, GatewayIntentBits, ChannelType, PermissionFlagsBits } = require('discord.js');
const config = require('./config');
const db = require('./db');
const { sincronizarTudo } = require('./servicos/membros');
const { calcularNivel } = require('../../shared/niveis');
const { CAMINHO_PADRAO } = require('../../shared/banco');

const SIMULAR = process.argv.includes('--simular');
const sortear = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

if (!config.token) {
  console.error('Falta o DISCORD_TOKEN no arquivo bot/.env');
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers] });

// Todos os lugares com mensagens: canais de texto, avisos, chat de voz e tópicos (abertos e arquivados)
async function listarCanais(guild) {
  const canais = [...(await guild.channels.fetch()).values()].filter(Boolean);
  const comMensagens = canais.filter((c) => c.isTextBased());

  const { threads: ativos } = await guild.channels.fetchActiveThreads();
  const topicos = [...ativos.values()];

  const comTopicos = canais.filter((c) =>
    [ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildForum, ChannelType.GuildMedia].includes(c.type),
  );
  for (const canal of comTopicos) {
    for (const tipo of ['public', 'private']) {
      let antes;
      for (;;) {
        const r = await canal.threads.fetchArchived({ type: tipo, before: antes, limit: 100 }).catch(() => null);
        if (!r || !r.threads.size) break;
        topicos.push(...r.threads.values());
        if (!r.hasMore) break;
        antes = r.threads.last();
      }
    }
  }
  return [...comMensagens, ...new Map(topicos.map((t) => [t.id, t])).values()];
}

// Lê o canal inteiro, do mais novo pro mais antigo, 100 por vez
async function lerCanal(canal, inicio, porPessoa, autores) {
  let antes;
  let total = 0;
  for (;;) {
    const lote = await canal.messages.fetch({ limit: 100, before: antes, cache: false });
    if (!lote.size) break;
    for (const m of lote.values()) {
      if (m.author.bot || m.webhookId || m.system || m.createdTimestamp > inicio) continue;
      if (!autores.has(m.author.id)) autores.set(m.author.id, m.author);
      if (!porPessoa.has(m.author.id)) porPessoa.set(m.author.id, []);
      porPessoa.get(m.author.id).push(m.createdTimestamp);
      total++;
    }
    antes = lote.last().id;
    if (lote.size < 100) break;
  }
  return total;
}

// Mesma regra do bot: toda mensagem conta, mas XP só a cada intervalo
function calcular(horarios) {
  horarios.sort((a, b) => a - b);
  let xp = 0;
  let ultimo = -Infinity;
  for (const t of horarios) {
    if (t - ultimo >= config.xp.intervaloMs) {
      xp += sortear(config.xp.min, config.xp.max);
      ultimo = t;
    }
  }
  return { mensagens: horarios.length, xp, nivel: calcularNivel(xp).nivel, ultimo: ultimo === -Infinity ? 0 : ultimo };
}

client.once(Events.ClientReady, async () => {
  try {
    const guild = client.guilds.cache.get(config.guildId) ?? client.guilds.cache.first();
    if (!guild) throw new Error('O bot não está em nenhum servidor.');
    console.log(`Servidor: ${guild.name}${SIMULAR ? '  (simulação: nada será gravado)' : ''}`);

    if (!SIMULAR) console.log(`${await sincronizarTudo(guild)} membros atualizados no banco.`);

    const inicio = Date.now();
    const eu = guild.members.me;
    const porPessoa = new Map();
    const autores = new Map(); // id -> usuário (para guardar quem já saiu do servidor)
    const semAcesso = [];
    let soma = 0;

    for (const canal of await listarCanais(guild)) {
      const perms = canal.permissionsFor(eu);
      if (!perms?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory])) {
        semAcesso.push(canal.name);
        continue;
      }
      try {
        const n = await lerCanal(canal, inicio, porPessoa, autores);
        soma += n;
        console.log(`  #${canal.name}: ${n} mensagens`);
      } catch (e) {
        semAcesso.push(`${canal.name} (${e.message})`);
      }
    }

    const noBanco = new Set(db.prepare('SELECT user_id FROM membros').all().map((r) => r.user_id));
    const resultado = [...porPessoa].map(([id, horarios]) => ({ id, ...calcular(horarios) }));
    const novos = resultado.filter((r) => !noBanco.has(r.id));
    const gravar = resultado.filter((r) => noBanco.has(r.id));

    console.log(`\nTotal: ${soma} mensagens de ${resultado.length} pessoas.`);
    if (novos.length) {
      console.log(`${novos.length} pessoas já saíram do servidor: ficam guardadas como "fora do servidor" e recuperam o progresso se voltarem.`);
    }
    if (semAcesso.length) console.log(`Sem acesso (o bot não vê ou não lê o histórico): ${semAcesso.join(', ')}`);

    const nomes = new Map(db.prepare('SELECT user_id, nome FROM membros').all().map((r) => [r.user_id, r.nome]));
    console.log('\nTop 10:');
    [...gravar].sort((a, b) => b.xp - a.xp).slice(0, 10)
      .forEach((r, i) => console.log(`  ${i + 1}. ${nomes.get(r.id)}: ${r.mensagens} mensagens, nível ${r.nivel} (${r.xp} xp)`));

    if (SIMULAR) return;

    const banco = process.env.DB_PATH || CAMINHO_PADRAO;
    const copia = path.join(path.dirname(banco), `servidor-antes-de-importar-${new Date().toISOString().slice(0, 10)}.db`);
    db.exec(`VACUUM INTO '${copia.replace(/'/g, "''")}'`);
    console.log(`\nCópia do banco: ${copia}`);

    // Quem já saiu entra no banco marcado como fora do servidor (no_servidor = 0).
    // Se voltar, o salvarMembro só reativa a linha e o XP/mensagens continuam lá.
    const criarAusente = db.prepare(`
      INSERT INTO membros (user_id, nome, username, avatar_url, no_servidor, bot, atualizado_em)
      VALUES (?, ?, ?, ?, 0, 0, ?)
      ON CONFLICT (user_id) DO NOTHING
    `);

    // Zera todo mundo e grava o que veio do histórico (rodar de novo dá o mesmo resultado, só muda o sorteio do XP)
    const atualizar = db.prepare('UPDATE membros SET mensagens = ?, xp = ?, nivel = ?, ultimo_xp_em = ? WHERE user_id = ?');
    db.exec('BEGIN');
    try {
      const agora = new Date().toISOString();
      for (const r of novos) {
        const u = autores.get(r.id);
        criarAusente.run(r.id, u.globalName ?? u.username, u.username, u.displayAvatarURL({ size: 256, extension: 'png' }), agora);
      }
      db.exec('UPDATE membros SET mensagens = 0, xp = 0, nivel = 0, ultimo_xp_em = 0');
      for (const r of resultado) atualizar.run(r.mensagens, r.xp, r.nivel, r.ultimo, r.id);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
    console.log(`Pronto: ${gravar.length} membros atualizados e ${novos.length} ex-membros guardados.`);
  } catch (err) {
    console.error('Erro:', err.message);
    process.exitCode = 1;
  } finally {
    client.destroy();
  }
});

client.login(config.token);
