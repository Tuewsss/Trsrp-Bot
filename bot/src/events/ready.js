const { Events } = require('discord.js');
const config = require('../config');
const cfg = require('../servicos/configuracoes');
const { sincronizarTudo, sincronizarServidor } = require('../servicos/membros');
const { aplicarStatus } = require('../commands/adm/bot');
const lembretes = require('../servicos/lembretes');
const { atualizarContador } = require('../servicos/contador');

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(`Bot online como ${client.user.tag}`);
    aplicarStatus(client, cfg.get(cfg.CHAVES.statusBot));
    lembretes.iniciar(client);

    // O bot é dedicado a um servidor: usa o GUILD_ID (ou o primeiro em que estiver)
    const guild = client.guilds.cache.get(config.guildId) ?? client.guilds.cache.first();
    if (!guild) return console.warn('O bot não está em nenhum servidor.');

    try {
      const total = await sincronizarTudo(guild);
      console.log(`${total} membros sincronizados com o banco do site.`);
      atualizarContador(guild);
    } catch (err) {
      console.error('Erro ao sincronizar membros:', err.message);
    }

    // Atualiza "membros online" de tempos em tempos
    setInterval(() => {
      sincronizarServidor(guild).catch((e) => console.error('Erro ao atualizar contagem:', e.message));
    }, config.atualizarContagemMs);
  },
};
