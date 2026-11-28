const path = require('node:path');
const config = require('./config');
const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
const { arquivosJs, carregarComandos } = require('./loader');

if (!config.token) {
  console.error('Falta o DISCORD_TOKEN no arquivo bot/.env');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers, // entradas/saídas e lista de membros (ativar no Portal do Desenvolvedor)
    GatewayIntentBits.GuildMessages, // contar mensagens pro XP (não precisa ler o conteúdo)
  ],
  partials: [Partials.GuildMember],
});

client.commands = new Collection();
for (const cmd of carregarComandos()) client.commands.set(cmd.data.name, cmd);

for (const file of arquivosJs(path.join(__dirname, 'events'))) {
  const evento = require(file);
  if (evento.once) client.once(evento.name, (...a) => evento.execute(...a));
  else client.on(evento.name, (...a) => evento.execute(...a));
}

client.login(config.token);
