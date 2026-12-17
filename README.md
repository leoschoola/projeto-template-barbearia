# 💈 Fah Cortes — Template de Barbearia

Aplicação full stack para barbearias: site em **React + TypeScript** e API REST em **Java + Spring Boot** com autenticação **JWT** e banco **PostgreSQL**.

Inclui agendamento online com bloqueio de horários, vitrine de barbeiros com curtidas, planos de assinatura, produtos, unidades com mapa e um painel para o administrador e os barbeiros gerenciarem a agenda.

🔗 **Demo:** https://projeto-template-barbearia.vercel.app

> A demo pública roda em **modo demonstração**: o front usa um servidor mock que responde no mesmo formato da API Spring, com os dados salvos no seu navegador. A API completa está na pasta [`backend/`](backend/) e roda localmente com Docker.
>
> **Conta de cliente para testar:** `cliente@fahcortes.com` / `senha123`

---

## ✨ Funcionalidades

- **Agendamento online:** escolha de unidade, serviço, barbeiro, data e horário. Horários ocupados e já encerrados ficam bloqueados, e o back-end recusa conflitos (409).
- **Meus agendamentos:** lista e cancelamento dos próprios horários.
- **Agenda da barbearia:** o admin vê todos os agendamentos e o barbeiro vê os dele; dá para filtrar por status e data e concluir ou cancelar atendimentos.
- **Barbeiros:** cards com especialidade e curtidas (uma por cliente, curtir/descurtir).
- **Planos, produtos e unidades:** catálogo público; o admin cadastra, edita e remove pelo próprio site, com upload de imagem.
- **Autenticação JWT** com três perfis (`USER`, `BARBEIRO`, `ADMIN`) e logout automático quando o token expira.
- **Layout responsivo** para celular, tablet e desktop.

## 🛠️ Tecnologias

| Front-end | Back-end |
|---|---|
| React 19 + TypeScript | Java 25 + Spring Boot 4 |
| React Router v7 | Spring Security + JWT (jjwt) |
| Context API (auth e toasts) | Spring Data JPA + Hibernate |
| CSS por componente | PostgreSQL 17 + Flyway |
| Vercel | Bean Validation, Swagger (springdoc), Actuator |
| | JUnit 5, Mockito, MockMvc, H2 · Docker Compose |

## 🗂️ Estrutura

```
/                     → front-end React (publicado na Vercel)
├── src/
│   ├── api/          # Chamadas à API REST + servidor mock do modo demonstração
│   ├── components/   # Componentes reutilizáveis (Header, Cards, Modal, Form...)
│   ├── context/      # AuthContext (JWT) e ToastContext
│   └── pages/        # Home, Barbeiros, Agendar, Agenda, Planos, Produtos, Unidades, Login, Cadastro
└── backend/          → API Spring Boot (veja backend/README.md)
    └── src/main/java/br/com/fahcortes/api/
        ├── controller/  dto/  mapper/  model/  repository/  service/
        ├── security/    # Filtro JWT e resposta 401 padronizada
        ├── config/      # Segurança, CORS, Swagger, criação do admin
        └── exception/   # Tratamento global de erros
```

## 🚀 Rodando localmente

**Front-end com dados de demonstração (sem back-end):**

```bash
npm install
REACT_APP_USE_MOCK=true npm start
```

**Front-end + API real com PostgreSQL:**

```bash
# 1. API + banco (precisa do Docker)
cd backend
cp .env.example .env        # defina ADMIN_EMAIL e ADMIN_PASSWORD
docker compose up --build   # API em http://localhost:8080

# 2. Front-end (em outro terminal, na raiz do projeto)
npm install
npm start                   # http://localhost:3000, já aponta para a API local
```

- Swagger: http://localhost:8080/swagger-ui.html
- Contas de desenvolvimento: `cliente@fahcortes.com` e `barbeiro@fahcortes.com`, ambas com a senha `senha123`. O admin é o que você definiu no `.env`.

## 🧪 Testes

| Camada | Ferramenta | Testes |
|---|---|---|
| Back-end | JUnit 5 + Mockito (unitários) e MockMvc (integração, com as migrações Flyway em H2) | 35 |
| Front-end | Jest + Testing Library (validações, camada de API, servidor mock) | 51 |
| Ponta a ponta | Playwright: projeto `demo` (site publicado) e projeto `api` (front + API Spring + PostgreSQL) | 35 + 42 |

```bash
cd backend && ./mvnw test                  # back-end
npm test -- --watchAll=false               # front-end
npx playwright install chromium            # primeira vez
npm run test:e2e                           # E2E do modo demonstração (sobe o front sozinho)
```

E2E contra a API real (fluxos de admin, barbeiro e conflito de horário):

```bash
cd backend
CORS_ORIGINS=http://localhost:3000,http://localhost:3200 ADMIN_EMAIL=admin@exemplo.com ADMIN_PASSWORD=troque123 docker compose up --build -d
cd ..
E2E_API=1 E2E_ADMIN_EMAIL=admin@exemplo.com E2E_ADMIN_PASSWORD=troque123 npm run test:e2e
```

## 👤 Autor

**Leonardo Schoola** — Desenvolvedor Front-end estudando Back-end

[LinkedIn](https://www.linkedin.com/in/leonardoschoola) · leonardoschooladev@gmail.com
