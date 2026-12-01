const { Events } = require('discord.js');
const cfg = require('../servicos/configuracoes');
const logs = require('../servicos/logs');
const { cortar } = require('../servicos/logsUtil');

const sim = (v) => (v ? 'sim' : 'não');

module.exports = {
  name: Events.ChannelUpdate,
  async execute(antes, depois) {
    if (!depois.guild) return;
    // O contador de membros muda de nome sozinho; não precisa logar
    if (depois.id === cfg.get(cfg.CHAVES.contador)?.canal && antes.name !== depois.name) return;

    const mudancas = [];
    if (antes.name !== depois.name) mudancas.push({ name: 'Nome', value: `\`${antes.name}\` → \`${depois.name}\`` });
    if ((antes.topic ?? '') !== (depois.topic ?? '')) {
      mudancas.push({ name: 'Tópico', value: `${cortar(antes.topic, 450) || '*(vazio)*'}\n→ ${cortar(depois.topic, 450) || '*(vazio)*'}` });
    }
    if (antes.parentId !== depois.parentId) {
      mudancas.push({ name: 'Categoria', value: `${antes.parent?.name ?? '—'} → ${depois.parent?.name ?? '—'}` });
    }
    if (antes.nsfw !== depois.nsfw) mudancas.push({ name: '+18', value: `${sim(antes.nsfw)} → ${sim(depois.nsfw)}` });
    if ((antes.rateLimitPerUser ?? 0) !== (depois.rateLimitPerUser ?? 0)) {
      mudancas.push({ name: 'Modo lento', value: `${antes.rateLimitPerUser ?? 0}s → ${depois.rateLimitPerUser ?? 0}s` });
    }
    const perms = (c) => JSON.stringify([...c.permissionOverwrites.cache.values()].map((o) => [o.id, o.allow.bitfield, o.deny.bitfield]).sort());
    if (antes.permissionOverwrites && perms(antes) !== perms(depois)) mudancas.push({ name: 'Permissões', value: 'As permissões do canal mudaram.' });

    if (!mudancas.length) return;
    await logs.registrar(depois.guild, 'servidor', { titulo: '⚙️ Canal alterado', descricao: `${depois}`, campos: mudancas });
  },
};
