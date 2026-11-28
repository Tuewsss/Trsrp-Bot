const { spawn } = require('node:child_process');
const { SlashCommandBuilder, MessageFlags, ActivityType } = require('discord.js');
const cfg = require('../../servicos/configuracoes');
const logs = require('../../servicos/logs');
const { confirmar } = require('../../servicos/confirmar');

// Usado também no ready.js para voltar com o status salvo
function aplicarStatus(client, texto) {
  client.user.setPresence({
    activities: texto ? [{ name: 'Status', type: ActivityType.Custom, state: texto }] : [],
  });
}

// Com pm2 (ou outro gerenciador) basta sair. Sem ele, abre um processo novo igual a este antes de sair.
function reiniciarProcesso() {
  if (!process.env.pm_id && !process.env.REINICIO_EXTERNO) {
    spawn(process.execPath, [...process.execArgv, ...process.argv.slice(1)], {
      cwd: process.cwd(),
      detached: true,
      stdio: 'inherit',
    }).unref();
  }
  process.exit(0);
}

module.exports = {
  permissao: 'dono',
  aplicarStatus,
  data: new SlashCommandBuilder()
    .setName('bot')
    .setDescription('Controle do bot')
    .setContexts(0)
    .addSubcommand((s) =>
      s
        .setName('status')
        .setDescription('Muda o status do bot')
        .addStringOption((o) => o.setName('texto').setDescription('Texto do status ("-" tira o status)').setMaxLength(128).setRequired(true)),
    )
    .addSubcommand((s) => s.setName('reiniciar').setDescription('Reinicia o bot')),

  async execute(interaction) {
    if (interaction.options.getSubcommand() === 'status') {
      const bruto = interaction.options.getString('texto').trim();
      const texto = bruto === '-' ? null : bruto;
      cfg.set(cfg.CHAVES.statusBot, texto);
      aplicarStatus(interaction.client, texto);
      await interaction.reply({ content: texto ? `✅ Status: **${texto}**` : '✅ Status removido.', flags: MessageFlags.Ephemeral });
      return logs.acao(interaction, 'servidor', { titulo: 'Status do bot', descricao: texto ?? '*(removido)*' });
    }

    // reiniciar
    if (!(await confirmar(interaction, 'Reiniciar o bot agora? Ele fica fora do ar por alguns segundos.', { rotulo: 'Reiniciar' }))) return;
    await interaction.editReply('🔄 Reiniciando...');
    await logs.acao(interaction, 'servidor', { titulo: 'Bot reiniciado' });
    console.log(`Reiniciando a pedido de ${interaction.user.tag}`);
    await interaction.client.destroy();
    reiniciarProcesso();
  },
};
