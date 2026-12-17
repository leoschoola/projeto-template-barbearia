# API Fah Cortes

API REST da Barbearia Fah Cortes, em Java 25 + Spring Boot 4, com autenticação JWT, PostgreSQL e migrações com Flyway.

## Arquitetura

Camadas no pacote `br.com.fahcortes.api`:

| Pacote | Responsabilidade |
|---|---|
| `controller` | Endpoints REST, validação de entrada (`@Valid`) e permissão por perfil (`@PreAuthorize`) |
| `service` | Regras de negócio (conflito de horário, posse do agendamento, remoção lógica de barbeiro) |
| `repository` | Spring Data JPA, com `@EntityGraph` para evitar N+1 |
| `model` | Entidades JPA |
| `dto` / `mapper` | Records de entrada e saída e a conversão entidade ↔ DTO; a senha nunca sai da API |
| `security` | Filtro JWT stateless e resposta 401 no mesmo formato dos outros erros |
| `exception` | `GlobalExceptionHandler`: todo erro sai como `{ timestamp, status, mensagem, caminho }` |
| `config` | Spring Security + CORS, Swagger e criação da conta admin por variável de ambiente |

O schema é versionado com Flyway (`db/migration`) e o Hibernate roda com `ddl-auto=validate`. Os testes aplicam as mesmas migrações num H2 em modo PostgreSQL, então uma divergência entre entidade e tabela quebra o build.

## Endpoints

| Método | Rota | Acesso |
|---|---|---|
| POST | `/auth/register` | Público (sempre cria `USER`) |
| POST | `/auth/login` | Público. Devolve `{ token, usuario, role }`. 5 senhas erradas (mesmo IP + email) → `429` por 15 min |
| GET | `/users/me` | Autenticado |
| GET | `/barbeiros`, `/servicos`, `/planos`, `/produtos`, `/unidades` (e `/{id}`) | Público |
| POST / PUT / DELETE | mesmas rotas | `ADMIN` |
| POST / DELETE | `/barbeiros/{id}/curtir` | Autenticado (uma curtida por usuário) |
| POST | `/agendamentos` | Autenticado (o cliente é o dono do token) |
| GET | `/agendamentos/me` | Autenticado |
| GET | `/agendamentos?status=&data=` | `ADMIN` (todos) ou `BARBEIRO` (só os dele) |
| GET | `/agendamentos/horarios-ocupados?barbeiroId=&data=` | Público (só os horários, sem dados pessoais) |
| PATCH | `/agendamentos/{id}/cancelar` | Cliente dono, barbeiro do agendamento ou `ADMIN` |
| PATCH | `/agendamentos/{id}/concluir` | Barbeiro do agendamento ou `ADMIN` |

Regras de negócio:
- Horário já ocupado para o barbeiro → **409**. A reserva trava o barbeiro (`SELECT ... FOR UPDATE`), então pedidos simultâneos não geram duplicidade.
- Horário fora do atendimento (09:00–11:00 e 14:00–19:00, de hora em hora) → **400**.
- Data no passado → **400**.
- Barbeiro, serviço ou unidade inexistente → **404**.
- Cancelar o agendamento de outra pessoa → **403**.
- Remover um serviço ou unidade que tem agendamentos → **409**.
- Barbeiros são removidos de forma lógica, para preservar o histórico de agendamentos.
- Senha com 8 a 72 caracteres, contendo letra e número.
- Imagens: só data URL base64 PNG/JPEG/WebP/GIF ou link `https` (SVG é recusado).

## Rodando

```bash
cp .env.example .env        # defina ADMIN_EMAIL e ADMIN_PASSWORD
docker compose up --build
```

- API: http://localhost:8080
- Swagger: http://localhost:8080/swagger-ui.html
- Health: http://localhost:8080/actuator/health

O profile `dev` carrega os dados de demonstração (`db/demo`): barbeiros, serviços, planos, produtos, unidades e as contas `cliente@fahcortes.com` e `barbeiro@fahcortes.com` (senha `senha123`).

## Produção

Use `SPRING_PROFILES_ACTIVE=prod`. Nesse profile:
- só o schema é aplicado: não há dados de exemplo nem contas com senha conhecida;
- o Swagger fica desligado;
- `X-Forwarded-For` é respeitado (para o limite de login funcionar atrás de proxy).

| Variável | Descrição |
|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Conexão PostgreSQL (ex.: `jdbc:postgresql://host:5432/fahcortes`) |
| `JWT_SECRET` | Chave em Base64 com no mínimo 32 bytes (`openssl rand -base64 48`) |
| `CORS_ORIGINS` | URL do front, ex.: `https://projeto-template-barbearia.vercel.app` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Conta admin criada na primeira inicialização |

## Testes

```bash
./mvnw test
```

São 49 testes:
- **unitários** (Mockito): `AgendamentoService` (conflito, horários, posse), `AuthService`, `JwtService` e `LoginTentativasService`;
- **integração** com MockMvc: autenticação, 401/403/409/429, CRUD de admin, fluxo completo de agendamento, curtidas, CORS, validação de imagem e cabeçalhos de segurança.
