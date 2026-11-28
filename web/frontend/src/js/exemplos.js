// Dados de mentirinha usados quando a API está desligada.
// Assim dá pra trabalhar no visual sem precisar ligar o bot e o backend.

const nv = (xp) => {
  const subir = (n) => 5 * n * n + 50 * n + 100;
  let nivel = 0;
  let resto = xp;
  while (resto >= subir(nivel)) { resto -= subir(nivel); nivel++; }
  return { nivel, xpNoNivel: resto, xpProximo: subir(nivel) };
};

const pessoas = [
  ['Aurora', 'ela/dela', 'Dona', 'Designer, colecionadora de adesivos e dona do cantinho ♥', 9800],
  ['Theo', 'ele/dele', 'Admin', 'Cuido dos bots e das madrugadas.', 7200],
  ['Nix', 'elu/delu', 'Mod', 'Moderação, memes e chá gelado.', 5100],
  ['Valentina', 'ela/dela', null, 'Cantora de chuveiro profissional.', 4300],
  ['Caio', 'ele/dele', null, 'RP de faroeste e cartas de amor.', 3100],
  ['Íris', 'ela/elu', null, 'Fotografia analógica e gatos.', 2600],
  ['Benjamin', 'ele/dele', null, null, 1500],
  ['Luna', 'ela/dela', null, 'Ouço o mesmo disco há três semanas.', 900],
  ['Sol', 'elu/delu', null, 'Nova por aqui!', 120],
];

export const membros = pessoas.map(([nome, pronomes, staff, bio, xp], i) => ({
  user_id: `exemplo-${i}`,
  nome,
  username: nome.toLowerCase(),
  avatar_url: null,
  cor: null,
  cargo: staff ?? 'Membro',
  staff_cargo: staff,
  pronomes,
  bio,
  xp,
  nivel: nv(xp).nivel,
  mensagens: Math.round(xp / 7),
  entrou_em: new Date(Date.now() - (i + 1) * 23 * 86400000).toISOString(),
  progresso: nv(xp),
}));

export const servidor = {
  nome: 'TRANSEX RP',
  membros_total: 248,
  membros_online: 61,
  perfis_publicos: membros.length,
  mensagens_total: membros.reduce((s, m) => s + m.mensagens, 0),
  criado_em: '2025-02-14T00:00:00Z',
  convite_url: null,
};

export const staff = membros
  .filter((m) => m.staff_cargo)
  .map(({ user_id, nome, avatar_url, cor, staff_cargo, pronomes }) => ({ user_id, nome, avatar_url, cor, staff_cargo, pronomes, perfil_publico: true }));
