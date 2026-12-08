# AI Developer Assistant

Assistente para equipes de desenvolvimento que reúne documentação técnica por projeto e, em uma etapa posterior, usa esse contexto para responder perguntas sobre o sistema. A primeira entrega permite cadastrar projetos, enviar documentos de exemplo e acompanhar seu processamento.

O projeto é um laboratório de engenharia de backend, System Design, AI Engineering e desenvolvimento assistido por IA. O primeiro desafio é medir o que muda quando a API deixa de esperar pelo processamento de um documento e passa a devolver um identificador para acompanhamento.

## Roadmap incremental

| Etapa | Entrega | Resultado esperado |
| --- | --- | --- |
| 0 · Documentação | Visão, requisitos e arquitetura | Validar o recorte do MVP e definir os primeiros contratos. |
| 1 · MVP inicial | API NestJS em monólito modular, cadastro e consulta de projetos e envio de documentos com processamento simulado | Comparar Request–Response síncrono com processamento assíncrono acompanhado por polling. |
| 2 · Processamento confiável | Fila durável, consumidor e tratamento de falhas | Testar reinício, retentativas e entrega duplicada. Comparar polling, long polling e distribuição de eventos. |
| 3 · MVP com IA | Extração, divisão do texto em trechos, embeddings e chat com fontes do projeto | Validar o fluxo de RAG e experimentar streaming via SSE. |
| 4 · Evolução | Histórico, investigação de erros e logs, notificações e observabilidade | Avaliar WebSocket, medir latência e custo por resposta e preparar CI/CD e deploy. |

Os incrementos 1 a 4 são planejados. As escolhas em aberto estão marcadas como **Proposta** na arquitetura.

## Stack

O ponto de partida é **TypeScript e NestJS**, com HTTP e módulos no mesmo processo. A conversa anterior propôs PostgreSQL e TypeORM para persistência, RabbitMQ para mensageria, pgvector e OpenAI API para RAG, Jest para testes, Docker para infraestrutura local, OpenTelemetry para observabilidade e GitHub Actions para CI/CD. Redis é uma opção para cache e controle de requisições quando houver demanda demonstrada.

## Como executar o backend

O backend fica em [`backend/`](backend/). Os comandos abaixo são executados dentro dessa pasta. É preciso ter Node.js e Docker instalados.

1. **Instale as dependências.**

   ```bash
   npm install
   ```

2. **Configure as variáveis de ambiente.** Copie o exemplo e preencha os valores. O arquivo `.env` não é versionado.

   ```bash
   cp .env.example .env
   ```

   | Variável | Uso |
   | --- | --- |
   | `PORT` | Porta da API. O padrão é `3000`. |
   | `NODE_ENV` | Ambiente de execução, por exemplo `development`. |
   | `DB_HOST`, `DB_PORT` | Endereço do PostgreSQL, por exemplo `localhost` e `5432`. |
   | `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE` | Credenciais e nome do banco. O Docker Compose usa os mesmos valores para criar o banco. |
   | `JWT_ACCESS_SECRET` | Chave HS256 dos access tokens, com pelo menos 32 bytes. Gere com `openssl rand -base64 32`. Obrigatória. |
   | `JWT_ACCESS_TTL_SECONDS` | Validade do access token em segundos. O padrão é `900` (15 min). |
   | `REFRESH_TOKEN_TTL_SECONDS` | Validade do refresh token em segundos, renovada a cada refresh. O padrão é `604800` (7 dias). |
   | `AUTH_RATE_LIMIT` | Requisições de login, refresh e logout por IP por minuto. O padrão é `10`. |
   | `TRUST_PROXY_HOPS` | Quantidade de proxies ou load balancers na frente da API. O padrão é `0` (clientes conectam direto). Atrás de um proxy, sem esse valor, todos os clientes compartilham o mesmo limite. |

   As variáveis são validadas na inicialização: se faltar uma obrigatória ou se o segredo for curto, a API não sobe.

3. **Suba o PostgreSQL.** O [`docker-compose.yml`](backend/docker-compose.yml) inicia um PostgreSQL 17 acessível apenas em `127.0.0.1`, com os dados em um volume persistente.

   ```bash
   docker compose up -d
   ```

4. **Aplique as migrations.** O `synchronize` do TypeORM está desligado, então o esquema do banco só muda por migrations.

   ```bash
   npm run migration:run
   ```

5. **Inicie a API em modo de desenvolvimento.**

   ```bash
   npm run start:dev
   ```

Com a API no ar, a documentação Swagger fica em `http://localhost:3000/docs`.

