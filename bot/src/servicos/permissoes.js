// Níveis de acesso aos comandos: Todos < Staff < Adm < Dono
const { PermissionFlagsBits } = require('discord.js');
const config = require('../config');
const cfg = require('./configuracoes');

const NIVEIS = { todos: 0, staff: 1, adm: 2, dono: 3 };
const NOMES = ['Todos', 'Staff', 'Adm', 'Dono'];

function nivelDe(member) {
  if (!member?.guild) return NIVEIS.todos;
  if (member.id === member.guild.ownerId || config.donos.includes(member.id)) return NIVEIS.dono;

  const tem = (id) => Boolean(id) && member.roles.cache.has(id);
  const perms = member.permissions;

  if (perms?.has(PermissionFlagsBits.Administrator) || tem(cfg.get(cfg.CHAVES.cargoAdm))) return NIVEIS.adm;
  if (
    perms?.has(PermissionFlagsBits.ModerateMembers) ||
    tem(cfg.get(cfg.CHAVES.cargoStaff)) ||
    config.cargosStaff.some(tem)
  ) {
    return NIVEIS.staff;
  }
  return NIVEIS.todos;
}

// Nível pedido pelo comando. Um subcomando pode pedir mais que o comando todo:
// subPermissoes: { 'status': 'dono', 'grupo sub': 'adm' }
function nivelExigido(cmd, interaction) {
  const grupo = interaction.options?.getSubcommandGroup?.(false);
  const sub = interaction.options?.getSubcommand?.(false);
  const chave = [grupo, sub].filter(Boolean).join(' ');
  const nome = (chave && cmd.subPermissoes?.[chave]) || cmd.permissao || 'todos';
  return NIVEIS[nome] ?? NIVEIS.todos;
}

function pode(member, nivel) {
  return nivelDe(member) >= (typeof nivel === 'string' ? NIVEIS[nivel] : nivel);
}

module.exports = { NIVEIS, NOMES, nivelDe, nivelExigido, pode };
