const { Events } = require('discord.js');
const logs = require('../servicos/logs');
const { salvarMembro } = require('../servicos/membros');

// Trocou apelido, avatar do servidor ou cargos? Atualiza no banco do site e registra.
module.exports = {
  name: Events.GuildMemberUpdate,
  async execute(antes, depois) {
    salvarMembro(depois);
    if (antes.partial) return; // sem o "antes" não dá para comparar

    const guild = depois.guild;
    if (antes.nickname !== depois.nickname) {
      await logs.registrar(guild, 'membros', {
        titulo: '🏷️ Apelido alterado',
        autor: depois.user,
        descricao: `${depois.user}\n**Antes:** ${antes.nickname ?? '*(nenhum)*'}\n**Depois:** ${depois.nickname ?? '*(nenhum)*'}`,
      });
    }

    if (antes.avatar !== depois.avatar) {
      await logs.registrar(guild, 'membros', {
        titulo: '🖼️ Avatar do servidor alterado',
        autor: depois.user,
        alvo: depois,
        descricao: `${depois.user}`,
      });
    }

    const ganhou = depois.roles.cache.filter((r) => !antes.roles.cache.has(r.id));
    const perdeu = antes.roles.cache.filter((r) => !depois.roles.cache.has(r.id));
    if (ganhou.size || perdeu.size) {
      await logs.registrar(guild, 'cargos', {
        titulo: '🎭 Cargos do membro alterados',
        autor: depois.user,
        descricao: [
          `${depois.user}`,
          ganhou.size ? `➕ ${ganhou.map((r) => `${r}`).join(' ')}` : null,
          perdeu.size ? `➖ ${perdeu.map((r) => `${r}`).join(' ')}` : null,
        ]
          .filter(Boolean)
          .join('\n'),
      });
    }
  },
};
