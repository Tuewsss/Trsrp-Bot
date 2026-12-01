const path = require('node:path');
const config = require('./config');
const { Client, Collection, GatewayIntentBits, Partials } = require('discord.js');
const { arquivosJs, carregarComandos } = require('./loader');

if (!config.token) {
  console.error('Falta o DISCORD_TOKEN no arquivo bot/.env');
  process.exit(1);
}

const intents = [
  GatewayIntentBits.Guilds,
  GatewayIntentBits.GuildMembers, // entradas/saídas e lista de membros (ativar no Portal do Desenvolvedor)
  GatewayIntentBits.GuildMessages, // contar mensagens pro XP e logs de mensagens
  GatewayIntentBits.GuildVoiceStates, // logs de voz e XP em call
];
// Texto das mensagens: só se ativado no Portal e no .env (LER_CONTEUDO=true)
if (config.lerConteudo) intents.push(GatewayIntentBits.MessageContent);

const client = new Client({
  intents,
  // Message: avisa até de mensagens apagadas que não estavam na memória
  partials: [Partials.GuildMember, Partials.Message, Partials.Channel],
});

require('./visual').usarCliente(client);

client.commands = new Collection();
for (const cmd of carregarComandos()) client.commands.set(cmd.data.name, cmd);

// Botões/menus/formulários fixos: src/componentes/<arquivo>.js com { prefixo, executar }
client.componentes = new Collection();
for (const file of arquivosJs(path.join(__dirname, 'componentes'))) {
  const comp = require(file);
  if (comp.prefixo && comp.executar) client.componentes.set(comp.prefixo, comp);
}

for (const file of arquivosJs(path.join(__dirname, 'events'))) {
  const evento = require(file);
  const rodar = (...a) => Promise.resolve(evento.execute(...a)).catch((e) => console.error(`Evento ${evento.name}:`, e));
  if (evento.once) client.once(evento.name, rodar);
  else client.on(evento.name, rodar);
}

client.login(config.token);
