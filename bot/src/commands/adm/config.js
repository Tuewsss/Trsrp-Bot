const {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
  ChannelType,
  PermissionFlagsBits,
  AutoModerationRuleEventType,
  AutoModerationRuleTriggerType,
  AutoModerationActionType,
  ModalBuilder,
  ActionRowBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');
const cfg = require('../../servicos/configuracoes');
const logs = require('../../servicos/logs');
const { atualizarContador } = require('../../servicos/contador');

const CANAIS_TEXTO = [ChannelType.GuildText, ChannelType.GuildAnnouncement];
const NOME_REGRA = 'Trsrpbot · palavras proibidas';
const efemero = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

// O bot consegue falar no canal?
function botPodeEnviar(canal) {
  const p = canal.permissionsFor(canal.guild.members.me);
  return p?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks]);
}

// Cargo que o bot pode dar a alguém (abaixo do cargo dele e não gerenciado por integração)
function problemaCargo(cargo) {
  if (cargo.managed) return 'esse cargo é de uma integração e não pode ser dado à mão.';
  if (cargo.permissions.has(PermissionFlagsBits.Administrator)) return 'esse cargo tem Administrador e seria dado a qualquer um que entrar.';
  if (cargo.comparePositionTo(cargo.guild.members.me.roles.highest) >= 0) {
    return 'esse cargo está acima (ou no mesmo nível) do cargo do bot. Suba o cargo do bot em Configurações → Cargos.';
  }
  return null;
}

// ---------- Filtro de palavras: usa o AutoMod nativo do Discord ----------
async function regraFiltro(guild) {
  const regras = await guild.autoModerationRules.fetch();
  return regras.get(cfg.get(cfg.CHAVES.regraFiltro)) ?? regras.find((r) => r.name === NOME_REGRA) ?? null;
}

function acoesFiltro(guild) {
  const acoes = [
    { type: AutoModerationActionType.BlockMessage, metadata: { customMessage: 'Essa mensagem tem uma palavra proibida no servidor.' } },
  ];
  const canalMod = logs.canalDoTipo(guild, 'moderacao');
  if (canalMod) acoes.push({ type: AutoModerationActionType.SendAlertMessage, metadata: { channel: canalMod.id } });
  return acoes;
}

async function atualizarFiltro(guild, acao, palavra) {
  let regra = await regraFiltro(guild);
  const atuais = regra?.triggerMetadata.keywordFilter ?? [];
  const novas =
    acao === 'adicionar' ? [...new Set([...atuais, palavra])] : atuais.filter((p) => p.toLowerCase() !== palavra);

  if (!novas.length) {
    if (regra) await regra.delete('Filtro ficou vazio');
    cfg.set(cfg.CHAVES.regraFiltro, null);
    return { novas, mudou: atuais.length !== novas.length };
  }

  const dados = { triggerMetadata: { keywordFilter: novas }, actions: acoesFiltro(guild), enabled: true };
  if (regra) regra = await regra.edit(dados);
  else {
    regra = await guild.autoModerationRules.create({
      name: NOME_REGRA,
      eventType: AutoModerationRuleEventType.MessageSend,
      triggerType: AutoModerationRuleTriggerType.Keyword,
      ...dados,
    });
  }
  cfg.set(cfg.CHAVES.regraFiltro, regra.id);
  return { novas, mudou: atuais.length !== novas.length };
}

