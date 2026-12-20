# LavandariaPro — Backend

API REST desenvolvida para o LavandariaPro, um sistema de gestão de lavandaria. Responsável pela autenticação, autorização, gestão de dados e regras de negócio da aplicação.

## Tecnologias

- **NestJS 12** — framework backend.
- **TypeScript** — linguagem de programação.
- **Prisma ORM 6** — acesso e gestão da base de dados.
- **MySQL** — sistema de gestão de base de dados.
- **JWT / Passport** — autenticação e autorização.
- **bcryptjs** — proteção de palavras-passe.
- **class-validator** — validação de dados.
- **Vitest** — testes automatizados.
- **Supertest** — testes HTTP.
- **Oxlint** — análise estática do código.

## Arquitetura

O backend está organizado por módulos, seguindo a arquitetura modular do NestJS.

| Módulo | Responsabilidade |
|---|---|
| `auth` | Autenticação e gestão de sessões |
| `customers` | Gestão de clientes |
| `employees` | Gestão de funcionários |
| `orders` | Gestão de encomendas |
| `payments` | Gestão de pagamentos |
| `services` | Gestão dos serviços |
| `prisma` | Ligação à base de dados |
| `common` | Guards, decorators e recursos partilhados |

## Modelo de dados

A base de dados utiliza MySQL e Prisma ORM.

Principais entidades:

- Customer
- Employee
- Service
- Order
- OrderItem
- Payment
- OrderActivity

A aplicação utiliza enums para controlar os perfis de acesso, estados das encomendas, métodos de pagamento e estados dos pagamentos.

## Autenticação e autorização

A autenticação utiliza JSON Web Tokens (JWT).

Existem dois perfis de acesso:

- **ADMIN:** acesso às funcionalidades administrativas.
- **EMPLOYEE:** acesso operacional, com permissões limitadas.

As permissões são verificadas no backend através de Guards e decorators.

As palavras-passe são armazenadas com hash utilizando bcryptjs.

## Endpoints da API

Todos os endpoints protegidos exigem um token JWT no cabeçalho:

```http
Authorization: Bearer <token>
```

### Estado da API

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/` | Verificar disponibilidade da API |

### Autenticação

| Método | Endpoint | Acesso |
|---|---|---|
| POST | `/auth/login` | Público |
| GET | `/auth/profile` | ADMIN |

### Clientes

| Método | Endpoint | Acesso |
|---|---|---|
| GET | `/customers` | ADMIN / EMPLOYEE |
| GET | `/customers/inactive` | ADMIN |
| GET | `/customers/:id` | ADMIN / EMPLOYEE |
| POST | `/customers` | ADMIN / EMPLOYEE |
| PATCH | `/customers/:id` | ADMIN |
| DELETE | `/customers/:id` | ADMIN |
| PATCH | `/customers/:id/activate` | ADMIN |

### Funcionários

Todos os endpoints deste módulo são exclusivos do ADMIN.

| Método | Endpoint |
|---|---|
| GET | `/employees` |
| GET | `/employees/:id` |
| POST | `/employees` |
| PATCH | `/employees/:id` |
| PATCH | `/employees/:id/status` |

### Serviços

| Método | Endpoint | Acesso |
|---|---|---|
| GET | `/services` | ADMIN / EMPLOYEE |
| GET | `/services/:id` | ADMIN / EMPLOYEE |
| POST | `/services` | ADMIN |
| PATCH | `/services/:id` | ADMIN |
| PATCH | `/services/:id/status` | ADMIN |

### Encomendas

Todos os endpoints exigem autenticação JWT.

| Método | Endpoint |
|---|---|
| GET | `/orders` |
| GET | `/orders/:id` |
| POST | `/orders` |
| PATCH | `/orders/:id` |

### Pagamentos

| Método | Endpoint | Acesso |
|---|---|---|
| GET | `/payments` | ADMIN / EMPLOYEE |
| GET | `/payments/:id` | ADMIN / EMPLOYEE |
| POST | `/payments` | ADMIN |
| PATCH | `/payments/:id` | ADMIN |

## Validação e segurança

A API utiliza validação global através do `ValidationPipe` do NestJS, com as seguintes opções:

- `whitelist`: remove propriedades não declaradas nos DTOs.
- `forbidNonWhitelisted`: rejeita propriedades não permitidas.
- `transform`: transforma os dados recebidos para os tipos definidos.

A configuração CORS permite a comunicação com o frontend durante o desenvolvimento.

## Instalação e configuração

### Pré-requisitos

- Node.js
- npm
- MySQL

### 1. Instalar dependências

Na pasta `backend`:

```bash
npm install
```

### 2. Configurar variáveis de ambiente

Criar um ficheiro `.env` na pasta `backend`:

```env
DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/lavandariapro_v2"
JWT_SECRET="your_secret_key"
```

Substituir os valores pelos dados da instalação local.

### 3. Preparar a base de dados

Criar previamente a base de dados MySQL e executar:

```bash
npx prisma migrate deploy
```

Para gerar o Prisma Client:

```bash
npx prisma generate
```

### 4. Carregar dados de demonstração

```bash
npx prisma db seed
```

O seed prepara dados de demonstração, incluindo clientes, funcionários, serviços, encomendas e pagamentos.

**Atenção:** o seed contém credenciais de demonstração definidas no código. Devem ser alteradas antes de qualquer utilização em produção.

### 5. Executar o backend

Desenvolvimento:

```bash
npm run start:dev
```

Produção:

```bash
npm run build
npm run start:prod
```

Por defeito, a API estará disponível em:

```text
http://localhost:3000
```

## Testes automatizados

O backend possui testes unitários e testes end-to-end.

### Testes unitários

```bash
npm run test
```

### Cobertura de testes

```bash
npm run test:cov
```

### Testes end-to-end

```bash
npm run test:e2e -- --run
```

### Resultados

- 155 testes unitários aprovados.
- 78 testes end-to-end aprovados.
- 98,91% de cobertura de statements nos testes unitários.

Os testes end-to-end utilizam dependências simuladas para testar os endpoints sem modificar a base de dados real.

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run start` | Iniciar a aplicação |
| `npm run start:dev` | Executar em modo de desenvolvimento |
| `npm run start:prod` | Executar a versão de produção |
| `npm run build` | Compilar o projeto |
| `npm run lint` | Analisar qualidade do código |
| `npm run test` | Executar testes unitários |
| `npm run test:cov` | Executar testes com cobertura |
| `npm run test:e2e -- --run` | Executar testes end-to-end |

---

Parte integrante do projeto **LavandariaPro**.