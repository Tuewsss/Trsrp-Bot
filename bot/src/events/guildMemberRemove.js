const { Events, time } = require('discord.js');
const config = require('../config');
const cfg = require('../servicos/configuracoes');
const logs = require('../servicos/logs');
const { e } = require('../visual');
const { marcarSaida, sincronizarServidor } = require('../servicos/membros');
const { atualizarContador } = require('../servicos/contador');

module.exports = {
  name: Events.GuildMemberRemove,
  async execute(member) {
    // Não apaga: se a pessoa voltar, o XP e o perfil continuam lá
    marcarSaida(member.id);
    sincronizarServidor(member.guild).catch(() => {});
    atualizarContador(member.guild);

    const nome = member.displayName ?? member.user.username;
    const cargos = member.partial ? [] : member.roles.cache.filter((r) => r.id !== member.guild.id).map((r) => `${r}`);
    await logs.registrar(member.guild, 'membros', {
      titulo: '📤 Saiu do servidor',
      autor: member.user,
      alvo: member.user,
      descricao: `${member.user} · **${nome}**`,
      campos: [
        { name: 'Tinha entrado', value: member.joinedAt ? time(member.joinedAt, 'R') : '—', inline: true },
        { name: 'Cargos', value: cargos.join(' ').slice(0, 1000) || '—' },
      ],
    });

    // Despedida simples no mesmo canal das boas-vindas
    if (member.user.bot) return;
    const bv = cfg.get(cfg.CHAVES.boasVindas, {});
    if (bv.despedida === false) return;
    const idCanal = bv.canal ?? config.canalBoasVindas;
    const canal = idCanal ? member.guild.channels.cache.get(idCanal) : member.guild.systemChannel;
    await canal?.send({ content: `${e('tchau')} **${nome}** saiu do servidor.`, allowedMentions: { parse: [] } }).catch(() => {});
  },
};