// ---------- Subcomandos ----------
async function ver(interaction) {
  const g = interaction.guild;
  const canais = cfg.get(cfg.CHAVES.canaisLogs, {});
  const desligados = cfg.get(cfg.CHAVES.logsDesligados, []);
  const bv = cfg.get(cfg.CHAVES.boasVindas, {});
  const cargo = (id) => (id ? `<@&${id}>` : '—');

  const linhasLogs = Object.entries(logs.TIPOS)
    .map(([tipo, nome]) => {
      const canal = canais[tipo] ? `<#${canais[tipo]}>` : '—';
      return `${desligados.includes(tipo) ? '⏸️' : '▫️'} **${nome}:** ${canal}`;
    })
    .join('\n');

  let filtro = '—';
  try {
    const regra = await regraFiltro(g);
    const lista = regra?.triggerMetadata.keywordFilter ?? [];
    if (lista.length) filtro = lista.map((p) => `\`${p}\``).join(', ').slice(0, 1000);
  } catch {
    filtro = '*(o bot precisa da permissão Gerenciar Servidor para ler o AutoMod)*';
  }

  const embed = new EmbedBuilder()
    .setColor(0x1a1a1a)
    .setTitle('Configurações do bot')
    .addFields(
      { name: 'Canais de log', value: linhasLogs },
      {
        name: 'Boas-vindas',
        value: `${bv.canal ? `<#${bv.canal}>` : 'Canal de sistema do servidor'}\n${bv.mensagem ? `> ${bv.mensagem.slice(0, 300)}` : '*Mensagem padrão*'}\nDespedida: ${bv.despedida === false ? 'não' : 'sim'}`,
      },
      { name: 'Cargo Staff', value: cargo(cfg.get(cfg.CHAVES.cargoStaff)), inline: true },
      { name: 'Cargo Adm', value: cargo(cfg.get(cfg.CHAVES.cargoAdm)), inline: true },
      { name: 'Autorole', value: cargo(cfg.get(cfg.CHAVES.autorole)), inline: true },
      { name: 'Sugestões', value: cfg.get(cfg.CHAVES.canalSugestoes) ? `<#${cfg.get(cfg.CHAVES.canalSugestoes)}>` : '—', inline: true },
      {
        name: 'Contador',
        value: cfg.get(cfg.CHAVES.contador) ? `<#${cfg.get(cfg.CHAVES.contador).canal}>` : '—',
        inline: true,
      },
      { name: 'Regras', value: cfg.get(cfg.CHAVES.regras) ? 'Escritas' : '—', inline: true },
      { name: 'Palavras proibidas', value: filtro },
    );
  return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}

async function canalLogs(interaction) {
  const tipo = interaction.options.getString('tipo');
  const canal = interaction.options.getChannel('canal');
  if (!botPodeEnviar(canal)) return interaction.reply(efemero(`Não consigo enviar mensagens e embeds em ${canal}. Ajuste as permissões do bot lá.`));

  const canais = cfg.get(cfg.CHAVES.canaisLogs, {});
  const tipos = tipo === 'todos' ? Object.keys(logs.TIPOS) : [tipo];
  for (const t of tipos) canais[t] = canal.id;
  cfg.set(cfg.CHAVES.canaisLogs, canais);

  const nomes = tipo === 'todos' ? 'todos os logs' : `os logs de **${logs.TIPOS[tipo]}**`;
  await interaction.reply(efemero(`✅ ${nomes} agora vão para ${canal}.`));
  await logs.acao(interaction, 'servidor', { titulo: 'Configuração alterada', descricao: `Canal de ${nomes}: ${canal}` });
}

async function boasVindas(interaction) {
  const canal = interaction.options.getChannel('canal');
  const mensagem = interaction.options.getString('mensagem');
  if (!botPodeEnviar(canal)) return interaction.reply(efemero(`Não consigo enviar mensagens e embeds em ${canal}.`));

  const despedida = interaction.options.getBoolean('despedida') ?? cfg.get(cfg.CHAVES.boasVindas, {}).despedida ?? true;
  cfg.set(cfg.CHAVES.boasVindas, { canal: canal.id, mensagem: mensagem ?? null, despedida });
  await interaction.reply(
    efemero(
      `✅ Boas-vindas em ${canal}${mensagem ? ' com a mensagem nova' : ' com a mensagem padrão'}.\n` +
        '-# Na mensagem você pode usar {membro}, {nome}, {servidor} e {numero}.',
    ),
  );
  await logs.acao(interaction, 'servidor', {
    titulo: 'Configuração alterada',
    descricao: `Boas-vindas em ${canal}${mensagem ? `\n> ${mensagem}` : ''}`,
  });
}

// cargo-staff, cargo-adm e autorole funcionam igual: escolher @everyone desliga
async function definirCargo(interaction, chave, rotulo, checarBot) {
  const cargo = interaction.options.getRole('cargo');
  if (cargo.id === interaction.guild.id) {
    cfg.set(chave, null);
    await interaction.reply(efemero(`✅ ${rotulo} desligado.`));
    return logs.acao(interaction, 'servidor', { titulo: 'Configuração alterada', descricao: `${rotulo}: desligado` });
  }
  if (checarBot) {
    const problema = problemaCargo(cargo);
    if (problema) return interaction.reply(efemero(`Não dá para usar ${cargo}: ${problema}`));
  }
  cfg.set(chave, cargo.id);
  await interaction.reply(efemero(`✅ ${rotulo}: ${cargo}`));
  await logs.acao(interaction, 'servidor', { titulo: 'Configuração alterada', descricao: `${rotulo}: ${cargo}` });
}

