// =========================================================
// Polaroid do topo com recado no verso
// 1. O clipe e as duas fitas podem ser arrastados (ou clicados) para fora
// 2. Sem nada prendendo, a foto fica solta e dá pra virar
// 3. No verso, os recados aparecem como se estivessem sendo escritos
// Textos em conteudo.js (recados)
// =========================================================
import { gsap } from 'gsap';
import { Draggable } from 'gsap/Draggable';
import { conteudo } from './conteudo.js';
import { esc } from './comum.js';

gsap.registerPlugin(Draggable);

const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DISTANCIA_PARA_SOLTAR = 45; // px arrastados até a peça sair de vez

const DICAS = {
  inicio: 'psiu… tem recado atrás. puxe o clipe e as fitas',
  falta: (n) => (n === 1 ? 'falta só mais uma…' : `faltam ${n}…`),
  solta: 'solta! clique na foto para virar',
  virada: 'clique na foto para desvirar',
};

function montarVerso(fig) {
  const r = conteudo.recados;
  fig.querySelector('[data-recados-titulo]').innerHTML = `<span class="tinta">${esc(r.titulo)}</span>`;
  fig.querySelector('[data-recados]').innerHTML = r.lista
    .map(([nome, texto]) => `<li><span class="tinta">Para <span class="nome">${esc(nome)}</span>, ${esc(texto)}</span></li>`)
    .join('');
  fig.querySelector('[data-recados-assinatura]').innerHTML = `<span class="tinta">${esc(r.assinatura)}</span>`;
  fig.querySelector('[data-recados-carimbo]').textContent = r.carimbo;
}

