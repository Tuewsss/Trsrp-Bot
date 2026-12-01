// Canal de voz com o nome "Membros: 123". O Discord só deixa renomear 2 vezes a cada 10 min,
// então as mudanças são juntadas e aplicadas no máximo a cada 5 minutos.
const cfg = require('./configuracoes');

const INTERVALO_MS = 5 * 60_000;
let ultimaTroca = 0;
let agendado = null;

async function aplicar(guild) {
  agendado = null;
  const c = cfg.get(cfg.CHAVES.contador);
  if (!c) return;
  const canal = guild.channels.cache.get(c.canal);
  if (!canal) return;
  const nome = c.formato.replaceAll('{total}', String(guild.memberCount)).slice(0, 100);
  if (canal.name === nome) return;
  ultimaTroca = Date.now();
  await canal.setName(nome, 'Contador de membros').catch((e) => console.error('Contador:', e.message));
}

// agora = true troca já (usado pelo /config contador)
async function atualizarContador(guild, agora = false) {
  if (agora) return aplicar(guild);
  if (agendado) return;
  const espera = Math.max(0, ultimaTroca + INTERVALO_MS - Date.now());
  agendado = setTimeout(() => aplicar(guild), espera);
}

module.exports = { atualizarContador };