async function filtro(interaction) {
  const acao = interaction.options.getString('acao');
  const palavra = interaction.options.getString('palavra').trim().toLowerCase();
  if (!palavra) return interaction.reply(efemero('Mande uma palavra.'));

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  let r;
  try {
    r = await atualizarFiltro(interaction.guild, acao, palavra);
  } catch (err) {
    if (err.code === 50013) return interaction.editReply('O bot precisa da permissão **Gerenciar Servidor** para mexer no AutoMod.');
    throw err;
  }

  if (!r.mudou) {
    return interaction.editReply(acao === 'adicionar' ? `\`${palavra}\` já estava no filtro.` : `\`${palavra}\` não estava no filtro.`);
  }
  await interaction.editReply(
    `✅ \`${palavra}\` ${acao === 'adicionar' ? 'entrou no' : 'saiu do'} filtro (${r.novas.length} palavra(s) no total).\n` +
      '-# O bloqueio é feito pelo AutoMod do Discord. Use *palavra* para pegar também pedaços de palavras.',
  );
  await logs.acao(interaction, 'moderacao', {
    titulo: 'Filtro de palavras',
    descricao: `${acao === 'adicionar' ? 'Adicionou' : 'Removeu'} uma palavra (${r.novas.length} no total).`,
  });
}

async function regras(interaction) {
  const modal = new ModalBuilder()
    .setCustomId(`cfgregras:${interaction.id}`)
    .setTitle('Regras do servidor')
    .addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('texto')
          .setLabel('Texto do /regras (vazio apaga)')
          .setStyle(TextInputStyle.Paragraph)
          .setMaxLength(4000)
          .setRequired(false)
          .setValue(cfg.get(cfg.CHAVES.regras) ?? ''),
      ),
    );
  await interaction.showModal(modal);

  const envio = await interaction
    .awaitModalSubmit({ filter: (i) => i.customId === `cfgregras:${interaction.id}`, time: 15 * 60_000 })
    .catch(() => null);
  if (!envio) return;

  const texto = envio.fields.getTextInputValue('texto').trim() || null;
  cfg.set(cfg.CHAVES.regras, texto);
  await envio.reply(efemero(texto ? '✅ Regras salvas. Veja com `/regras`.' : '✅ Regras apagadas.'));
  await logs.acao(interaction, 'servidor', { titulo: 'Regras alteradas', descricao: texto ? texto.slice(0, 1000) : '*(apagadas)*' });
}

async function sugestoes(interaction) {
  const canal = interaction.options.getChannel('canal');
  if (!botPodeEnviar(canal)) return interaction.reply(efemero(`Não consigo enviar mensagens e embeds em ${canal}.`));
  if (!canal.permissionsFor(canal.guild.members.me).has(PermissionFlagsBits.AddReactions)) {
    return interaction.reply(efemero(`Preciso poder reagir em ${canal} para a votação 👍/👎.`));
  }
  cfg.set(cfg.CHAVES.canalSugestoes, canal.id);
  await interaction.reply(efemero(`✅ Sugestões vão para ${canal}.`));
  await logs.acao(interaction, 'servidor', { titulo: 'Configuração alterada', descricao: `Canal de sugestões: ${canal}` });
}

async function contador(interaction) {
  const canal = interaction.options.getChannel('canal');
  const formato = interaction.options.getString('formato') ?? 'Membros: {total}';
  if (!canal) {
    cfg.set(cfg.CHAVES.contador, null);
    await interaction.reply(efemero('✅ Contador de membros desligado.'));
    return logs.acao(interaction, 'servidor', { titulo: 'Configuração alterada', descricao: 'Contador de membros: desligado' });
  }
  if (!formato.includes('{total}')) return interaction.reply(efemero('O formato precisa ter `{total}` no meio.'));
  if (!canal.permissionsFor(canal.guild.members.me).has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ManageChannels])) {
    return interaction.reply(efemero(`Preciso de **Gerenciar Canal** em ${canal} para mudar o nome dele.`));
  }
  cfg.set(cfg.CHAVES.contador, { canal: canal.id, formato });
  await atualizarContador(interaction.guild, true);
  await interaction.reply(efemero(`✅ ${canal} vai mostrar a contagem de membros.\n-# O Discord só deixa trocar o nome 2 vezes a cada 10 minutos, então pode demorar um pouco para atualizar.`));
  await logs.acao(interaction, 'servidor', { titulo: 'Configuração alterada', descricao: `Contador de membros: ${canal} (${formato})` });
}

