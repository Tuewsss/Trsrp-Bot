// =========================================================
// TEXTOS DO SITE — edite aqui sem mexer no resto do código.
// =========================================================

export const conteudo = {
  // Endereço da API (backend). Em produção, defina VITE_API_URL no .env do front.
  // Sem VITE_API_URL: em desenvolvimento usa localhost:3001, no site publicado usa /api do mesmo endereço
  apiUrl: import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:3001/api' : '/api'),

  // Usado se a API não mandar o convite (CONVITE_URL no .env do backend)
  conviteUrl: import.meta.env.VITE_CONVITE_URL || '#',

  chamada: 'servidor de discord · roleplay & amizades',
  // o trecho entre *asteriscos* ganha um sublinhado feito à mão
  descricao:
    'Um lugar que começou, quase caiu e hoje segue de pé. É o *nosso canto*, onde a gente perde um bom tempo jogando.',
  legendaFoto: 'Christmas Time',

  // Tela de abertura de Natal (loading do site)
  carta: {
    titulo: 'Feliz Natal',
    mensagem: 'Para o Natal de 2026 de Transex RP ...',
  },

  // Seção "O bot" da página inicial
  bot: {
    nome: 'Bot da casa',
    texto:
      'Ele não existe em nenhum outro servidor: foi feito à mão só para o TRANSEX RP. Recebe quem chega, conta cada conversa e cuida do seu perfil aqui no site.',
    comandos: ['/perfil', '/top', '/servidor', '/ajuda'],
    pontos: [
      { titulo: 'Boas-vindas', texto: 'Quem entra no servidor ganha um ingresso “admits one” com o número de membro.' },
      { titulo: 'Níveis', texto: 'Cada conversa vale XP. Ao subir de nível, o bot avisa, e o /top mostra quem mais conversa.' },
      { titulo: 'Seu perfil', texto: 'Bio e pronomes do seu jeito, com /perfil editar. O nome certo sempre.' },
      { titulo: 'Privacidade', texto: 'Você só aparece no site se quiser, com /perfil site. Começa desligado.' },
    ],
  },
};