export function iniciarFoto() {
  const fig = document.querySelector('[data-foto]');
  if (!fig) return;
  const virar = fig.querySelector('.foto-virar');
  const frente = fig.querySelector('.foto-frente');
  const verso = fig.querySelector('.foto-verso');
  const dica = fig.querySelector('[data-foto-dica]');
  const pecas = [...fig.querySelectorAll('.peca')];

  montarVerso(fig);
  gsap.set(virar, { rotation: -3, rotationY: 0, transformPerspective: 1600 });

  let presas = pecas.length;
  let virada = false;
  let escrito = false;

  function mostrarDica(texto, comBotao = false) {
    dica.innerHTML = esc(texto) + (comBotao ? ' · <button type="button" class="foto-prender">prender de novo</button>' : '');
  }
  mostrarDica(DICAS.inicio);

  // ---------- 1. peças ----------
  const giroOriginal = new Map(pecas.map((p) => [p, gsap.getProperty(p, 'rotation')]));
  const arrastos = new Map();

  function soltar(p, dx, dy, peloTeclado = false) {
    if (p.dataset.solta) return;
    p.dataset.solta = '1';
    arrastos.get(p)?.disable();
    gsap.killTweensOf(p); // corta a volta do onRelease quando foi só um clique

    // a fita deixa uma marquinha de cola no lugar
    if (p.classList.contains('fita')) {
      const marca = document.createElement('span');
      marca.className = p.className.replace('peca', '').trim() + ' residuo';
      marca.setAttribute('aria-hidden', 'true');
      p.before(marca);
      if (!reduzido) gsap.from(marca, { opacity: 0, duration: 0.4, clearProps: 'opacity' });
    }

    const sumir = () => gsap.set(p, { display: 'none' });
    if (reduzido) {
      gsap.to(p, { opacity: 0, duration: 0.2, onComplete: sumir });
    } else {
      // sai na direção em que foi puxada, depois cai girando
      const ang = dx || dy ? Math.atan2(dy, dx) : -Math.PI / 2;
      gsap
        .timeline({ onComplete: sumir })
        .to(p, { x: `+=${Math.cos(ang) * 110}`, y: `+=${Math.sin(ang) * 110}`, rotation: `+=${gsap.utils.random(-70, 70)}`, scale: 1, skewX: 0, duration: 0.3, ease: 'power2.out' })
        .to(p, { y: '+=520', rotation: `+=${gsap.utils.random(-160, 160)}`, opacity: 0, duration: 0.9, ease: 'power2.in' });
    }

    presas -= 1;
    if (presas > 0) {
      mostrarDica(DICAS.falta(presas));
      if (peloTeclado) pecas.find((q) => !q.dataset.solta)?.focus();
    } else {
      liberarFoto(peloTeclado);
    }
  }

  pecas.forEach((p) => {
    const [arrasto] = Draggable.create(p, {
      type: 'x,y',
      minimumMovement: 4,
      zIndexBoost: false,
      onPress(e) {
        // a fita "descola" pelo lado que foi agarrado
        if (reduzido) return;
        const caixa = p.getBoundingClientRect();
        const lado = e.clientX < caixa.left + caixa.width / 2 ? 1 : -1;
        gsap.to(p, { scale: p.classList.contains('fita') ? 1.06 : 1.1, skewX: p.classList.contains('fita') ? lado * 10 : 0, duration: 0.15 });
      },
      onRelease() {
        if (Math.hypot(this.x, this.y) > DISTANCIA_PARA_SOLTAR) soltar(p, this.x, this.y);
        else gsap.to(p, { x: 0, y: 0, scale: 1, skewX: 0, duration: 0.35, ease: 'back.out(2.5)' });
      },
      onClick() {
        soltar(p, 0, -1);
      },
    });
    arrastos.set(p, arrasto);
    p.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      soltar(p, 0, -1, true);
    });
  });

  // ---------- 2. foto solta ----------
  function liberarFoto(peloTeclado) {
    fig.classList.add('solta');
    virar.setAttribute('role', 'button');
    virar.setAttribute('tabindex', '0');
    virar.setAttribute('aria-label', 'Virar a foto e ler os recados');
    mostrarDica(DICAS.solta, true);
    if (!reduzido) gsap.to(virar, { y: -8, duration: 0.5, ease: 'back.out(3)' });
    if (peloTeclado) virar.focus();
  }

  function alternar() {
    if (!fig.classList.contains('solta')) {
      // ainda presa: as peças dão uma tremidinha pra mostrar o que puxar
      const restantes = pecas.filter((p) => !p.dataset.solta);
      if (!reduzido) gsap.to(restantes, { keyframes: { x: [-3, 3, -2, 0] }, duration: 0.3, stagger: 0.06 });
      return;
    }
    virada = !virada;
    fig.classList.toggle('virada', virada);
    verso.setAttribute('aria-hidden', String(!virada));
    frente.setAttribute('aria-hidden', String(virada));
    virar.setAttribute('aria-label', virada ? 'Desvirar a foto' : 'Virar a foto e ler os recados');
    mostrarDica(virada ? DICAS.virada : DICAS.solta, true);

    const aoTerminar = () => virada && !escrito && escrever();
    if (reduzido) {
      gsap.set(virar, { rotationY: virada ? 180 : 0 });
      aoTerminar();
      return;
    }
    gsap.killTweensOf(virar, 'rotationY,scale');
    gsap
      .timeline({ onComplete: aoTerminar })
      .to(virar, { rotationY: virada ? 180 : 0, duration: 0.95, ease: 'power3.inOut' }, 0)
      .to(virar, { scale: 1.05, duration: 0.47, ease: 'power2.out', yoyo: true, repeat: 1 }, 0);
  }

  virar.addEventListener('click', alternar);
  virar.addEventListener('keydown', (e) => {
    if (e.target !== virar || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    alternar();
  });

  // ---------- 3. recados escritos à mão ----------
  function escrever() {
    escrito = true;
    if (reduzido) {
      verso.classList.add('escrito');
      verso.querySelectorAll('.nome').forEach((n) => n.classList.add('riscado'));
      return;
    }
    const tl = gsap.timeline();
    verso.querySelectorAll('.tinta').forEach((t) => {
      const nome = t.querySelector('.nome');
      tl.fromTo(t, { clipPath: 'inset(-0.6em 100% -0.6em -0.6em)' }, {
        clipPath: 'inset(-0.6em 0% -0.6em -0.6em)',
        duration: Math.min(1.6, 0.25 + t.textContent.length * 0.035), // mais texto, mais tempo de caneta
        ease: 'none',
        onComplete: () => (t.style.clipPath = 'none'), // solta o recorte para não cortar o fim da letra
      });
      if (nome) tl.add(() => nome.classList.add('riscado'), '-=0.2');
    });
  }

  // ---------- prender de novo ----------
  function prender() {
    const recolocar = () => {
      fig.classList.remove('solta');
      virar.removeAttribute('role');
      virar.removeAttribute('tabindex');
      virar.removeAttribute('aria-label');
      fig.querySelectorAll('.residuo').forEach((m) => m.remove());
      gsap.to(virar, { y: 0, duration: reduzido ? 0 : 0.3 });
      pecas.forEach((p, i) => {
        delete p.dataset.solta;
        gsap.set(p, { display: '' });
        const volta = { x: 0, y: 0, rotation: giroOriginal.get(p), scale: 1, skewX: 0, opacity: 1 };
        if (reduzido) gsap.set(p, volta);
        else gsap.fromTo(p, { x: 0, y: -160, opacity: 0, rotation: giroOriginal.get(p) + 40 }, { ...volta, duration: 0.6, ease: 'steps(6)', delay: 0.15 * i });
        arrastos.get(p).enable();
      });
      presas = pecas.length;
      mostrarDica(DICAS.inicio);
    };
    if (virada) {
      alternar();
      setTimeout(recolocar, reduzido ? 0 : 950);
    } else recolocar();
  }

  dica.addEventListener('click', (e) => {
    if (e.target.closest('.foto-prender')) prender();
  });
}