module.exports = {
  permissao: 'adm',
  // Quem é Adm por cargo não pode escolher o próprio cargo de Adm
  subPermissoes: { 'cargo-adm': 'dono' },
  data: new SlashCommandBuilder()
    .setName('config')
    .setDescription('Configurações do bot')
    .setContexts(0)
    .addSubcommand((s) => s.setName('ver').setDescription('Mostra todas as configurações atuais'))
    .addSubcommand((s) =>
      s
        .setName('canal-logs')
        .setDescription('Define o canal de cada tipo de log')
        .addStringOption((o) =>
          o
            .setName('tipo')
            .setDescription('Qual log')
            .setRequired(true)
            .addChoices(
              { name: 'Todos os tipos', value: 'todos' },
              ...Object.entries(logs.TIPOS).map(([value, name]) => ({ name, value })),
            ),
        )
        .addChannelOption((o) => o.setName('canal').setDescription('Para onde vai').addChannelTypes(...CANAIS_TEXTO).setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('boas-vindas')
        .setDescription('Define canal e texto de boas-vindas')
        .addChannelOption((o) => o.setName('canal').setDescription('Onde dar boas-vindas').addChannelTypes(...CANAIS_TEXTO).setRequired(true))
        .addStringOption((o) =>
          o.setName('mensagem').setDescription('Pode usar {membro}, {nome}, {servidor} e {numero}').setMaxLength(1000),
        )
        .addBooleanOption((o) => o.setName('despedida').setDescription('Avisar no mesmo canal quando alguém sai? (padrão: sim)')),
    )
    .addSubcommand((s) =>
      s
        .setName('cargo-staff')
        .setDescription('Define qual cargo conta como Staff (@everyone desliga)')
        .addRoleOption((o) => o.setName('cargo').setDescription('Cargo da Staff').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('cargo-adm')
        .setDescription('Define qual cargo conta como Adm (@everyone desliga)')
        .addRoleOption((o) => o.setName('cargo').setDescription('Cargo da Adm').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('autorole')
        .setDescription('Cargo dado automaticamente a quem entra (@everyone desliga)')
        .addRoleOption((o) => o.setName('cargo').setDescription('Cargo de entrada').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('filtro')
        .setDescription('Gerencia palavras proibidas no chat')
        .addStringOption((o) =>
          o
            .setName('acao')
            .setDescription('Adicionar ou remover')
            .setRequired(true)
            .addChoices({ name: 'Adicionar', value: 'adicionar' }, { name: 'Remover', value: 'remover' }),
        )
        .addStringOption((o) => o.setName('palavra').setDescription('A palavra (até 60 letras)').setMaxLength(60).setRequired(true)),
    )
    .addSubcommand((s) => s.setName('regras').setDescription('Escreve o texto que aparece no /regras'))
    .addSubcommand((s) =>
      s
        .setName('sugestoes')
        .setDescription('Define o canal onde caem as sugestões do /sugerir')
        .addChannelOption((o) => o.setName('canal').setDescription('Canal das sugestões').addChannelTypes(...CANAIS_TEXTO).setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('contador')
        .setDescription('Canal de voz que mostra quantos membros há (sem canal = desliga)')
        .addChannelOption((o) => o.setName('canal').setDescription('Canal de voz').addChannelTypes(ChannelType.GuildVoice))
        .addStringOption((o) => o.setName('formato').setDescription('Ex.: "♥ Membros: {total}"').setMaxLength(90)),
    ),

  async execute(interaction) {
    switch (interaction.options.getSubcommand()) {
      case 'ver':
        return ver(interaction);
      case 'canal-logs':
        return canalLogs(interaction);
      case 'boas-vindas':
        return boasVindas(interaction);
      case 'cargo-staff':
        return definirCargo(interaction, cfg.CHAVES.cargoStaff, 'Cargo Staff', false);
      case 'cargo-adm':
        return definirCargo(interaction, cfg.CHAVES.cargoAdm, 'Cargo Adm', false);
      case 'autorole':
        return definirCargo(interaction, cfg.CHAVES.autorole, 'Autorole', true);
      case 'filtro':
        return filtro(interaction);
      case 'regras':
        return regras(interaction);
      case 'sugestoes':
        return sugestoes(interaction);
      case 'contador':
        return contador(interaction);
    }
  },
};
