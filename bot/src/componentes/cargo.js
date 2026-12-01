// Botões do painel do /cargos-reacao: "cargo:<idDoCargo>" dá ou tira o cargo
const { MessageFlags, PermissionFlagsBits: P } = require('discord.js');

const PERIGOSAS = [
  P.Administrator,
  P.ManageGuild,
  P.ManageRoles,
  P.ManageChannels,
  P.ManageMessages,
  P.BanMembers,
  P.KickMembers,
  P.ModerateMembers,
  P.ManageWebhooks,
  P.MentionEveryone,
];
const cargoPerigoso = (cargo) => PERIGOSAS.some((p) => cargo.permissions.has(p));

module.exports = {
  prefixo: 'cargo',
  cargoPerigoso,
  async executar(interaction, [idCargo]) {
    if (!interaction.isButton()) return;
    const efemero = (content) => interaction.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

    const cargo = interaction.guild.roles.cache.get(idCargo);
    if (!cargo) return efemero('Esse cargo não existe mais. Avise a Staff para refazer o painel.');
    // Confere de novo na hora: as permissões do cargo podem ter mudado depois do painel
    if (cargoPerigoso(cargo) || cargo.managed) return efemero('Esse cargo não pode mais ser pego pelo painel.');

    const membro = interaction.member;
    const tem = membro.roles.cache.has(cargo.id);
    try {
      if (tem) await membro.roles.remove(cargo, 'Painel de cargos');
      else await membro.roles.add(cargo, 'Painel de cargos');
    } catch {
      return efemero('Não consegui mexer nesse cargo. O cargo do bot precisa estar acima dele.');
    }
    await efemero(tem ? `Cargo ${cargo} removido.` : `Você pegou o cargo ${cargo} ♥`);
  },
};
