const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const cfg = require('../../servicos/configuracoes');
const { formatarDuracao } = require('../../servicos/tempo');
const { COR, e } = require('../../visual');

const ESPERA_MS = 5 * 60_000;
const ultimo = new Map(); // user_id -> timestamp

module.exports = {
  data: new SlashCommandBuilder()
    .setName('sugerir')
    .setDescription('Envia uma sugestão ao canal de sugestões com votação')
    .setContexts(0)
    .addStringOption((o) => o.setName('sugestão').setDescription('Sua ideia').setMinLength(10).setMaxLength(1500).setRequired(true)),

  async execute(interaction) {
    const efemero = (content) => interaction.reply({ content, flags: MessageFlags.Ephemeral });
    const canal = interaction.guild.channels.cache.get(cfg.get(cfg.CHAVES.canalSugestoes));
    if (!canal) return efemero('O canal de sugestões ainda não foi definido. A Adm pode usar `/config sugestoes`.');

    const falta = (ultimo.get(interaction.user.id) ?? 0) + ESPERA_MS - Date.now();
    if (falta > 0) return efemero(`Calma! Você pode mandar outra sugestão em ${formatarDuracao(falta)}.`);

    const ideia = interaction.options
      .getString('sugestão')
      .split('\n')
      .map((l) => `> ${l}`)
      .join('\n');
    const embed = new EmbedBuilder()
      .setColor(COR)
      .setAuthor({ name: `Sugestão de ${interaction.member.displayName}`, iconURL: interaction.user.displayAvatarURL() })
      .setDescription(`### ${e('ideia')} Nova sugestão\n${ideia}\n\n-# Vote com 👍 ou 👎`)
      .setTimestamp();

    let msg;
    try {
      msg = await canal.send({ embeds: [embed] });
      await msg.react('👍');
      await msg.react('👎');
    } catch (err) {
      console.error('Sugestão:', err.message);
      if (!msg) return efemero(`Não consegui enviar em ${canal}. Avise a Staff.`);
    }
    ultimo.set(interaction.user.id, Date.now());
    await efemero(`✅ Sugestão enviada em ${canal}! ${msg.url}`);
  },
};
