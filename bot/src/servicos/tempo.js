// Durações escritas como "10m", "2h", "1d", "1h30m", "2 semanas"
const UNIDADES = {
  s: 1000,
  seg: 1000,
  m: 60_000,
  min: 60_000,
  h: 3_600_000,
  d: 86_400_000,
  dia: 86_400_000,
  dias: 86_400_000,
  sem: 604_800_000,
  semana: 604_800_000,
  semanas: 604_800_000,
  w: 604_800_000,
};

// Devolve milissegundos ou null se não entendeu
function lerDuracao(texto) {
  const limpo = String(texto ?? '').toLowerCase().replace(/\s+/g, '');
  if (!limpo) return null;
  const partes = [...limpo.matchAll(/(\d+)([a-z]+)/g)];
  // Tudo precisa ter sido entendido (nada sobrando)
  if (!partes.length || partes.map((p) => p[0]).join('') !== limpo) return null;
  let total = 0;
  for (const [, n, u] of partes) {
    if (!UNIDADES[u]) return null;
    total += Number(n) * UNIDADES[u];
  }
  return total > 0 ? total : null;
}

function formatarDuracao(ms) {
  const partes = [];
  const add = (valor, sing, plur) => valor && partes.push(`${valor} ${valor === 1 ? sing : plur}`);
  let resto = Math.round(ms / 1000);
  add(Math.floor(resto / 86400), 'dia', 'dias');
  resto %= 86400;
  add(Math.floor(resto / 3600), 'hora', 'horas');
  resto %= 3600;
  add(Math.floor(resto / 60), 'minuto', 'minutos');
  add(resto % 60, 'segundo', 'segundos');
  return partes.slice(0, 2).join(' e ') || '0 segundos';
}

module.exports = { lerDuracao, formatarDuracao };
