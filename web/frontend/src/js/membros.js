import '../css/fontes.css';
import '../css/papel.css';
import '../css/paginas.css';
import { api } from './api.js';
import { esc, giro, avatar, montarNav, montarRodape, animarEntrada } from './comum.js';

montarNav('membros');
montarRodape();

const grade = document.querySelector('[data-grade]');
const campoBusca = document.querySelector('[data-busca]');
const botoesOrdem = document.querySelectorAll('[data-ordem]');
let ordem = 'nivel';

function cartao(m) {
  const r = giro(m.user_id);
  return `<a class="cartao-membro cai" href="membro.html?id=${encodeURIComponent(m.user_id)}">
    <div class="polaroid" style="--r:${r}deg">
      ${avatar(m)}
      <span class="nome">${esc(m.nome)}</span>
      <span class="meta"><span>${esc(m.pronomes || '')}</span><span>nv ${m.nivel}</span></span>
    </div>
  </a>`;
}

async function carregar() {
  const busca = campoBusca.value.trim();
  const lista = await api.membros(busca, ordem);
  if (!lista) {
    grade.innerHTML = `<div class="vazio" style="grid-column: 1 / -1">
         <span class="script">O álbum está fechado agora…</span>
         Não deu pra buscar os perfis. Tente de novo daqui a pouco.
       </div>`;
    return;
  }
  grade.innerHTML = lista.length
    ? lista.map(cartao).join('')
    : `<div class="vazio" style="grid-column: 1 / -1">
         <span class="script">${busca ? 'Ninguém com esse nome…' : 'O álbum ainda está vazio…'}</span>
         ${busca ? 'Tente outra busca.' : 'Seja a primeira pessoa: use /perfil site no Discord.'}
       </div>`;
  animarEntrada(grade);
}

// Espera a pessoa parar de digitar antes de buscar
let espera;
campoBusca.addEventListener('input', () => {
  clearTimeout(espera);
  espera = setTimeout(carregar, 250);
});

botoesOrdem.forEach((b) =>
  b.addEventListener('click', () => {
    ordem = b.dataset.ordem;
    botoesOrdem.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    carregar();
  }),
);

carregar();
