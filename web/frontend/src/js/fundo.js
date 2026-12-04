// =========================================================
// Neve do fundo
// Três camadas de profundidade (longe, meio, perto) + alguns cristais
// desenhados como gravura (tinta sobre papel). Cada tipo de floco é
// pré-desenhado uma vez num canvas pequeno (sprite) e só copiado a cada
// quadro, então fica nítido em telas retina e leve para o processador.
// Vento com rajadas lentas, balanço próprio de cada floco, profundidade
// ao rolar a página e o mouse afasta os flocos de leve.
// Anda em poucos quadros por segundo ("stop motion"), como o resto do site.
// Liga/desliga em conteudo.js (neve). Não roda com "reduzir movimento".
// =========================================================
import { conteudo } from './conteudo.js';

const TINTA = 'rgba(28, 27, 26, 0.62)';
const SOMBRA = 'rgba(40, 36, 32, 0.42)';

// r = raio (px), queda = px/s, vento = quanto o vento leva, alfa, rolagem = parallax
const CAMADAS = {
  longe: { parte: 0.48, r: [1, 1.8], queda: [10, 18], vento: 0.35, alfa: [0.55, 0.8], balanco: [2, 5], rolagem: 0.15, suave: 0.6 },
  meio: { parte: 0.32, r: [2, 3.4], queda: [20, 32], vento: 0.7, alfa: [0.85, 1], balanco: [5, 10], rolagem: 0.35, suave: 0.4 },
  perto: { parte: 0.08, r: [4.5, 7.5], queda: [36, 56], vento: 1, alfa: [0.6, 0.85], balanco: [10, 18], rolagem: 0.6, suave: 1 },
  cristal: { parte: 0.12, r: [7, 12], queda: [16, 26], vento: 0.8, alfa: [0.9, 1], balanco: [8, 14], rolagem: 0.4, suave: 0 },
};
const ORDEM = ['longe', 'meio', 'cristal', 'perto'];

// "stop motion": a neve só é redesenhada QPS vezes por segundo (igual ao resto
// do site) e cada floco treme um pouquinho a cada quadro, como papel recortado
const QPS = 8;
const TREMOR = 0.6; // px

const entre = ([a, b]) => a + Math.random() * (b - a);

