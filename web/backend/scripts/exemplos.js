// Preenche o banco com membros de EXEMPLO, pra testar o site sem o bot ligado.
//   npm run exemplos           -> cria/atualiza
//   npm run exemplos -- --apagar -> remove só os de exemplo
const db = require('../src/db');
const { calcularNivel } = require('../../../shared/niveis');

if (process.argv.includes('--apagar')) {
  const r = db.prepare("DELETE FROM membros WHERE user_id LIKE 'exemplo-%'").run();
  console.log(`${r.changes} membros de exemplo apagados.`);
  process.exit(0);
}

const pessoas = [
  ['Aurora', 'ela/dela', 'Dona', 0, 'Designer, colecionadora de adesivos e dona do cantinho ♥', 9800],
  ['Theo', 'ele/dele', 'Admin', 1, 'Cuido dos bots e das madrugadas.', 7200],
  ['Nix', 'elu/delu', 'Mod', 2, 'Moderação, memes e chá gelado.', 5100],
  ['Valentina', 'ela/dela', null, null, 'Cantora de chuveiro profissional.', 4300],
  ['Caio', 'ele/dele', null, null, 'RP de faroeste e cartas de amor.', 3100],
  ['Íris', 'ela/elu', null, null, 'Fotografia analógica e gatos.', 2600],
  ['Benjamin', 'ele/dele', null, null, null, 1500],
  ['Luna', 'ela/dela', null, null, 'Ouço o mesmo disco há três semanas.', 900],
  ['Sol', 'elu/delu', null, null, 'Nova por aqui!', 120],
];

const inserir = db.prepare(`
  INSERT OR REPLACE INTO membros (user_id, nome, username, avatar_url, cargo, staff_cargo, staff_ordem,
    entrou_em, publico, bio, pronomes, xp, nivel, mensagens)
  VALUES (?, ?, ?, NULL, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)
`);
pessoas.forEach(([nome, pronomes, staff, ordem, bio, xp], i) => {
  const entrou = new Date(Date.now() - (i + 1) * 23 * 86400000).toISOString();
  inserir.run(`exemplo-${i}`, nome, nome.toLowerCase(), staff ?? 'Membro', staff, ordem, entrou, bio, pronomes, xp, calcularNivel(xp).nivel, Math.round(xp / 7));
});
db.prepare(`UPDATE servidor SET nome = COALESCE(nome, 'TRANSEX RP'), membros_total = MAX(membros_total, 248),
  membros_online = MAX(membros_online, 61), criado_em = COALESCE(criado_em, '2025-02-14T00:00:00Z') WHERE id = 1`).run();
console.log(`${pessoas.length} membros de exemplo criados.`);
