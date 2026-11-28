// Peças usadas em todas as páginas: menu, rodapé, avatar, desenhos em SVG...
import { conteudo } from './conteudo.js';
import { iniciarNeve } from './fundo.js';

// SEMPRE use isso antes de colocar texto de usuário (bio, nome) no HTML.
// Impede que alguém escreva <script> na bio e rode código no site.
export const esc = (texto = '') =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const numero = (n) => new Intl.NumberFormat('pt-BR').format(n ?? 0);
export const data = (iso) => (iso ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium' }).format(new Date(iso)) : '—');

// Rotação "aleatória" mas sempre igual pra mesma pessoa (não fica pulando a cada visita)
export function giro(semente, max = 4) {
  let h = 0;
  for (const c of String(semente)) h = (h * 31 + c.charCodeAt(0)) | 0;
  return ((Math.abs(h) % (max * 20)) / 10 - max).toFixed(1);
}

// ---------- desenhos ----------

export const svg = {
  coracao: `<svg class="coracao" viewBox="0 0 24 22" aria-hidden="true"><path fill="currentColor" d="M12 21.6 2.3 12A6.3 6.3 0 0 1 12 3.9a6.3 6.3 0 0 1 9.7 8.1Z"/></svg>`,
  clipe: `<svg class="clipe" viewBox="0 0 26 72" aria-hidden="true"><path d="M8 20v34a5 5 0 0 0 10 0V12a8 8 0 0 0-16 0v44a11 11 0 0 0 22 0V22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  passaro: (w = 42) =>
    `<svg width="${w}" viewBox="0 0 42 18" aria-hidden="true"><path fill="currentColor" d="M1 11C7 3 14 3 21 10c7-7 14-7 20 1-6-4-13-3-20 5C14 8 7 7 1 11Z"/></svg>`,
};

// ---------- avatar com cara de foto de jornal ----------

function avatarReserva(nome) {
  const letra = encodeURIComponent((nome || '?').trim().charAt(0).toUpperCase());
  return (
    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'>" +
    "<defs><radialGradient id='g' cx='.35' cy='.3' r='.9'><stop offset='0' stop-color='%23d9d5cd'/><stop offset='1' stop-color='%23807c76'/></radialGradient></defs>" +
    "<rect width='100' height='100' fill='url(%23g)'/>" +
    `<text x='50' y='67' font-family='Playfair Display,Georgia,serif' font-weight='900' font-size='52' text-anchor='middle' fill='%231c1b1a'>${letra}</text></svg>`
  );
}

export function avatar(m, classe = '') {
  const src = m.avatar_url || avatarReserva(m.nome);
  return `<div class="impresso ${classe}"><img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer"></div>`;
}

// ---------- papel rasgado ----------
// Filtro SVG usado em `filter: url(#rasgo)` (papel.css):
// 1. ondula a borda (rasgo grande) e depois a deixa serrilhada (fibras)
// 2. por baixo, uma franja branca um pouco maior: o miolo do papel que aparece quando ele é rasgado
const filtroRasgo = `<filter id="rasgo" x="-6%" y="-12%" width="112%" height="124%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="4" result="onda"/>
  <feDisplacementMap in="SourceGraphic" in2="onda" scale="11" xChannelSelector="R" yChannelSelector="G" result="miolo"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="9" result="fiapo"/>
  <feDisplacementMap in="miolo" in2="fiapo" scale="5" xChannelSelector="R" yChannelSelector="G" result="serrilha"/>
  <feMorphology in="serrilha" operator="dilate" radius="1.6" result="franja"/>
  <feFlood flood-color="#fffefb"/>
  <feComposite in2="franja" operator="in" result="branco"/>
  <feMerge><feMergeNode in="branco"/><feMergeNode in="serrilha"/></feMerge>
</filter>`;

// ---------- menu e rodapé ----------

export function montarNav(atual) {
  const links = [
    ['index.html', 'Início', 'inicio'],
    ['index.html#bot', 'O bot', 'bot'],
    ['membros.html', 'Membros', 'membros'],
  ];
  // Filtros SVG do efeito "stop motion" (o traço treme trocando de filtro a cada quadro)
  const filtro = (id, freq, forca, semente) =>
    `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" seed="${semente}"/><feDisplacementMap in="SourceGraphic" scale="${forca}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  document.body.insertAdjacentHTML(
    'afterbegin',
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${[1, 2, 3]
      .map((n) => filtro(`ferve-${n}`, 0.06, 2.5, n * 7) + filtro(`mancha-${n}`, 0.012, 34, n * 13))
      .join('')}${filtroRasgo}</defs></svg>`,
  );
  iniciarNeve(); // neve do fundo (fundo.js), em todas as páginas

  document.body.insertAdjacentHTML(
    'afterbegin',
    `<nav class="nav"><div class="container">
      <a class="marca" href="index.html">TRANSEX <span class="script">rp</span></a>
      <ul>${links
        .map(([href, nome, id]) => `<li><a href="${href}"${id === atual ? ' aria-current="page"' : ''}>${nome}</a></li>`)
        .join('')}</ul>
    </div></nav>`,
  );
}

export function montarRodape() {
  const ano = new Date().getFullYear();
  document.body.insertAdjacentHTML(
    'beforeend',
    `<footer class="rodape">
      <img class="recorte" data-pula src="/recortes/pombo.png" alt="" style="--w: 96px; right: 24%; top: -74px; --r: 0deg" />
      <div class="container rodape-grade">
        <div class="rodape-marca">
          <a class="titulo" href="index.html">TRANSEX <span class="script">rp</span></a>
          <span class="script assinatura">feito à mão, com carinho</span>
          <p>${esc(conteudo.chamada)}</p>
        </div>

        <nav class="rodape-links" aria-label="Rodapé">
          <span class="chamada">navegar</span>
          <a href="index.html">Início</a>
          <a href="index.html#bot">O bot</a>
          <a href="membros.html">Membros</a>
        </nav>

        <div class="rodape-links">
          <span class="chamada">servidor</span>
          <span class="rodape-privado">Privado, só com convite</span>
          <a href="#" data-topo>Voltar ao topo ↑</a>
        </div>

        <div class="selo-postal" aria-hidden="true">
          <div class="selo-miolo">
            <img src="/logo-natal.png" alt="" loading="lazy" />
            <span>TRANSEX RP</span>
            <strong>${ano}</strong>
          </div>
        </div>
      </div>

      <div class="container rodape-base">
        <span>© ${ano} · TRANSEX RP</span>
      </div>
    </footer>`,
  );
  document.querySelector('[data-topo]').addEventListener('click', (e) => {
    e.preventDefault();
    scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// Papéis "caem" na mesa quando aparecem na tela
export function animarEntrada(raiz = document) {
  const itens = raiz.querySelectorAll('.cai:not(.visivel)');
  if (!('IntersectionObserver' in window)) return itens.forEach((el) => el.classList.add('visivel'));
  const obs = new IntersectionObserver(
    (entradas) =>
      entradas.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('visivel');
        obs.unobserve(e.target);
      }),
    { threshold: 0.12 },
  );
  itens.forEach((el, i) => {
    el.style.transitionDelay = `${Math.min(i % 8, 7) * 60}ms`;
    obs.observe(el);
  });
}