export function iniciarNeve() {
  if (!conteudo.neve || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const tela = document.createElement('canvas');
  tela.className = 'neve';
  tela.setAttribute('aria-hidden', 'true');
  document.body.prepend(tela);
  const ctx = tela.getContext('2d');

  let largura = 0;
  let altura = 0;
  let dpr = 1;
  let flocos = [];
  const sprites = new Map();

  // ---------- sprites ----------
  function novaTela(lado) {
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(lado * dpr);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    return [c, g];
  }

  // floco macio: miolo branco que se desfaz, com sombra leve para aparecer no papel claro
  function spriteMacio(r, suave) {
    const chave = `m${r.toFixed(1)}-${suave}-${dpr}`;
    if (sprites.has(chave)) return sprites.get(chave);
    const lado = r * 6;
    const [c, g] = novaTela(lado);
    const m = lado / 2;
    g.shadowColor = SOMBRA;
    g.shadowBlur = r * 1.2;
    g.shadowOffsetY = r * 0.35;
    const grad = g.createRadialGradient(m, m, 0, m, m, r);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.55 + (1 - suave) * 0.3, 'rgba(255,254,251,0.95)');
    grad.addColorStop(1, 'rgba(255,254,251,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(m, m, r, 0, Math.PI * 2);
    g.fill();
    const s = { img: c, lado };
    sprites.set(chave, s);
    return s;
  }

  // cristal de seis braços com galhos, como ilustração de gravura
  function spriteCristal(r) {
    const lado = r * 2 + 6;
    const [c, g] = novaTela(lado);
    const m = lado / 2;
    const galhos = [0.38, 0.62, 0.82].map((t, i) => ({ t, l: r * (0.36 - i * 0.09) * (0.75 + Math.random() * 0.5) }));
    const ponta = Math.random() < 0.5;

    const tracar = () => {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const ux = Math.cos(a);
        const uy = Math.sin(a);
        g.moveTo(m, m);
        g.lineTo(m + ux * r, m + uy * r);
        galhos.forEach(({ t, l }) => {
          const bx = m + ux * r * t;
          const by = m + uy * r * t;
          for (const lado of [-1, 1]) {
            const b = a + lado * (Math.PI / 3);
            g.moveTo(bx, by);
            g.lineTo(bx + Math.cos(b) * l, by + Math.sin(b) * l);
          }
        });
        if (ponta) {
          // pequeno losango na ponta do braço
          const px = m + ux * r * 0.92;
          const py = m + uy * r * 0.92;
          g.moveTo(px - uy * r * 0.07, py + ux * r * 0.07);
          g.lineTo(m + ux * r, m + uy * r);
          g.lineTo(px + uy * r * 0.07, py - ux * r * 0.07);
        }
      }
      // hexágono do centro
      for (let i = 0; i <= 6; i++) {
        const a = (i * Math.PI) / 3 + Math.PI / 6;
        const x = m + Math.cos(a) * r * 0.16;
        const y = m + Math.sin(a) * r * 0.16;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
    };

    g.lineCap = 'round';
    g.lineJoin = 'round';
    // corpo branco do papel por baixo, com sombra
    g.shadowColor = SOMBRA;
    g.shadowBlur = 2;
    g.shadowOffsetY = 1;
    g.strokeStyle = '#fffefb';
    g.lineWidth = Math.max(1.6, r * 0.22);
    tracar();
    g.stroke();
    // traço de tinta por cima
    g.shadowColor = 'transparent';
    g.strokeStyle = TINTA;
    g.lineWidth = 0.9;
    tracar();
    g.stroke();
    return { img: c, lado };
  }

  // ---------- flocos ----------
  function novoFloco(tipo, emQualquerAltura) {
    const cfg = CAMADAS[tipo];
    const r = entre(cfg.r);
    const f = {
      tipo,
      cfg,
      r,
      x: Math.random() * largura,
      y: emQualquerAltura ? Math.random() * altura : -r * 4 - Math.random() * 40,
      queda: entre(cfg.queda),
      alfa: entre(cfg.alfa),
      amp: entre(cfg.balanco),
      freq: 0.4 + Math.random() * 0.8,
      fase: Math.random() * Math.PI * 2,
      giro: Math.random() * Math.PI * 2,
      girar: (Math.random() - 0.5) * 0.8,
      virar: 0.3 + Math.random() * 0.6, // cristais "tombam" no ar
      empurrao: 0,
      empurraoY: 0,
    };
    f.sprite = tipo === 'cristal' ? spriteCristal(r) : spriteMacio(Math.round(r * 2) / 2, cfg.suave);
    return f;
  }

  function medir() {
    const novoDpr = Math.min(devicePixelRatio || 1, 2);
    const mudouDpr = novoDpr !== dpr;
    dpr = novoDpr;
    largura = innerWidth;
    altura = innerHeight;
    tela.width = Math.round(largura * dpr);
    tela.height = Math.round(altura * dpr);

    if (mudouDpr) {
      sprites.clear();
      flocos = [];
    }
    const total = Math.round(Math.max(30, Math.min(150, (largura * altura) / 10500)));
    const novos = [];
    ORDEM.forEach((tipo) => {
      const quantos = Math.max(tipo === 'perto' ? 2 : 3, Math.round(total * CAMADAS[tipo].parte));
      const atuais = flocos.filter((f) => f.tipo === tipo).slice(0, quantos);
      atuais.forEach((f) => {
        if (f.x > largura) f.x = Math.random() * largura;
      });
      while (atuais.length < quantos) atuais.push(novoFloco(tipo, true));
      novos.push(...atuais);
    });
    flocos = novos; // já na ordem de profundidade
  }

  // ---------- vento, mouse e rolagem ----------
  const vento = (t) => Math.sin(t * 0.11) * 14 + Math.sin(t * 0.047 + 1.3) * 20 + Math.sin(t * 0.29 + 0.4) * 5 + 6;

  let mouseX = -1e4;
  let mouseY = -1e4;
  addEventListener('pointermove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  }, { passive: true });
  document.addEventListener('pointerleave', () => {
    mouseX = mouseY = -1e4;
  });

  let rolagemAnterior = scrollY;
  let rolou = 0;
  addEventListener('scroll', () => {
    rolou += scrollY - rolagemAnterior;
    rolagemAnterior = scrollY;
  }, { passive: true });

  // ---------- laço ----------
  const intervalo = 1000 / QPS;
  let ultimo = performance.now();
  let tempo = 0;
  // A rolagem é aplicada em TODO quadro da tela (a neve acompanha a página sem
  // atraso); só a queda, o vento e o tremor andam em stop motion (QPS).
  function quadro(agora) {
    requestAnimationFrame(quadro);
    const passo = agora - ultimo >= intervalo - 2;
    if (!passo && rolou === 0) return; // nada mudou: mantém o quadro atual

    const deslocamento = rolou;
    rolou = 0;
    if (deslocamento) rolar(deslocamento);
    if (passo) {
      const dt = Math.min(0.25, (agora - ultimo) / 1000); // volta da aba escondida sem dar salto
      ultimo = agora;
      tempo += dt;
      mover(dt);
    }
    desenhar();
  }

  function rolar(deslocamento) {
    for (const f of flocos) {
      f.y -= deslocamento * f.cfg.rolagem;
      const margem = f.sprite.lado;
      if (f.y < -margem * 3) f.y += altura + margem * 3; // rolou pra baixo rápido
      else if (f.y > altura + margem * 3) f.y -= altura + margem * 3; // rolou pra cima rápido
    }
  }

  function mover(dt) {
    const v = vento(tempo);
    for (let i = 0; i < flocos.length; i++) {
      let f = flocos[i];
      const { cfg } = f;

      // mouse empurra de leve (mais forte nos flocos de perto)
      const dx = f.x - mouseX;
      const dy = f.y - mouseY;
      const d2 = dx * dx + dy * dy;
      if (d2 < 110 * 110) {
        const d = Math.sqrt(d2) || 1;
        const forca = (1 - d / 110) * 260 * cfg.vento;
        f.empurrao += (dx / d) * forca * dt;
        f.empurraoY += (dy / d) * forca * dt * 0.5;
      }
      const atrito = Math.exp(-2.2 * dt);
      f.empurrao *= atrito;
      f.empurraoY *= atrito;

      const balanco = Math.cos(tempo * f.freq + f.fase) * f.amp;
      f.x += (v * cfg.vento + balanco + f.empurrao) * dt;
      f.y += (f.queda + f.empurraoY) * dt;
      f.giro += f.girar * dt;

      const margem = f.sprite.lado;
      if (f.x < -margem) f.x += largura + margem * 2;
      else if (f.x > largura + margem) f.x -= largura + margem * 2;
      if (f.y > altura + margem) f = flocos[i] = novoFloco(f.tipo, false);

      // tremor sorteado uma vez por quadro de stop motion (não treme ao rolar)
      f.tx = (Math.random() - 0.5) * 2 * TREMOR;
      f.ty = (Math.random() - 0.5) * 2 * TREMOR;
      f.tg = (Math.random() - 0.5) * 0.08;
    }
  }

  function desenhar() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, tela.width, tela.height);
    for (const f of flocos) {
      const { img, lado } = f.sprite;
      const px = (f.x + (f.tx || 0)) * dpr;
      const py = (f.y + (f.ty || 0)) * dpr;
      ctx.globalAlpha = f.alfa;
      if (f.tipo === 'cristal') {
        const giro = f.giro + (f.tg || 0);
        const c = Math.cos(giro);
        const s = Math.sin(giro);
        const vira = 0.35 + 0.65 * Math.abs(Math.cos(tempo * f.virar + f.fase));
        ctx.setTransform(c * dpr * vira, s * dpr * vira, -s * dpr, c * dpr, px, py);
      } else {
        ctx.setTransform(dpr, 0, 0, dpr, px, py);
      }
      ctx.drawImage(img, -lado / 2, -lado / 2, lado, lado);
    }
    ctx.globalAlpha = 1;
  }

  let espera;
  medir();
  addEventListener('resize', () => {
    clearTimeout(espera);
    espera = setTimeout(medir, 120);
  });
  requestAnimationFrame(quadro);
}
