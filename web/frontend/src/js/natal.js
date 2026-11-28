// =========================================================
// Tela de abertura de Natal: logo + "Feliz Natal" + mensagem digitada.
// Aparece 1 vez por sessão (ao fechar a aba, volta a aparecer).
// Clicar em qualquer lugar ou apertar Esc/Enter pula.
// =========================================================
import '../css/natal.css';
import { conteudo } from './conteudo.js';
import { esc } from './comum.js';

const CHAVE = 'natal-2026-visto';
const tela = document.getElementById('carta-natal');

// Resolve quando a tela sai (ou na hora, se ela não aparecer): outros efeitos esperam por isso
let avisarFim;
export const natalFim = new Promise((r) => (avisarFim = r));

if (tela && !sessionStorage.getItem(CHAVE)) iniciar();
else {
  tela?.remove();
  avisarFim();
}

function iniciar() {
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { titulo, mensagem } = conteudo.carta;

  // tempo total: logo + título (~2.4s) + digitação + pausa no final
  const INICIO_TEXTO = 2400;
  const POR_LETRA = 55;
  const PAUSA = 1400;
  const duracao = reduzido ? 2500 : INICIO_TEXTO + mensagem.length * POR_LETRA + PAUSA;

  document.documentElement.classList.add('travado');
  tela.style.removeProperty('background');
  tela.style.setProperty('--duracao', `${duracao}ms`);
  tela.setAttribute('role', 'status');
  tela.setAttribute('aria-label', `${titulo}. ${mensagem}`);

  tela.innerHTML = `
    <div class="natal-centro">
      <img class="natal-logo" src="/logo-natal.png" alt="TRANSEX RP — Christmas Time" />
      <h2 class="natal-titulo">${esc(titulo)}</h2>
      <p class="natal-msg"></p>
      <div class="natal-barra" aria-hidden="true"><i></i></div>
    </div>
    <p class="natal-pular">clique para pular</p>`;

  const msg = tela.querySelector('.natal-msg');
  const timers = [];
  const depois = (ms, fn) => timers.push(setTimeout(fn, ms));
  let saindo = false;

  // começa a barra no próximo quadro (pra transição rodar)
  requestAnimationFrame(() => requestAnimationFrame(() => tela.classList.add('comecou')));

  if (reduzido) msg.textContent = mensagem;
  else {
    depois(INICIO_TEXTO, () => {
      msg.classList.add('digitando');
      let n = 0;
      const passo = () => {
        msg.textContent = mensagem.slice(0, ++n);
        if (n < mensagem.length) depois(POR_LETRA, passo);
        else depois(600, () => msg.classList.remove('digitando'));
      };
      passo();
    });
  }
  depois(duracao, sair);

  function sair() {
    if (saindo) return;
    saindo = true;
    timers.forEach(clearTimeout);
    sessionStorage.setItem(CHAVE, '1');
    msg.textContent = mensagem;
    msg.classList.remove('digitando');
    tela.classList.add('saindo');
    document.documentElement.classList.remove('travado');
    setTimeout(() => {
      tela.remove();
      avisarFim();
    }, 900);
  }

  tela.addEventListener('click', sair);
  addEventListener('keydown', (e) => (e.key === 'Escape' || e.key === 'Enter') && sair());
}
