// =========================================================
// Efeitos da página inicial
// 1. Traços "à mão" (rough-notation): círculos, sublinhados e marca-texto
// 2. Recortes que caem aos trancos quando aparecem na tela (GSAP)
// 3. Recortes do topo que se mexem com a rolagem, em degraus (parallax "stop motion")
// =========================================================
import { annotate, annotationGroup } from 'rough-notation';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { natalFim } from './natal.js';

gsap.registerPlugin(ScrollTrigger);

const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TINTA = '#1c1b1a';

// Roda uma vez, quando o elemento aparece na tela
function quandoAparecer(el, fn, margem = '-15% 0px') {
  if (!el) return;
  const obs = new IntersectionObserver(
    ([e]) => {
      if (!e.isIntersecting) return;
      obs.disconnect();
      fn();
    },
    { rootMargin: margem },
  );
  obs.observe(el);
}

// ---------- 1. traços à mão ----------
function riscar(el, opcoes) {
  return el ? annotate(el, { color: TINTA, animate: !reduzido, animationDuration: 700, strokeWidth: 1.5, ...opcoes }) : null;
}

function tracosDoTopo() {
  const grupo = [
    riscar(document.querySelector('.marca-texto'), { type: 'underline', padding: 2, iterations: 2 }),
    riscar(document.querySelector('.canhoto-num.online strong'), { type: 'circle', padding: [6, 14], iterations: 1 }),
  ].filter(Boolean);
  if (grupo.length) annotationGroup(grupo).show();
}

function tracosDoBot() {
  const secao = document.querySelector('#bot');
  quandoAparecer(secao.querySelector('.bot-grade'), () => {
    const grupo = [
      riscar(secao.querySelector('.bot-cartao h3 span'), { type: 'highlight', color: 'rgba(28, 27, 26, 0.13)', iterations: 1, multiline: true }),
      ...[...secao.querySelectorAll('.bot-ponto h3')].map((h) => riscar(h, { type: 'underline', padding: 1, iterations: 1, animationDuration: 450 })),
    ].filter(Boolean);
    // espera os papéis terminarem de cair
    setTimeout(() => annotationGroup(grupo).show(), reduzido ? 0 : 1300);
  });
}

// ---------- 2. recortes caindo (em degraus, como stop motion) ----------
function recortesCaindo() {
  const pecas = gsap.utils.toArray('#bot .recorte[data-cai]');
  if (!pecas.length) return;
  gsap.set(pecas, { opacity: 0 });
  ScrollTrigger.create({
    trigger: '#bot',
    start: 'top 70%',
    once: true,
    onEnter: () =>
      gsap.fromTo(
        pecas,
        { opacity: 0, y: -140, rotation: () => gsap.utils.random(-35, 35) },
        { opacity: 0.82, y: 0, rotation: 0, duration: 0.9, ease: 'steps(7)', stagger: 0.22, delay: 0.6, clearProps: 'transform' },
      ),
  });

  // o pombo do rodapé chega pulando
  const pombo = document.querySelector('.recorte[data-pula]');
  if (pombo) {
    gsap.set(pombo, { opacity: 0 });
    ScrollTrigger.create({
      trigger: '.rodape',
      start: 'top 90%',
      once: true,
      onEnter: () =>
        gsap
          .timeline()
          .set(pombo, { opacity: 0.82, x: 140 })
          .to(pombo, { x: 0, duration: 1.2, ease: 'steps(5)' })
          .to(pombo, { y: -14, duration: 0.12, ease: 'steps(1)', yoyo: true, repeat: 3 }, 0),
    });
  }
}

// ---------- 3. parallax em degraus no topo ----------
function parallaxDoTopo() {
  gsap.utils.toArray('.hero .recorte[data-parallax]').forEach((el) => {
    const forca = Number(el.dataset.parallax) || 1;
    gsap.to(el, {
      y: -120 * forca,
      ease: 'none',
      snap: { y: 10 }, // anda de 10 em 10 px: dá o "tranco" de animação feita quadro a quadro
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });
  });
}

// Chamado depois que os números do topo foram montados
export function iniciarEfeitos() {
  if (!reduzido) {
    recortesCaindo();
    parallaxDoTopo();
  }
  tracosDoBot();
  natalFim.then(() => setTimeout(tracosDoTopo, reduzido ? 0 : 500));
}
