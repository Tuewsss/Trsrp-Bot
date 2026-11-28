// Conversa com o backend. Se ele não responder, usa os dados de exemplo.
import { conteudo } from './conteudo.js';
import * as exemplos from './exemplos.js';

let cacheServidor;

async function pegar(caminho) {
  const controle = new AbortController();
  const tempo = setTimeout(() => controle.abort(), 3000);
  try {
    const res = await fetch(`${conteudo.apiUrl}${caminho}`, { signal: controle.signal });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(tempo);
  }
}

// Tenta a API; se falhar (desligada, sem internet), cai no exemplo
async function comReserva(caminho, reserva) {
  try {
    return await pegar(caminho);
  } catch {
    return reserva();
  }
}

const ordenar = (lista, ordem) =>
  [...lista].sort((a, b) => (ordem === 'nome' ? a.nome.localeCompare(b.nome) : b.xp - a.xp));

export const api = {
  // guardado: a página e o rodapé pedem ao mesmo tempo, mas só vai 1 requisição
  servidor: () => (cacheServidor ??= comReserva('/servidor', () => exemplos.servidor)),
  staff: () => comReserva('/staff', () => exemplos.staff),
  ranking: (limite = 5) => comReserva(`/ranking?limite=${limite}`, () => ordenar(exemplos.membros, 'xp').slice(0, limite)),
  membros: (busca = '', ordem = 'nivel') =>
    comReserva(`/membros?busca=${encodeURIComponent(busca)}&ordem=${ordem}`, () =>
      ordenar(exemplos.membros.filter((m) => m.nome.toLowerCase().includes(busca.toLowerCase())), ordem),
    ),
  membro: (id) =>
    comReserva(`/membros/${encodeURIComponent(id)}`, () => {
      const lista = ordenar(exemplos.membros, 'xp');
      const i = lista.findIndex((m) => m.user_id === id);
      return i < 0 ? null : { ...lista[i], posicao: i + 1 };
    }),
};
