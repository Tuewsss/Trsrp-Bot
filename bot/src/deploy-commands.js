// Registra os comandos de barra no Discord. Rode de novo sempre que criar/mudar um comando.
const config = require('./config');
const { REST, Routes } = require('discord.js');
const { carregarComandos } = require('./loader');

const body = carregarComandos().map((c) => c.data.toJSON());
const rest = new REST().setToken(config.token);

(async () => {
  const rota = config.guildId
    ? Routes.applicationGuildCommands(config.clientId, config.guildId)
    : Routes.applicationCommands(config.clientId);
  await rest.put(rota, { body });
  console.log(`${body.length} comandos registrados ${config.guildId ? 'no servidor' : 'globalmente'}.`);
})().catch(console.error);