### Endpoints disponíveis

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/health` | Indica se a API está respondendo. Retorna `status`, `timestamp` (ISO 8601) e `uptime` do processo em segundos. Ainda não verifica o banco de dados. |
| `POST` | `/auth/login` | Recebe `email` e `password` e retorna `accessToken`, `refreshToken`, `tokenType` e `expiresIn`. Credenciais inválidas retornam `401`, sem indicar se o e-mail existe. |
| `POST` | `/auth/refresh` | Troca um `refreshToken` por um novo par. Cada refresh token funciona uma única vez. |
| `POST` | `/auth/logout` | Revoga a sessão do `refreshToken`, desde que seja o token atual dela, e retorna `204` em todos os casos, inclusive para tokens desconhecidos ou desatualizados. |
| `GET` | `/auth/me` | Retorna o `id` do usuário autenticado. Exige `Authorization: Bearer <accessToken>`. |
| `POST` | `/users` | Cadastro público: `name`, `email` e `password` (8 a 128 caracteres). Somente em `development` e `test`. |
| `GET`, `PATCH`, `DELETE` | `/users`, `/users/{id}` | Exigem access token. Somente em `development` e `test`, porque ainda não há regras de autorização. |

### Autenticação

Toda rota exige um access token, exceto as marcadas com `@Public()` (`/health`, login, refresh, logout e cadastro). O guard global responde `401` com `WWW-Authenticate: Bearer` quando o token falta, é inválido ou expirou.

- **Access token.** JWT HS256 com apenas o `sub` (id do usuário), `iat` e `exp`. O guard verifica a assinatura e a validade sem consultar o banco. Por isso, **depois do logout, um access token já emitido continua válido até expirar**. A validade curta limita essa janela.
- **Refresh token.** String opaca no formato `<sessionId>.<segredo>`. O banco guarda apenas o SHA-256 do segredo, na tabela `auth_sessions`, uma linha por login.
- **Rotação.** O refresh troca o hash com um único `UPDATE` condicional. Se duas requisições usam o mesmo token, só uma vence.
- **Reuso.** Um token já trocado revoga a sessão inteira, inclusive o token mais novo: quem o roubou e o dono legítimo precisam fazer login de novo.
- **Senhas.** Armazenadas com Argon2id pelo módulo `users`, que expõe ao `auth` apenas `UserCredentialsService.verifyCredentials()`. O hash nunca sai do módulo.
- **Logout.** Exige o refresh token atual da sessão. Saber apenas o id da sessão, por exemplo de um log ou de um token antigo, não basta para encerrá-la.
- **Força bruta.** Login, refresh e logout são limitados por IP, com armazenamento em memória por instância. Atrás de um proxy, configure `TRUST_PROXY_HOPS` com o número exato de saltos. Não use "confiar em todos": o cliente poderia forjar o `X-Forwarded-For` e escolher o próprio IP.

### Banco de dados e migrations

A persistência usa PostgreSQL com TypeORM. A conexão da aplicação é configurada em [`src/config/database.config.ts`](backend/src/config/database.config.ts), e cada módulo registra suas entidades com `TypeOrmModule.forFeature` (`autoLoadEntities` está ligado). A CLI de migrations usa o data source em [`src/database/data-source.ts`](backend/src/database/data-source.ts), que encontra os arquivos `*.entity.ts` e as migrations em `src/database/migrations/`.

| Comando | Efeito |
| --- | --- |
| `npm run migration:generate -- src/database/migrations/<Nome>` | Gera uma migration a partir da diferença entre as entidades e o banco. |
| `npm run migration:create -- src/database/migrations/<Nome>` | Cria uma migration vazia. |
| `npm run migration:run` | Aplica as migrations pendentes. |
| `npm run migration:revert` | Desfaz a última migration aplicada. |
| `npm run migration:show` | Lista as migrations e indica quais já foram aplicadas. |

A tabela `users` guarda `id` (UUID), `name` (até 150 caracteres), `email` (até 255 caracteres, único), `password_hash` (Argon2id, nulo para usuários criados antes das senhas), `created_at` e `updated_at`. A tabela `auth_sessions` guarda as sessões de login: `user_id` (com `ON DELETE CASCADE`), o hash do refresh token, `expires_at`, `revoked_at` e `last_used_at`.

### Estrutura

Cada funcionalidade é um módulo NestJS em `src/modules/<nome>/`, registrado no `AppModule`. As entidades de um módulo ficam em `src/modules/<nome>/entities/`.

```
backend/src/
├── config/            # Configuração da conexão com o banco
├── database/          # Data source da CLI e migrations
├── modules/
│   ├── auth/          # Login, refresh, logout, guard global e sessões
│   ├── health/        # GET /health
│   └── users/         # CRUD de usuários e contrato público de credenciais
├── app.module.ts      # Módulo raiz
└── main.ts            # Bootstrap, ValidationPipe global e Swagger
```

### Testes

```bash
npm test            # testes unitários (Vitest)
npm run test:e2e    # testes end-to-end
```

## Documentação

- [Requisitos](docs/requirements.md) — escopo, regras de negócio e critérios de aceitação.
- [Arquitetura](docs/architecture.md) — módulos, fluxos, experimentos e decisões propostas.

O projeto está na etapa de documentação. O trabalho de implementação começa pela revisão dos requisitos, pela modelagem das primeiras entidades e pela criação das GitHub Issues. Use documentação pública adequada ao teste ou material fictício nos experimentos.
