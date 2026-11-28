// Banco compartilhado entre o BOT (que escreve) e o BACKEND (que lê).
// Fica aqui em /shared pra os dois usarem exatamente a mesma estrutura.
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

// Padrão: <raiz do projeto>/data/servidor.db (dá pra trocar com DB_PATH no .env)
const CAMINHO_PADRAO = path.join(__dirname, '..', 'data', 'servidor.db');

const ESQUEMA = `
  -- Uma linha só (id = 1) com o resumo do servidor
  CREATE TABLE IF NOT EXISTS servidor (
    id             INTEGER PRIMARY KEY CHECK (id = 1),
    guild_id       TEXT,
    nome           TEXT,
    icone_url      TEXT,
    banner_url     TEXT,
    descricao      TEXT,
    membros_total  INTEGER NOT NULL DEFAULT 0,
    membros_online INTEGER NOT NULL DEFAULT 0,
    criado_em      TEXT,
    atualizado_em  TEXT
  );

  CREATE TABLE IF NOT EXISTS membros (
    user_id        TEXT PRIMARY KEY,
    nome           TEXT NOT NULL,             -- apelido no servidor (ou nome global)
    username       TEXT NOT NULL,             -- @usuario
    avatar_url     TEXT,
    cor            TEXT,                      -- cor do cargo mais alto (#rrggbb)
    cargo          TEXT,                      -- nome do cargo mais alto
    staff_cargo    TEXT,                      -- nome do cargo de staff (se for staff)
    staff_ordem    INTEGER,                   -- posição na hierarquia da staff (0 = topo)
    entrou_em      TEXT,
    no_servidor    INTEGER NOT NULL DEFAULT 1,
    bot            INTEGER NOT NULL DEFAULT 0,

    -- Perfil que a própria pessoa escolhe mostrar
    publico        INTEGER NOT NULL DEFAULT 0, -- 1 = aparece no site
    bio            TEXT,
    pronomes       TEXT,

    -- Atividade / níveis
    xp             INTEGER NOT NULL DEFAULT 0,
    nivel          INTEGER NOT NULL DEFAULT 0,
    mensagens      INTEGER NOT NULL DEFAULT 0,
    ultimo_xp_em   INTEGER NOT NULL DEFAULT 0, -- timestamp (ms) do último ganho de XP

    atualizado_em  TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_membros_xp ON membros (xp DESC);

  -- Configurações do bot feitas pelo /config (valor guardado em JSON)
  CREATE TABLE IF NOT EXISTS config (
    chave          TEXT PRIMARY KEY,
    valor          TEXT NOT NULL,
    atualizado_em  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Tickets de suporte (/ticket)
  CREATE TABLE IF NOT EXISTS tickets (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    canal_id       TEXT UNIQUE,
    user_id        TEXT NOT NULL,
    assunto        TEXT,
    aberto_em      TEXT NOT NULL DEFAULT (datetime('now')),
    fechado_em     TEXT,
    fechado_por    TEXT,
    motivo         TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_tickets_user ON tickets (user_id, fechado_em);

  -- Lembretes (/lembrete); quando = timestamp em ms
  CREATE TABLE IF NOT EXISTS lembretes (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id        TEXT NOT NULL,
    canal_id       TEXT,
    mensagem       TEXT NOT NULL,
    quando         INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_lembretes_quando ON lembretes (quando);

  -- Membros ausentes (/afk); desde = timestamp em ms
  CREATE TABLE IF NOT EXISTS afk (
    user_id        TEXT PRIMARY KEY,
    motivo         TEXT,
    desde          INTEGER NOT NULL
  );
`;

function abrirBanco(caminho = process.env.DB_PATH || CAMINHO_PADRAO) {
  fs.mkdirSync(path.dirname(caminho), { recursive: true });
  const db = new DatabaseSync(caminho);
  // WAL deixa o backend ler enquanto o bot escreve; busy_timeout evita erro de "database is locked"
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  db.exec(ESQUEMA);
  db.prepare('INSERT OR IGNORE INTO servidor (id) VALUES (1)').run();
  return db;
}

module.exports = { abrirBanco, CAMINHO_PADRAO };
