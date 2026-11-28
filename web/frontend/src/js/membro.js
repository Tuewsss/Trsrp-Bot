import '../css/fontes.css';
import '../css/papel.css';
import '../css/paginas.css';
import { api } from './api.js';
import { esc, numero, data, avatar, montarNav, montarRodape } from './comum.js';

montarNav('membros');
montarRodape();

const raiz = document.querySelector('[data-perfil]');
const id = new URLSearchParams(location.search).get('id');

function naoEncontrado() {
  raiz.innerHTML = `<div class="vazio" style="padding: 120px 20px">
    <span class="script">Esse recorte se perdeu…</span>
    O perfil não existe ou é privado.<br><br>
    <a class="botao-papel" href="membros.html">voltar pro álbum</a>
  </div>`;
}

async function carregar() {
  const m = id ? await api.membro(id) : null;
  if (!m) return naoEncontrado();

  document.title = `${m.nome} · TRANSEX RP ♥`;
  const p = m.progresso;
  const pct = Math.round((p.xpNoNivel / p.xpProximo) * 100);

  raiz.innerHTML = `
  <article class="ficha" data-numero="${String(m.posicao).padStart(4, '0')}">
    ${m.staff_cargo ? `<span class="carimbo-cargo">${esc(m.staff_cargo)}</span>` : ''}
    <div>
      <div class="polaroid">
        <span class="fita"></span>
        ${avatar(m)}
      </div>
    </div>

    <div>
      <h1 class="titulo">${esc(m.nome)}</h1>
      ${m.pronomes ? `<p class="pronomes">${esc(m.pronomes)}</p>` : ''}
      <span class="etiqueta clara">@${esc(m.username)}</span>
      ${m.cargo ? `<span class="etiqueta" style="margin-left: 6px">${esc(m.cargo)}</span>` : ''}

      <p class="bio">${m.bio ? esc(m.bio) : '<span style="color: var(--cinza)">Ainda sem bio.</span>'}</p>

      <dl class="campos">
        <div><dt>nível</dt><dd>${m.nivel}</dd></div>
        <div><dt>ranking</dt><dd>#${m.posicao}</dd></div>
        <div><dt>mensagens</dt><dd>${numero(m.mensagens)}</dd></div>
        <div><dt>xp total</dt><dd>${numero(m.xp)}</dd></div>
        <div style="grid-column: span 2"><dt>chegou em</dt><dd>${data(m.entrou_em)}</dd></div>
      </dl>

      <div class="xp">
        <div class="rotulos"><span>rumo ao nível ${m.nivel + 1}</span><span>${numero(p.xpNoNivel)} / ${numero(p.xpProximo)} xp</span></div>
        <div class="barra-xp"><span style="width: 0%" data-pct="${pct}"></span></div>
      </div>
    </div>
    <a class="voltar" href="membros.html">← álbum</a>
  </article>`;

  // anima a barra depois de desenhar
  setTimeout(() => {
    const barra = raiz.querySelector('[data-pct]');
    barra.style.width = `${barra.dataset.pct}%`;
  }, 60);
}

carregar();
