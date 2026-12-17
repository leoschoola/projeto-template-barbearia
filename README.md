# 💈 Fah Cortes — Sistema para Barbearias

Aplicação **full stack** para barbearias de pequeno porte: o cliente conhece a equipe, os planos e as unidades e **agenda um horário online**. A barbearia gerencia o catálogo e a agenda pelo próprio site.

| | |
|---|---|
| 🔗 **Demo** | https://projeto-template-barbearia.vercel.app |
| 👤 **Conta de teste** | `cliente@fahcortes.com` / `senha123` |
| 🧩 **Stack** | React 19 + TypeScript · Java 25 + Spring Boot 4 · PostgreSQL · JWT |
| ✅ **Testes** | 49 no back-end · 65 unitários no front · 130 E2E com Playwright (desktop e celular) |

> **Sobre a demo:** o site publicado roda em *modo demonstração*. Em vez da API, um servidor simulado no próprio navegador responde **com as mesmas rotas, status e mensagens de erro** da API Spring, e cada visitante tem os próprios dados. A API completa está em [`backend/`](backend/) e roda localmente com Docker. Para ligar o site à API real, basta trocar uma variável de ambiente.

---

## Sumário

- [Funcionalidades](#-funcionalidades)
- [Arquitetura](#-arquitetura)
- [Como a autenticação funciona](#-como-a-autenticação-funciona)
- [Regras de negócio](#-regras-de-negócio)
- [Segurança](#-segurança)
- [Testes](#-testes)
- [Rodando localmente](#-rodando-localmente)
- [Decisões técnicas](#-decisões-técnicas)
- [Próximos passos](#-próximos-passos)

---

## ✨ Funcionalidades

**Para o cliente**
- Ver barbeiros (com especialidade e curtidas), planos, produtos e unidades com mapa.
- Criar conta e entrar.
- **Agendar** escolhendo unidade, serviço, barbeiro, data e horário. Horários já reservados e que já passaram aparecem bloqueados.
- Acompanhar e cancelar os próprios agendamentos.
- Curtir barbeiros (uma curtida por pessoa, dá para desfazer).

**Para a barbearia**
- **Administrador:** cadastra, edita e remove barbeiros, planos, produtos e unidades (com upload de imagem); vê a agenda completa e conclui ou cancela atendimentos.
- **Barbeiro:** vê só a própria agenda e conclui ou cancela os atendimentos dele.

## 🏗️ Arquitetura

```mermaid
flowchart LR
    subgraph Navegador
        UI[React SPA<br/>páginas e componentes]
        API_TS[src/api<br/>apiCall + token JWT]
        MOCK[Servidor mock<br/>modo demonstração]
        UI --> API_TS
        API_TS -. REACT_APP_USE_MOCK=true .-> MOCK
    end

    subgraph "Back-end (Docker)"
        SEC[Spring Security<br/>filtro JWT + CORS]
        CTRL[Controllers<br/>validação + permissões]
        SRV[Services<br/>regras de negócio]
        REPO[Repositories<br/>Spring Data JPA]
        SEC --> CTRL --> SRV --> REPO
    end

    DB[(PostgreSQL<br/>schema via Flyway)]

    API_TS -- HTTPS + Bearer token --> SEC
    REPO --> DB
```

### Front-end (`/`)

```
src/
├── api/          # Uma função por endpoint; config.ts centraliza fetch, token e erros
│   └── mock/     # Servidor simulado da demo (mesmo contrato da API)
├── components/   # Header, cards, formulário de agendamento, modal...
├── context/      # AuthContext (sessão JWT) e ToastContext (notificações)
├── pages/        # Uma página por rota
└── utils/        # Validações, máscaras e leitura de imagem
```

### Back-end (`/backend`)

```
br.com.fahcortes.api
├── controller/   # Endpoints REST, @Valid e @PreAuthorize
├── service/      # Regras de negócio (agendamento, login, curtidas...)
├── repository/   # Spring Data JPA (@EntityGraph contra N+1, lock pessimista)
├── model/        # Entidades JPA
├── dto/ mapper/  # Records de entrada e saída e a conversão; a senha nunca sai da API
├── security/     # Filtro JWT e resposta 401 padronizada
├── config/       # Segurança, CORS, Swagger, criação do admin
└── exception/    # GlobalExceptionHandler: todo erro no formato { timestamp, status, mensagem, caminho }
```

O schema do banco é versionado com **Flyway** (`db/migration`) e o Hibernate roda em modo `validate`: se uma entidade divergir da tabela, a aplicação não sobe. Endpoints e variáveis de ambiente estão em [`backend/README.md`](backend/README.md).

## 🔐 Como a autenticação funciona

```mermaid
sequenceDiagram
    participant U as Usuário
    participant F as Front (React)
    participant A as API (Spring)
    U->>F: email + senha
    F->>A: POST /auth/login
    A->>A: limite de tentativas por IP+email<br/>BCrypt confere a senha
    A-->>F: { token JWT, usuario, role }
    F->>F: guarda o token
    U->>F: confirma agendamento
    F->>A: POST /agendamentos (Authorization: Bearer token)
    A->>A: filtro valida assinatura e expiração<br/>cliente = dono do token
    A-->>F: 201 Created
```

- **Token JWT** assinado com HMAC-SHA256. Vale 1 hora (7 dias com "lembrar-me") e leva o perfil (`USER`, `BARBEIRO`, `ADMIN`).
- **API stateless:** nenhuma sessão no servidor; cada requisição se autentica pelo token.
- **Permissões em duas camadas:**
  - perfil, via `@PreAuthorize` (ex.: só `ADMIN` altera o catálogo);
  - posse, no service (ex.: só o dono, o barbeiro do atendimento ou o admin cancela um agendamento).
- **Token recusado** pelo servidor (expirado ou adulterado) faz o front deslogar automaticamente.

## 📋 Regras de negócio

| Regra | Resposta |
|---|---|
| Mesmo barbeiro, mesmo horário (inclusive pedidos simultâneos) | `409 Conflict` |
| Horário fora do atendimento (9h–11h e 14h–19h) ou no passado | `400 Bad Request` |
| Cancelar agendamento de outra pessoa | `403 Forbidden` |
| Remover serviço ou unidade que tem agendamentos | `409 Conflict` |
| Barbeiro removido | Some da vitrine, mas continua no histórico (remoção lógica) |
| Cadastro público | Sempre cria cliente; admin e barbeiro não se cadastram pelo site |

## 🛡️ Segurança

| Ameaça | Proteção |
|---|---|
| Força bruta de senha | 5 senhas erradas para o mesmo email do mesmo IP bloqueiam o login por 15 min (`429` + `Retry-After`). Email inexistente conta igual, para não revelar quais contas existem |
| Senhas vazadas do banco | BCrypt; senha nunca é devolvida pela API; regra de força (8+ caracteres, letra e número) no front e no back |
| Escalada de privilégio | Cadastro ignora qualquer "perfil" enviado; admin é criado só por variável de ambiente (`ADMIN_EMAIL`/`ADMIN_PASSWORD`) |
| Acesso a dados de outra pessoa | Cliente sempre vem do token, nunca do corpo da requisição; regras de posse no service |
| Agendamento duplicado por corrida | Lock pessimista no barbeiro durante a reserva (testado com 20 pedidos simultâneos: 1 grava, 19 recebem 409) |
| XSS | React escapa todo conteúdo; sem `dangerouslySetInnerHTML`; **Content-Security-Policy** `script-src 'self'`, sem script inline no build; upload só aceita PNG/JPEG/WebP/GIF (SVG é recusado no front e no back) |
| CDN comprometido | Font Awesome carregado com **SRI** (`integrity`) |
| Clickjacking | `frame-ancestors 'none'` + `X-Frame-Options: DENY` |
| Requisições de outros sites | CORS com lista fechada de origens; API stateless sem cookies (CSRF não se aplica) |
| Vazamento de detalhes internos | Erros 500 genéricos, sem stack trace; Swagger desligado em produção; logs sem dados pessoais |
| Segredos no código | `JWT_SECRET`, banco e admin só por variável de ambiente; produção não sobe sem eles |
| Banco exposto | No Docker, o PostgreSQL só é acessível pela rede interna da API |

**Limitações conhecidas (decisões conscientes):**
- O token fica no `localStorage`, então um XSS poderia lê-lo. A CSP reduz muito esse risco. A alternativa mais forte é um cookie `HttpOnly` com proteção CSRF, que vale adotar se a API for publicada.
- O limite de tentativas de login fica em memória: serve para uma instância. Com várias instâncias, o lugar certo é um Redis.
- O cadastro responde `409` para email já usado, o que permite descobrir se um email tem conta. É uma troca comum por usabilidade.
- As vulnerabilidades que o `npm audit` aponta vêm do **Create React App** (ferramentas de build e do servidor de desenvolvimento, que não vão para o site publicado). A correção definitiva é migrar para o Vite (ver [próximos passos](#-próximos-passos)).

## 🧪 Testes

| Camada | Ferramentas | O que cobre | Qtd. |
|---|---|---|---|
| Back-end unitário | JUnit 5 + Mockito | Agendamento (conflito, horários, posse), login (limite, BCrypt), JWT (assinatura, expiração, chave fraca) | 27 |
| Back-end integração | MockMvc + H2 com as **mesmas migrações** do Flyway | Endpoints, 401/403/409/429, CORS, cabeçalhos de segurança | 22 |
| Front unitário | Jest + Testing Library | Validações e máscaras, camada de API, servidor mock, leitura de imagem | 65 |
| E2E `demo` | Playwright (desktop) | Navegação, login, cadastro, agendamento, curtidas, menu, cabeçalhos de produção (CSP/SRI) | 43 |
| E2E `demo-mobile` | Playwright (Pixel 5) | Os mesmos fluxos no celular + layout sem rolagem horizontal | 40 |
| E2E `api` | Playwright + API real + PostgreSQL | Os fluxos comuns + painel admin, agenda do barbeiro, conflito real de horário, token inválido | 47 |

Todo teste E2E falha automaticamente se a página tiver erro de JavaScript ou se o navegador bloquear algo pela CSP ou SRI.

A cada push e pull request, o **GitHub Actions** roda os testes do back-end, os unitários do front, o build de produção e os E2E contra esse build com os cabeçalhos reais. O **Dependabot** acompanha as dependências.

```bash
cd backend && ./mvnw test                       # back-end
npm test -- --watchAll=false                    # front-end
npx playwright install chromium                 # primeira vez
npm run test:e2e                                # E2E desktop + celular (sobe o front sozinho)

# E2E contra o build de produção, com CSP e cabeçalhos do vercel.json
npm run build && node scripts/servir-build.mjs 3300
E2E_DEMO_URL=http://localhost:3300 npm run test:e2e
```

E2E contra a API real (fluxos de admin e barbeiro):

```bash
cd backend
CORS_ORIGINS=http://localhost:3000,http://localhost:3200 ADMIN_EMAIL=admin@exemplo.com ADMIN_PASSWORD=troque123 docker compose up --build -d
cd ..
E2E_API=1 E2E_ADMIN_EMAIL=admin@exemplo.com E2E_ADMIN_PASSWORD=troque123 npm run test:e2e
```

## 🚀 Rodando localmente

**Só o front, com dados de demonstração:**

```bash
npm install
REACT_APP_USE_MOCK=true npm start         # http://localhost:3000
```

**Front + API real com PostgreSQL** (precisa de Node 24 e Docker):

```bash
# 1. API + banco
cd backend
cp .env.example .env          # defina ADMIN_EMAIL e ADMIN_PASSWORD
docker compose up --build     # API em http://localhost:8080 · Swagger em /swagger-ui.html

# 2. Front (outro terminal, na raiz)
npm install
npm start                     # já aponta para a API local
```

Contas de desenvolvimento: `cliente@fahcortes.com` e `barbeiro@fahcortes.com` (senha `senha123`), mais o admin definido no `.env`.

## 🧠 Decisões técnicas

- **Monorepo:** front e back no mesmo repositório para manter um único projeto público; a Vercel ignora `backend/` (`.vercelignore`).
- **Modo demonstração com mock fiel ao contrato:** a demo pública funciona sem custo de servidor, e o mesmo código de front fala com a API real. Os testes unitários garantem que o mock responde como a API (status, mensagens e regras).
- **Flyway + `ddl-auto=validate`:** o schema é código versionado, igual em dev, testes e produção. Os testes rodam as migrações reais em H2 no modo PostgreSQL.
- **Lock pessimista em vez de índice único parcial:** resolve a corrida de reservas e funciona igual no PostgreSQL e no H2 dos testes.
- **Mapa embutido só a partir de 768px:** o embed gratuito do Google Maps não declara `viewport` e renderiza minúsculo em celulares. No celular, "Ver no Mapa" abre o app de mapas.
- **Padrão de código do back-end:** segue o projeto de estudo do autor (injeção por `@Autowired` em campo, DTOs como records, mappers dedicados, `GlobalExceptionHandler`).

## 🔭 Próximos passos

- **Migrar o front de Create React App para Vite.** O CRA foi descontinuado e concentra todos os alertas do `npm audit`.
- **Publicar a API** (ex.: Render ou Railway + PostgreSQL gerenciado) com o profile `prod`, adicionando a URL dela ao `connect-src` da CSP.
- **Paginação** nas listagens da agenda conforme o volume crescer.
- **Busca de unidade por CEP** (hoje o campo é visual).
- **Carrinho de produtos e assinatura de planos** de verdade.

## 👤 Autor

**Leonardo Schoola** — Desenvolvedor Front-end estudando Back-end

[LinkedIn](https://www.linkedin.com/in/leonardoschoola) · leonardoschooladev@gmail.com
