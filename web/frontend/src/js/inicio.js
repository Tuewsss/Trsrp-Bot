import '../css/fontes.css';
import '../css/papel.css';
import '../css/paginas.css';
import './natal.js'; // tela de abertura de Natal
import { api } from './api.js';
import { conteudo } from './conteudo.js';
import { esc, numero, svg, montarNav, montarRodape, animarEntrada } from './comum.js';
import { iniciarEfeitos } from './efeitos.js';
import { iniciarFoto } from './foto.js';

montarNav('inicio');
montarRodape();

// Textos editáveis (conteudo.js)
document.querySelector('[data-chamada]').textContent = conteudo.chamada;
document.querySelector('[data-legenda]').textContent = conteudo.legendaFoto;
document.querySelectorAll('[data-coracao]').forEach((el) => (el.innerHTML = svg.coracao));
document.querySelectorAll('[data-clipe]').forEach((el) => (el.innerHTML = svg.clipe));
iniciarFoto(); // polaroid do topo: clipe, fitas e recados no verso

// Passarinhos voando atrás do hero
const revoada = document.querySelector('.revoada');
// [x %, y %, largura, giro, quanto anda em x e y (px), duração do voo (s)]
[
  [8, 72, 34, -8, 60, -30, 11], [14, 80, 26, 6, 44, -18, 9], [4, 86, 22, -14, 70, -40, 13],
  [86, 12, 40, 10, -56, 22, 12], [92, 22, 28, -6, -40, 14, 9.5], [78, 6, 24, 18, -64, 30, 14],
].forEach(([x, y, w, r, dx, dy, t], i) => {
  revoada.insertAdjacentHTML(
    'beforeend',
    `<span class="passaro" style="left:${x}%;top:${y}%;--r:${r}deg;--dx:${dx}px;--dy:${dy}px;--t:${t}s;animation-delay:-${i * 1.7}s">${svg.passaro(w)}</span>`,
  );
});

// ----- seção do bot -----
const { bot } = conteudo;
document.querySelector('[data-bot-nome]').textContent = bot.nome;
document.querySelector('[data-bot-texto]').textContent = bot.texto;
document.querySelector('[data-bot-comandos]').innerHTML = bot.comandos
  .map((c, i) => `<li class="etiqueta${i % 2 ? ' clara' : ''}" style="--r:${i % 2 ? 1.5 : -1.5}deg">${esc(c)}</li>`)
  .join('');
document.querySelector('[data-bot-pontos]').innerHTML = bot.pontos
  .map(
    (p, i) => `<li class="bot-ponto cai rasgado"style="--r:${[-1.2, 1, 0.8, -0.9][i % 4]}deg">
      <span class="num">Nº ${String(i + 1).padStart(2, '0')}</span>
      <h3>${esc(p.titulo)}</h3>
      <p>${esc(p.texto)}</p>
    </li>`,
  )
  .join('');

async function carregar() {
  const s = await api.servidor();

  // ----- hero -----
  // *trecho* entre asteriscos ganha um sublinhado feito à mão
  document.querySelector('[data-descricao]').innerHTML = esc(s?.descricao || conteudo.descricao).replace(/\*(.+?)\*/g, '<span class="marca-texto">$1</span>');
  // o canhoto mostra o número do próximo lugar: quem entrar agora será o membro Nº (total + 1)
  if (s?.membros_total) document.querySelector('[data-ingresso-num]').textContent = `Nº ${String(s.membros_total + 1).padStart(6, '0')}`;

  const numeros = [
    [s?.membros_total, 'membros', -2],
    [s?.membros_online, 'online agora', 1.5, 'online'],
    [s?.mensagens_total, 'mensagens', -1],
  ];
  document.querySelector('[data-numeros]').innerHTML = numeros
    .map(
      ([n, rotulo, r, extra = '']) =>
        `<div class="canhoto-num cai ${extra}" style="--r:${r}deg"><strong>${n == null ? '—' : numero(n)}</strong><span>${rotulo}</span></div>`,
    )
    .join('');

  animarEntrada();
  iniciarEfeitos();
}

carregar();
