# TRANSEX RP ♥

Bot do Discord + site do servidor TRANSEX RP, com estética de papel (colagem, retícula, fita e clipes).

## Como as peças se conversam

```
  Discord ──► bot/ ──escreve──► data/servidor.db ◄──lê── web/backend/ (API) ◄──fetch── web/frontend/ (site)
```

- **bot/**: fica conectado ao Discord. Guarda membros, cargos, XP e perfis no banco.
- **data/servidor.db**: banco SQLite compartilhado. É criado sozinho e não vai pro GitHub.
- **shared/**: código usado pelo bot e pelo backend (estrutura do banco e fórmula de níveis).
- **web/backend/**: API em Express. Só **lê** o banco e entrega JSON pro site.
- **web/frontend/**: site em HTML, CSS e JS puro com Vite. Se a API estiver desligada, os números aparecem como "—" e o álbum avisa que está fechado.

## Pré-requisitos

Node.js **22.5 ou mais novo**, porque o projeto usa o SQLite que já vem no Node (`node:sqlite`).

## Rodando no seu PC (3 terminais)

```bash
# 1) Bot
cd bot
npm install
copy .env.example .env    # só se ainda não tiver o .env; depois preencha
npm run deploy            # registra os comandos (rode de novo quando criar/mudar comandos)
npm run importar          # opcional, com o bot desligado: conta as mensagens antigas e recalcula o XP
npm run dev

# 2) API
cd web/backend
npm install
copy .env.example .env
npm run dev               # http://localhost:3001/api

# 3) Site
cd web/frontend
npm install
npm run dev               # http://localhost:5173
```

### Configurar no Portal do Desenvolvedor do Discord

Em **Bot → Privileged Gateway Intents**, ative **Server Members Intent**. Sem ele o bot não vê quem entra e sai.

### `.env` do bot

| Variável | Pra quê |
|---|---|
| `DISCORD_TOKEN`, `CLIENT_ID`, `GUILD_ID` | Login do bot e qual servidor ele cuida |
| `WELCOME_CHANNEL_ID` | Canal das boas-vindas (vazio = canal de sistema do servidor) |
| `NIVEL_CHANNEL_ID` | Onde avisar quando alguém sobe de nível (vazio = no próprio canal) |
| `STAFF_CARGOS` | IDs dos cargos de staff, **do mais alto pro mais baixo**, separados por vírgula |
| `DONOS` | IDs de usuário com nível Dono (a dona do servidor já é Dono sozinha) |
| `SITE_URL` | Link do site mostrado no `/site` |
| `LER_CONTEUDO` | `true` para ler o texto das mensagens (precisa do Message Content Intent) |
| `XP_MIN`, `XP_MAX`, `XP_INTERVALO_S` | Quanto XP cada mensagem dá e de quanto em quanto tempo |

## Comandos do bot

Cada comando fica em `bot/src/commands/<categoria>/<comando>.js` (categorias: `adm`, `entretenimento`, `server`, `musica`, `xp`, `money`, `registros`). O `/ajuda` monta o menu sozinho a partir das pastas.

**Níveis de acesso:** Todos → Staff (`ModerateMembers` ou cargo Staff) → Adm (`Administrator` ou cargo Adm) → Dono (dona do servidor e quem está em `DONOS`). Um comando declara `permissao: 'staff'` e, se precisar, `subPermissoes: { sub: 'dono' }`.

| Comando | O que faz | Quem usa |
|---|---|---|
| `/ajuda [categoria]` | Lista os comandos com menu por categoria | Todos |
| `/perfil ver/editar/site` | Perfil, bio, pronomes e se aparece no site (**começa desligado**) | Todos |
| `/serverinfo`, `/userinfo`, `/avatar`, `/banner` | Informações do servidor e dos membros | Todos |
| `/regras`, `/site`, `/sugerir`, `/ping` | Regras, link do site, sugestão com votação e latência | Todos |
| `/lembrete tempo: mensagem:`, `/afk [motivo]` | Lembrete (10m, 2h, 1d...) e aviso de ausência | Todos |
| `/ticket abrir` · `/ticket fechar` | Canal privado com a Staff · fecha e salva a conversa | Todos · Staff |
| `/top` | Ranking de quem mais conversa | Todos |
| `/limpar quantidade:` | Apaga mensagens | Staff |
| `/painel-tickets`, `/cargos-reacao` | Painéis fixos com botões (abrir ticket, pegar cargos) | Adm |
| `/config ...` | `ver`, `canal-logs`, `boas-vindas`, `cargo-staff`, `autorole`, `filtro`, `regras`, `sugestoes`, `contador` | Adm |
| `/logs ativar/desativar` | Liga e desliga cada tipo de log | Adm |
| `/config cargo-adm` | Define o cargo de Adm | Dono |
| `/bot status/reiniciar` | Status e reinício do bot | Dono |

O filtro de palavras usa o **AutoMod do Discord** (o bot precisa de *Gerenciar Servidor*). Os logs automáticos (mensagens, membros, cargos, voz e canais) vão para os canais definidos em `/config canal-logs`. Tickets e contador de membros precisam de *Gerenciar Canais* e *Gerenciar Cargos*.

**Texto das mensagens:** para os logs de mensagens apagadas/editadas e o arquivo do ticket mostrarem o texto, ative **Message Content Intent** no Portal do Desenvolvedor e coloque `LER_CONTEUDO=true` no `.env`. Sem isso, o bot avisa que a mensagem foi apagada, mas sem o conteúdo.

## Privacidade

- O servidor é **privado**: o site não tem link de convite. O ingresso "ADMITS ONE" só avisa que a entrada é por convite e mostra o número do próximo lugar (total de membros + 1).

- Um membro só aparece no site se usar `/perfil site aparecer:true`.
- A staff aparece sempre, mas só com nome, avatar e cargo. Pronomes só se a pessoa deixou o perfil público.
- Bio e nomes são "escapados" antes de ir pro HTML (`esc()` em `comum.js`), então ninguém consegue injetar código pela bio.

## Rotas da API

| Rota | Retorna |
|---|---|
| `GET /api/servidor` | Nome, membros, online e total de mensagens |
| `GET /api/membros?busca=&ordem=nivel\|nome` | Perfis públicos |
| `GET /api/membros/:id` | Um perfil público + posição no ranking |
| `GET /api/ranking?limite=10` | Top por XP (só perfis públicos) |
| `GET /api/staff` | Staff na ordem da hierarquia |

## Onde mexer no visual

- `web/frontend/src/css/papel.css`: o "kit" (cores, fontes, fita, polaroid, ingresso, retícula). Mude as variáveis no topo.
- `web/frontend/src/css/paginas.css`: layout de cada página.
- `web/frontend/src/js/conteudo.js`: **textos e regras do site**. As regras atuais são de exemplo.
- `web/frontend/public/`: imagens (a logo é `logo.webp`).
- `web/frontend/public/recortes/`: gravuras antigas em PNG transparente (só a tinta). São ilustrações de **domínio público** da coleção Pearson Scott Foresman, tiradas do Wikimedia Commons. A posição de cada uma fica no `index.html` (`--w` largura, `--r` giro).
- `web/frontend/src/js/efeitos.js`: traços à mão (rough-notation), recortes caindo e parallax em degraus (GSAP). Para sublinhar um trecho da descrição, coloque-o entre `*asteriscos*` em `conteudo.js`.

## Publicando

Com o front compilado (`npm run build` em `web/frontend`), a API também serve o site. Assim **bot + API + site rodam num servidor só**:

```bash
cd web/frontend && npm run build
cd ../backend && npm start      # site e API em http://SEU-SERVIDOR:3001
cd ../../bot && npm start
```

Em produção, use o `pm2` pra manter os dois processos ligados: `npm i -g pm2`, depois `pm2 start npm --name bot -- start` dentro de `bot/` e `pm2 start npm --name site -- start` dentro de `web/backend/`.

## Próximas ideias

- Página de **eventos** (o bot cria com `/evento` e o site mostra no estilo ingresso)
- **Galeria** de artes do servidor
- **Cargos por nível** (o bot dá um cargo ao chegar no nível X)
- Mural de **aniversários**
