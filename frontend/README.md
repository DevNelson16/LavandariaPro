# LavandariaPro — Frontend

Aplicação web desenvolvida para o LavandariaPro, um sistema de gestão de lavandaria. Permite aos administradores e funcionários gerir clientes, serviços, encomendas e pagamentos através de uma interface web.

## Tecnologias

- **React 19** — construção da interface.
- **TypeScript** — tipagem estática.
- **Vite 8** — ferramenta de desenvolvimento e build.
- **React Router 7** — navegação e gestão de rotas.
- **Tailwind CSS 4** — estilização da interface.
- **Axios** — comunicação com a API REST.
- **Oxlint** — análise estática do código.

## Estrutura do projeto

O frontend está organizado por funcionalidades e responsabilidades.

| Diretório | Responsabilidade |
|---|---|
| `assets` | Recursos estáticos |
| `components` | Componentes reutilizáveis |
| `context` | Estado global e autenticação |
| `pages` | Páginas da aplicação |
| `routes` | Proteção e controlo de rotas |
| `services` | Comunicação com a API |
| `types` | Tipos e interfaces TypeScript |

## Funcionalidades

- Autenticação de utilizadores.
- Dashboard com indicadores de gestão.
- Gestão de clientes.
- Gestão de funcionários.
- Gestão de serviços.
- Gestão de encomendas.
- Consulta e gestão de pagamentos.
- Controlo de permissões por perfil.
- Histórico de atividades das encomendas.
- Gestão de sessões e tratamento de autenticação expirada.

## Navegação e permissões

A aplicação utiliza React Router para gerir a navegação.

| Rota | Funcionalidade | Acesso |
|---|---|---|
| `/` | Login | Público |
| `/dashboard` | Dashboard | ADMIN / EMPLOYEE |
| `/orders` | Encomendas | ADMIN / EMPLOYEE |
| `/customers` | Clientes | ADMIN / EMPLOYEE |
| `/services` | Serviços | ADMIN / EMPLOYEE |
| `/payments` | Pagamentos | ADMIN / EMPLOYEE |
| `/employees` | Funcionários | ADMIN |

As rotas protegidas utilizam componentes próprios para verificar a autenticação e as permissões do utilizador.

As operações disponíveis em cada página também respeitam as permissões definidas pelo backend.

## Autenticação e comunicação com a API

A comunicação com o backend é realizada através do Axios.

O token JWT é armazenado no `sessionStorage` e enviado automaticamente no cabeçalho `Authorization` dos pedidos autenticados.

Quando a API devolve uma resposta HTTP 401 numa sessão autenticada, a aplicação:

1. Remove os dados de autenticação armazenados.
2. Identifica que a sessão expirou.
3. Redireciona o utilizador para o login.
4. Apresenta uma mensagem a informar que deve iniciar sessão novamente.

A aplicação comunica com o backend através da variável de ambiente `VITE_API_URL`.

## Instalação e configuração

### Pré-requisitos

- Node.js
- npm
- Backend do LavandariaPro em execução.

### 1. Instalar dependências

Na pasta `frontend`:

```bash
npm install
```

### 2. Configurar a variável de ambiente

Criar um ficheiro `.env` na pasta `frontend`:

```env
VITE_API_URL=http://localhost:3000
```

Esta variável define o endereço da API.

### 3. Executar em desenvolvimento

```bash
npm run dev
```

Por defeito, a aplicação estará disponível em:

```text
http://localhost:5173
```

## Build de produção

Para verificar os tipos TypeScript e gerar a versão de produção:

```bash
npm run build
```

Para visualizar localmente a versão compilada:

```bash
npm run preview
```

## Análise de código

Para executar o Oxlint:

```bash
npm run lint
```

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Iniciar o servidor de desenvolvimento |
| `npm run build` | Verificar e compilar a aplicação |
| `npm run preview` | Pré-visualizar a versão de produção |
| `npm run lint` | Analisar qualidade do código |

---

Parte integrante do projeto **LavandariaPro**.