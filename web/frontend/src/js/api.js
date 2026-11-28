// Conversa com o backend. Se ele não responder, devolve null (a página mostra que está fora do ar).
import { conteudo } from './conteudo.js';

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

// API desligada ou sem internet: null, pra página saber que não conseguiu buscar
async function tentar(caminho) {
  try {
    return await pegar(caminho);
  } catch {
    return null;
  }
}

export const api = {
  // guardado: a página e o rodapé pedem ao mesmo tempo, mas só vai 1 requisição
  servidor: () => (cacheServidor ??= tentar('/servidor')),
  staff: () => tentar('/staff'),
  ranking: (limite = 5) => tentar(`/ranking?limite=${limite}`),
  membros: (busca = '', ordem = 'nivel') => tentar(`/membros?busca=${encodeURIComponent(busca)}&ordem=${ordem}`),
  membro: (id) => tentar(`/membros/${encodeURIComponent(id)}`),
};
