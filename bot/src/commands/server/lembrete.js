const { SlashCommandBuilder, MessageFlags, time } = require('discord.js');
const lembretes = require('../../servicos/lembretes');
const { lerDuracao, formatarDuracao } = require('../../servicos/tempo');

const MAX_MS = 365 * 86_400_000;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('lembrete')
    .setDescription('O bot te avisa depois do tempo definido')
    .setContexts(0)
    .addStringOption((o) => o.setName('tempo').setDescription('Ex.: 10m, 2h, 1d, 1h30m').setMaxLength(20).setRequired(true))
    .addStringOption((o) => o.setName('mensagem').setDescription('Do que lembrar').setMaxLength(1000).setRequired(true)),

  async execute(interaction) {
    const efemero = (content) => interaction.reply({ content, flags: MessageFlags.Ephemeral });
    const ms = lerDuracao(interaction.options.getString('tempo'));
    if (!ms || ms < 60_000) return efemero('Não entendi o tempo. Use algo como `10m`, `2h`, `1d` ou `1h30m` (mínimo 1 minuto).');
    if (ms > MAX_MS) return efemero('O máximo é 1 ano.');

    const quando = Date.now() + ms;
    const id = lembretes.criar(interaction.user.id, interaction.channelId, interaction.options.getString('mensagem'), quando);
    if (!id) return efemero(`Você já tem ${lembretes.MAX_POR_PESSOA} lembretes marcados. Espere algum chegar.`);

    await efemero(`⏰ Combinado! Te lembro em **${formatarDuracao(ms)}** (${time(Math.floor(quando / 1000), 'f')}), aqui neste canal.`);
  },
};
