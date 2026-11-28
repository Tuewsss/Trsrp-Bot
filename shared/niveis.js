// Fórmula de níveis (a mesma ideia de bots como MEE6).
// XP necessário pra sair do nível n e chegar no n+1:
const xpParaSubir = (n) => 5 * n * n + 50 * n + 100;

// A partir do XP total, descobre o nível e quanto falta pro próximo
function calcularNivel(xpTotal) {
  let nivel = 0;
  let resto = xpTotal;
  while (resto >= xpParaSubir(nivel)) {
    resto -= xpParaSubir(nivel);
    nivel += 1;
  }
  return { nivel, xpNoNivel: resto, xpProximo: xpParaSubir(nivel) };
}

module.exports = { xpParaSubir, calcularNivel };
