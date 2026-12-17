# Barbearia Fah Cortes — Template

Monorepo full stack:
- `/` → SPA React (deploy na Vercel: https://projeto-template-barbearia.vercel.app)
- `/backend` → API REST Spring Boot (ver `backend/README.md`), **não publicada**: roda local com Docker

## Stack

**Front:** React 19 + TypeScript, react-router-dom v7 (`BrowserRouter` com `basename={process.env.PUBLIC_URL || "/"}`), Font Awesome via CDN, CRA (react-scripts 5).

**Back:** Java 25, Spring Boot 4.1, Spring Security + JWT (jjwt 0.13), JPA, PostgreSQL 17, Flyway, springdoc, Actuator. Testes com JUnit 5, Mockito, MockMvc e H2 em modo PostgreSQL. O padrão de código segue o projeto de estudo do autor (runner-circle-api): injeção com `@Autowired` em campo, DTOs como records, mappers `@Component`, `GlobalExceptionHandler` com `ErrorResponse {timestamp, status, mensagem, caminho}`.

## Modo mock (demo pública)

- `REACT_APP_USE_MOCK=true` (definido em `.env.production`) faz o `apiCall` em `src/api/config.ts` responder com `src/api/mock/servidor.ts` em vez de `fetch`.
- O mock implementa as **mesmas rotas, status e mensagens** da API Spring. Os dados ficam no localStorage (`fahcortes_mock_db_v2`) e o seed está em `src/api/mock/dados.ts`.
- **Toda mudança de contrato na API deve ser replicada no mock.**
- A demo só tem conta de cliente (`cliente@fahcortes.com` / `senha123`). Não existe admin no mock.
- Em dev (`.env`), o front aponta para `http://localhost:8080`.

## Front — estrutura

```
src/
  api/
    config.ts       # apiCall (token + mock), requisicao<T> (lança ErroApi com a mensagem do back), mensagemDeErro
    auth.ts barbeiro.ts servico.ts plano.ts produto.ts unidade.ts agendamento.ts
    mock/           # dados.ts (seed) + servidor.ts (rotas)
  context/
    AuthContext.tsx # login via /auth/login (resposta já traz usuario + role); token/perfil/nome/userId no localStorage
    ToastContext.tsx
  pages/            # Home, BarberPage, AgendarPage, AgendamentosPage (agenda ADMIN/BARBEIRO), PlanosPage,
                    # ProductsPage, UnidadesPage, LoginPage, CadastroPage, NotFoundPage
  components/       # Form (agendamento), Barber-card, Plans-card, Products, Local, Modal...
```

Padrões das páginas:
- O estado vem sempre da API.
- Ações de admin aguardam a resposta e só então atualizam a lista.
- Erros aparecem como toast `'erro'` com `mensagemDeErro(erro)`. Nunca simular sucesso localmente.
- Os planos usam os nomes Bronze/Prata/Ouro, que têm estilo próprio em `Plans-card.css` (`plano__card--{nome}`).

## Rotas do front

| Rota | Acesso |
|---|---|
| `/`, `/barbeiros`, `/planos`, `/unidades`, `/produtos`, `/login`, `/cadastro` | Público |
| `/agendar` | Logado (`RotaPrivada`). Aceita `location.state` `{ barbeiroId?, unidadeId? }` para pré-selecionar |
| `/agendamentos` | ADMIN ou BARBEIRO |

## Back — resumo

- Endpoints, regras e variáveis de ambiente estão em `backend/README.md`.
- Cadastro público sempre cria `USER`. O ADMIN é criado por `ADMIN_EMAIL`/`ADMIN_PASSWORD` (`AdminInitializer`).
- O schema muda **só por nova migração** em `backend/src/main/resources/db/migration` (`V2__...sql`), em SQL compatível com PostgreSQL e com o H2 em modo PostgreSQL.
- Os dados de demonstração ficam em `db/demo/R__dados_demo.sql` e só rodam no profile dev.
- Enums persistidos usam `@JdbcTypeCode(SqlTypes.VARCHAR)`, senão o H2 cria ENUM nativo e o `validate` falha.
- `mvnw` precisa ter quebra de linha LF (garantido por `backend/.gitattributes`), senão o build Docker falha.

## Segurança (não regredir)

- Login: `LoginTentativasService` bloqueia por IP+email após 5 falhas (429 + Retry-After).
- Agendamento: `BarbeiroRepository.buscarAtivoComTrava` (lock pessimista) e `AgendamentoService.HORARIOS_ATENDIMENTO`. Mudou os horários? Atualize também o `HORARIOS` do `components/Form` e o mock.
- Imagens: `dto/ImagemValida` no back e `utils/imagem.ts` no front (sem SVG, até 1,5 MB).
- Front em produção: CSP e cabeçalhos em `vercel.json`. `INLINE_RUNTIME_CHUNK=false` em `.env.production` é obrigatório para a CSP `script-src 'self'`. Novo domínio externo (CDN, API) precisa entrar na CSP.
- Font Awesome tem SRI em `public/index.html`: trocar a versão exige trocar o hash `integrity`.
- Mock guarda senha como hash SHA-256 (`hashSenha`); a chave do localStorage é versionada (`fahcortes_mock_db_v2`).
- O mapa embutido (iframe do Google) só aparece a partir de 768px: o embed não tem `<meta viewport>` e fica minúsculo no celular.

## Comandos

```bash
npm start                                   # front (dev, aponta para a API local)
CI=true npm run build                       # build como na Vercel (warnings viram erro)
npm test -- --watchAll=false               # 65 testes unitários (Jest)
cd backend && ./mvnw test                   # 49 testes (unitários + integração)
cd backend && docker compose up --build     # API + Postgres (Swagger em /swagger-ui.html)
npm run test:e2e                            # Playwright, projeto demo (sobe o front em :3100 com mock)
E2E_API=1 E2E_ADMIN_EMAIL=.. E2E_ADMIN_PASSWORD=.. npm run test:e2e   # + projeto api (front :3200 + API :8080)
```

## Testes E2E (Playwright)

- `e2e/comum/` roda nos dois projetos. `e2e/demo/` e `e2e/api/` são exclusivos de cada um.
- O fixture `cliente` (em `e2e/helpers.ts`) usa a conta demo no projeto `demo` e cadastra uma conta nova por teste no projeto `api`, onde o banco persiste entre execuções.
- O fixture automático `semErrosNaPagina` faz qualquer teste falhar se a página lançar erro JS ou se aparecer o overlay de erro do dev server. Isso inclui erro de tipo em arquivo `*.test.ts`, que o dev server também checa.
- O cabeçalho usa menu recolhido em todas as larguras: use `abrirMenu(page)` antes de clicar nos links.
- Para o projeto `api`, a API precisa liberar `http://localhost:3200` em `CORS_ORIGINS`.
- Projeto `demo-mobile` (Pixel 5) roda `comum/` + `mobile/`. O menu do cabeçalho fecha ao navegar, com Esc e com clique fora.
- `E2E_DEMO_URL` aponta os projetos demo para um site já no ar (ex.: `node scripts/servir-build.mjs 3300`, que serve `build/` com os cabeçalhos do `vercel.json`); `e2e/demo/seguranca.spec.ts` só roda assim.
- CI: `.github/workflows/ci.yml` (back-end, unitários do front, build e E2E contra o build de produção).
- Sem screenshots, vídeos ou trace (`playwright.config.ts`).

Deploy do front: push na `master` → a Vercel publica automaticamente. `backend/` fica fora do deploy (`.vercelignore`).

## Pendências conhecidas

- A busca por CEP em `Search` não tem lógica real.
- "Adicionar ao Carrinho" e "Assinar Plano" não têm fluxo de compra (o primeiro só mostra um toast; o segundo leva ao agendamento).
- Footer: os links do Facebook e do Twitter apontam para o Instagram.
- Back-end sem deploy público. Para publicar: hospedar a API (Docker) e um PostgreSQL, configurar as variáveis do profile `prod` e trocar `.env.production` para `REACT_APP_USE_MOCK=false` + `REACT_APP_API_URL`.
