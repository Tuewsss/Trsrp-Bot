// Rotas da API. Só lê o banco: quem escreve é o bot.
// Regra de privacidade: membro só aparece se escolheu (/perfil site aparecer:true).
// A staff aparece sempre, mas só com nome, avatar e cargo.
const { Router } = require('express');
const db = require('./db');
const { calcularNivel } = require('../../../shared/niveis');

const rotas = Router();

// Campos que podem ir pro site (nada de dados internos)
const CAMPOS = 'user_id, nome, username, avatar_url, cor, cargo, staff_cargo, pronomes, bio, xp, nivel, mensagens, entrou_em';
const ATIVO = 'no_servidor = 1 AND bot = 0';

const comNivel = (m) => ({ ...m, progresso: calcularNivel(m.xp) });
const limitar = (v, padrao, max) => Math.min(Math.max(parseInt(v, 10) || padrao, 1), max);

rotas.get('/saude', (_req, res) => res.json({ ok: true }));

rotas.get('/servidor', (_req, res) => {
  const s = db.prepare('SELECT nome, icone_url, banner_url, descricao, membros_total, membros_online, criado_em, atualizado_em FROM servidor WHERE id = 1').get();
  const { publicos } = db.prepare(`SELECT COUNT(*) AS publicos FROM membros WHERE ${ATIVO} AND publico = 1`).get();
  // Total do servidor inclui quem já saiu (as mensagens continuam lá no Discord)
  const { mensagens } = db.prepare('SELECT COALESCE(SUM(mensagens), 0) AS mensagens FROM membros WHERE bot = 0').get();
  res.json({ ...s, perfis_publicos: publicos, mensagens_total: mensagens });
});

// Lista de perfis públicos. ?busca=nome  ?ordem=nome|nivel
rotas.get('/membros', (req, res) => {
  const busca = String(req.query.busca || '').trim();
  const ordem = req.query.ordem === 'nome' ? 'nome COLLATE NOCASE ASC' : 'xp DESC';
  const lista = db
    .prepare(`SELECT ${CAMPOS} FROM membros WHERE ${ATIVO} AND publico = 1 AND (nome LIKE ? OR username LIKE ?) ORDER BY ${ordem} LIMIT 200`)
    .all(`%${busca}%`, `%${busca}%`);
  res.json(lista.map(comNivel));
});

rotas.get('/membros/:id', (req, res) => {
  const m = db.prepare(`SELECT ${CAMPOS} FROM membros WHERE user_id = ? AND ${ATIVO} AND publico = 1`).get(req.params.id);
  if (!m) return res.status(404).json({ erro: 'Perfil não encontrado ou privado' });
  const { posicao } = db
    .prepare(`SELECT COUNT(*) + 1 AS posicao FROM membros WHERE ${ATIVO} AND publico = 1 AND xp > ?`)
    .get(m.xp);
  res.json({ ...comNivel(m), posicao });
});

// Ranking entre os perfis públicos. ?limite=10
rotas.get('/ranking', (req, res) => {
  const limite = limitar(req.query.limite, 10, 50);
  const lista = db
    .prepare(`SELECT user_id, nome, avatar_url, pronomes, xp, nivel FROM membros WHERE ${ATIVO} AND publico = 1 AND xp > 0 ORDER BY xp DESC LIMIT ?`)
    .all(limite);
  res.json(lista.map(comNivel));
});

rotas.get('/staff', (_req, res) => {
  const lista = db
    .prepare(`SELECT user_id, nome, avatar_url, cor, staff_cargo, pronomes, publico FROM membros WHERE ${ATIVO} AND staff_cargo IS NOT NULL ORDER BY staff_ordem, nome COLLATE NOCASE`)
    .all();
  // Pronomes só se a pessoa deixou o perfil público
  res.json(lista.map(({ publico, pronomes, ...s }) => ({ ...s, pronomes: publico ? pronomes : null, perfil_publico: !!publico })));
});

module.exports = rotas;
