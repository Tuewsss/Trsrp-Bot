const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const cfg = require('../../servicos/configuracoes');
const logs = require('../../servicos/logs');

const opcaoTipo = (o) =>
  o
    .setName('tipo')
    .setDescription('Qual log')
    .setRequired(true)
    .addChoices({ name: 'Todos os tipos', value: 'todos' }, ...Object.entries(logs.TIPOS).map(([value, name]) => ({ name, value })));

module.exports = {
  permissao: 'adm',
  data: new SlashCommandBuilder()
    .setName('logs')
    .setDescription('Liga e desliga os tipos de log')
    .setContexts(0)
    .addSubcommand((s) => s.setName('ativar').setDescription('Liga um tipo de log').addStringOption(opcaoTipo))
    .addSubcommand((s) => s.setName('desativar').setDescription('Desliga um tipo de log').addStringOption(opcaoTipo)),

  async execute(interaction) {
    const ativar = interaction.options.getSubcommand() === 'ativar';
    const tipo = interaction.options.getString('tipo');
    const tipos = tipo === 'todos' ? Object.keys(logs.TIPOS) : [tipo];

    const desligados = new Set(cfg.get(cfg.CHAVES.logsDesligados, []));
    for (const t of tipos) ativar ? desligados.delete(t) : desligados.add(t);
    cfg.set(cfg.CHAVES.logsDesligados, [...desligados]);

    const nome = tipo === 'todos' ? 'Todos os logs' : `Log de **${logs.TIPOS[tipo]}**`;
    const canais = cfg.get(cfg.CHAVES.canaisLogs, {});
    const semCanal = ativar ? tipos.filter((t) => !canais[t]).map((t) => logs.TIPOS[t]) : [];
    await interaction.reply({
      content:
        `${ativar ? '✅' : '⏸️'} ${nome} ${ativar ? 'ligado' : 'desligado'}.` +
        (semCanal.length ? `\n-# Ainda sem canal: ${semCanal.join(', ')}. Use \`/config canal-logs\`.` : ''),
      flags: MessageFlags.Ephemeral,
    });
    // Registra no próprio log de servidor (se ele estiver ligado)
    await logs.acao(interaction, 'servidor', { titulo: 'Logs alterados', descricao: `${nome} ${ativar ? 'ligado' : 'desligado'}` });
  },
};
