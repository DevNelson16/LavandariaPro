# LavandariaPro

Sistema web full-stack para gestão de uma lavandaria, desenvolvido para centralizar a gestão de clientes, funcionários, serviços, encomendas e pagamentos.

A aplicação disponibiliza uma interface de gestão com controlo de acessos por perfil, acompanhamento do estado das encomendas e histórico de atividades.

## Funcionalidades

- **Autenticação:** login com JWT e controlo de sessões.
- **Dashboard:** visualização de indicadores da atividade.
- **Clientes:** registo, consulta, atualização e gestão do estado dos clientes.
- **Funcionários:** gestão de funcionários e respetivos perfis de acesso.
- **Serviços:** gestão de serviços, descrições e preços.
- **Encomendas:** criação, consulta e atualização de encomendas.
- **Pagamentos:** registo e acompanhamento de pagamentos.
- **Histórico de atividades:** registo de alterações realizadas nas encomendas.

## Perfis de acesso

A aplicação possui dois níveis de acesso:

| Funcionalidade | ADMIN | EMPLOYEE |
|---|:---:|:---:|
| Consultar dashboard | ✓ | ✓ |
| Consultar clientes | ✓ | ✓ |
| Registar clientes | ✓ | ✓ |
| Editar clientes | ✓ | — |
| Gerir funcionários | ✓ | — |
| Consultar serviços | ✓ | ✓ |
| Gerir serviços | ✓ | — |
| Consultar encomendas | ✓ | ✓ |
| Criar encomendas | ✓ | ✓ |
| Atualizar estado das encomendas | ✓ | ✓ |
| Consultar pagamentos | ✓ | ✓ |
| Gerir pagamentos | ✓ | — |

## Tecnologias utilizadas

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- React Router 7
- Axios

### Backend
- Node.js
- NestJS 12
- TypeScript
- Prisma ORM 6
- MySQL
- JWT / Passport
- bcryptjs
- class-validator
- class-transformer

### Testes e qualidade
- Vitest
- Supertest
- V8 Coverage
- Oxlint

## Arquitetura

O projeto está organizado em duas aplicações independentes:

```text
LavandariaPro/
│
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   │
│   ├── src/
│   │   ├── auth/
│   │   ├── customers/
│   │   ├── employees/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── services/
│   │   ├── common/
│   │   └── prisma/
│   │
│   └── README.md
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── routes/
│   │   ├── services/
│   │   └── types/
│   │
│   └── README.md
│
└── README.md
```

## Pré-requisitos

Antes de executar o projeto, é necessário ter instalado:

- Node.js
- npm
- MySQL
- Git

## Instalação e execução

### 1. Clonar o repositório

```bash
git clone https://github.com/DevNelson16/LavandariaPro.git
cd LavandariaPro
```

### 2. Configurar o backend

```bash
cd backend
npm install
```

Criar o ficheiro `.env` na pasta `backend`, com as seguintes variáveis:

```env
DATABASE_URL="mysql://USER:PASSWORD@localhost:3306/lavandariapro_v2"
JWT_SECRET="your_secret_key"
```

Configurar a base de dados MySQL e executar as migrações:

```bash
npx prisma migrate deploy
```

Para carregar os dados de demonstração:

```bash
npx prisma db seed
```

Iniciar o servidor:

```bash
npm run start:dev
```

O backend estará disponível em:

```text
http://localhost:3000
```

### 3. Configurar o frontend

Num novo terminal:

```bash
cd frontend
npm install
```

Criar o ficheiro `.env` na pasta `frontend`:

```env
VITE_API_URL=http://localhost:3000
```

Iniciar a aplicação:

```bash
npm run dev
```

O frontend estará disponível em:

```text
http://localhost:5173
```

## Testes

O backend possui testes unitários, testes de integração e testes end-to-end.

Executar os testes unitários:

```bash
npm run test
```

Executar os testes com cobertura:

```bash
npm run test:cov
```

Executar os testes end-to-end:

```bash
npm run test:e2e -- --run
```

### Resultados dos testes

- 155 testes unitários.
- 78 testes end-to-end.
- 233 testes aprovados.
- 98,91% de cobertura de statements nos testes unitários.

Os testes end-to-end utilizam serviços simulados para isolar a aplicação, sem modificar a base de dados real.

## Segurança

- Autenticação baseada em JWT.
- Palavras-passe protegidas com bcrypt.
- Controlo de acesso baseado em funções (RBAC).
- Proteção de rotas no frontend.
- Guards de autenticação e autorização no backend.
- Validação de dados através de DTOs.
- Variáveis de ambiente excluídas do controlo de versões.

## Autor

**Nelson Geovetty Jaime**

- GitHub: [DevNelson16](https://github.com/DevNelson16)
- LinkedIn: [Nelson Geovetty Jaime](https://www.linkedin.com/in/nelson-geovetty-jaime/)
- Portefólio: [devnelson.netlify.app](https://devnelson.netlify.app)