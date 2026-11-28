// =========================================================
// Neve do fundo
// Flocos de papel (brancos com contorno de tinta) caindo atrás do conteúdo.
// Anda a 12 quadros por segundo, no mesmo "stop motion" do resto do site.
// Liga/desliga em conteudo.js (neve). Não roda com "reduzir movimento".
// =========================================================
import { conteudo } from './conteudo.js';

const QUADROS_POR_SEGUNDO = 12;
const TINTA = 'rgba(28, 27, 26, 0.32)';

export function iniciarNeve() {
  if (!conteudo.neve || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const tela = document.createElement('canvas');
  tela.className = 'neve';
  tela.setAttribute('aria-hidden', 'true');
  document.body.prepend(tela);
  const ctx = tela.getContext('2d');

  let largura = 0;
  let altura = 0;
  const flocos = [];

  const novoFloco = (emQualquerAltura) => ({
    x: Math.random() * largura,
    y: emQualquerAltura ? Math.random() * altura : -12,
    r: 1.4 + Math.random() * 2.4, // raio
    queda: 14 + Math.random() * 20, // px por segundo
    fase: Math.random() * Math.PI * 2,
    giro: Math.random() * Math.PI,
    estrela: Math.random() < 0.3, // alguns são floquinhos de 6 pontas, como gravura
  });

  function medir() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    largura = innerWidth;
    altura = innerHeight;
    tela.width = largura * dpr;
    tela.height = altura * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const quantos = Math.round(Math.min(55, largura / 26));
    while (flocos.length < quantos) flocos.push(novoFloco(true));
    flocos.length = quantos;
  }

  function desenhar(f) {
    ctx.save();
    ctx.translate(f.x, f.y);
    if (f.estrela) {
      ctx.rotate(f.giro);
      ctx.strokeStyle = TINTA;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI) / 3;
        const c = Math.cos(a) * f.r * 1.6;
        const s = Math.sin(a) * f.r * 1.6;
        ctx.moveTo(-c, -s);
        ctx.lineTo(c, s);
      }
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, f.r, 0, Math.PI * 2);
      ctx.fillStyle = '#fffefb';
      ctx.fill();
      ctx.strokeStyle = TINTA;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }
    ctx.restore();
  }

  let ultimo = 0;
  let tempo = 0;
  function quadro(agora) {
    requestAnimationFrame(quadro);
    if (agora - ultimo < 1000 / QUADROS_POR_SEGUNDO) return;
    const dt = Math.min(0.25, (agora - ultimo) / 1000); // volta da aba escondida sem dar salto
    ultimo = agora;
    tempo += dt;

    ctx.clearRect(0, 0, largura, altura);
    flocos.forEach((f, i) => {
      f.y += f.queda * dt;
      f.x += Math.sin(tempo * 0.9 + f.fase) * 6 * dt; // balança de leve
      f.giro += 0.4 * dt;
      if (f.y > altura + 12) flocos[i] = novoFloco(false);
      else desenhar(f);
    });
  }

  medir();
  addEventListener('resize', medir);
  requestAnimationFrame(quadro);
}
