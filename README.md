# 🧶 StitchLog

## Descrição

O StitchLog é uma aplicação para organização e acompanhamento de receitas de crochê. <br>
Cada pessoa mantém a própria biblioteca: cadastra receitas com materiais e passo a passo,
organiza-as e acompanha o progresso enquanto produz uma peça.

O projeto é composto por uma API e dois clientes, web e mobile, todos prontos. O aplicativo
mobile usa a mesma API e tem as mesmas funcionalidades do web.

## Telas

![Biblioteca de receitas](docs/images/stitchlog.png)

![Detalhes de uma receita](docs/images/stitchlog_detalhes.png)

## Documentação

- [Arquitetura, regras do domínio e modelo de dados](docs/arquitetura.md)
- [Modelo conceitual](docs/modeloConceitual.drawio.xml): diagrama de classes UML (abrir no [diagrams.net](https://app.diagrams.net))
- [Aplicativo mobile: execução, telas e organização](mobile/README.md)
- [Autenticação no Postman](docs/authentication-postman.md)
- OpenAPI: `http://localhost:3000/api-docs`, com a API em execução

## Funcionalidades

### MVP

**1. Usuários** <br>
1.1 Cadastro de conta <br>
1.2 Login e autenticação <br>
1.3 Editar nome, e-mail e senha <br>
1.4 Excluir a própria conta (trocar e-mail ou senha e excluir pedem a senha atual)

**2. Receitas** <br>
2.1 Criar, visualizar e editar receitas <br>
2.2 Mover para a lixeira, restaurar ou excluir de vez <br>
2.3 Adicionar, trocar e remover a foto de capa <br>
2.4 Informar dificuldade, categoria (opcional) e descrição <br>
2.5 Adicionar tags

**3. Materiais** <br>
3.1 Cadastrar os materiais de cada receita <br>
3.2 Informar quantidade (opcional) e observações <br>
3.3 Ordenar por arrastar e soltar

**4. Passo a passo** <br>
4.1 Dividir a receita em seções, que podem ter várias unidades <br>
4.2 Criar carreiras com pontos, ações e grupos repetidos <br>
4.3 Criar orientações, a concluir ou informativas <br>
4.4 Repetir blocos de carreiras, por quantidade ou até uma condição <br>
4.5 Definir pontos próprios no glossário da receita <br>
4.6 Reordenar etapas, com numeração automática das carreiras

**5. Execução da receita** <br>
5.1 Iniciar uma receita <br>
5.2 Avançar, voltar e saltar entre carreiras e instruções <br>
5.3 Salvar automaticamente o ponto em que a pessoa parou <br>
5.4 Retomar depois, reiniciar uma unidade e ser avisada de que a receita mudou <br>
5.5 Ver a linha do tempo das carreiras e orientações concluídas <br>
5.6 Concluir ou desmarcar em cadeia, com confirmação, dentro da seção e unidade

**6. Organização** <br>
6.1 Listar e pesquisar receitas <br>
6.2 Filtrar por categoria, dificuldade e tags <br>
6.3 Favoritar receitas <br>
6.4 Gerenciar e reordenar categorias, tags e materiais <br>
6.5 Ordenar as receitas por data, nome ou dificuldade <br>
6.6 Carregar receitas e projetos aos poucos, conforme a rolagem

**7. Progresso** <br>
7.1 Visualizar e pesquisar projetos em andamento e concluídos <br>
7.2 Visualizar o percentual de conclusão (indisponível enquanto houver repetição de carreiras em aberto)

### Funcionalidades futuras

**8. Histórico de execução** <br>
8.1 Registrar sessões de execução <br>
8.2 Registrar quando e quanto tempo a pessoa trabalhou em uma receita <br>
8.3 Exibir o tempo total dedicado a cada receita

**9. Anotações** <br>
9.1 Adicionar anotações pessoais durante a execução

**10. Conquistas** <br>
10.1 Sistema de conquistas baseado no progresso

**11. Alcance** <br>
11.1 Compartilhamento, comunidade e importação de receitas <br>
11.2 Recuperação de senha

## Configuração e execução

### Pré-requisitos

- Node.js 22 ou versão compatível
- PostgreSQL em execução, com um banco de desenvolvimento criado

### Backend

```bash
cd backend
npm install
```

Crie `backend/.env` (ignorado pelo Git) a partir do exemplo e ajuste os valores:

```bash
cp .env.example .env
```

```bash
npm run migrate   # aplica as migrations pendentes
npm run seed      # opcional: dados de exemplo
npm run dev       # ou `npm start`, sem observar arquivos
```

> **Atenção:** a seed apaga os dados da aplicação antes de inserir os exemplos. Por isso ela só
> roda em um banco local fora de produção (`ALLOW_SEED=true` libera os demais casos).

O esquema do banco está em `backend/migrations/001_schema.sql`; mudanças futuras entram em
arquivos numerados a seguir. Um banco criado com as migrations antigas precisa ser apagado e
criado de novo.

A seed cria duas contas, `taisa@example.com` e `gabriel@example.com`, ambas com a senha
`stitchlog123`, cada uma com a própria biblioteca.

### Web

Em outro terminal:

```bash
cd web
npm install
cp .env.example .env
npm run dev
```

A aplicação fica em `http://localhost:5173` e encaminha `/api` para `http://localhost:3000`.
Mais detalhes em [`web/README.md`](web/README.md).

### Mobile

Aplicativo Expo para iPhone (testado com o Expo Go). Com a API em execução e acessível pelo
aparelho, normalmente por um túnel:

```bash
cd mobile
npm install
cp .env.example .env.local   # informe EXPO_PUBLIC_API_URL, terminando em /api
npm run tunnel
```

Escaneie o QR code com a câmera do iPhone. O passo a passo completo está em
[`mobile/README.md`](mobile/README.md).

## Endpoints

Todos exigem `Authorization: Bearer <token>`, **exceto** `POST /api/users` e `POST /api/login`.
Recursos de outra conta respondem `404`. Os formatos de entrada e saída estão no OpenAPI.

| Método | Endpoint | Função |
|---|---|---|
| POST | `/api/login` | Autentica e devolve o token |
| POST | `/api/users` | Cadastra uma conta |
| GET, PUT, DELETE | `/api/users/:id` | A própria conta |
| GET, POST | `/api/recipes` | Lista em páginas (filtros, `sort`, `limit`, `offset`) e cadastra receitas |
| GET, PUT, DELETE | `/api/recipes/:id` | Consulta, edita e move para a lixeira |
| GET, PUT, DELETE | `/api/recipes/:id/image` | Foto de capa (JPEG, PNG ou WebP, até 5 MB) |
| GET | `/api/recipes/:recipeId/content` | Passo a passo com a numeração das carreiras |
| GET | `/api/stitch-types` | Catálogo de pontos |
| GET, POST | `/api/categories`, `/api/tags`, `/api/materials` | Lista e cadastra |
| GET, PUT, DELETE | `/api/categories/:id`, `/api/tags/:id`, `/api/materials/:id` | Consulta, edita e exclui |
| PUT | `/api/categories/order`, `/api/tags/order`, `/api/materials/order` | Define a ordem de exibição |
| GET | `/api/recipes/:recipeId/tags` | Tags da receita |
| POST, DELETE | `/api/recipes/:recipeId/tags/:tagId` | Associa e desassocia uma tag |
| GET, POST | `/api/recipes/:recipeId/materials` | Materiais da receita |
| PUT, DELETE | `/api/recipes/:recipeId/materials/:materialId` | Altera ou desvincula um material |
| GET | `/api/users/:userId/favorites` | Receitas favoritas |
| POST, DELETE | `/api/users/:userId/favorites/:recipeId` | Marca e desmarca favorita |
| GET | `/api/trash/recipes` | Lixeira |
| POST | `/api/trash/recipes/:id/restore` | Restaura |
| DELETE | `/api/trash/recipes/:id` | Exclui de vez |
| GET, POST | `/api/executions` | Lista em páginas (`status`, `search`, `recipeId`, `limit`, `offset`) e inicia |
| GET, DELETE | `/api/executions/:id` | Consulta e exclui |
| GET | `/api/executions/:id/timeline` | Carreiras e orientações concluídas, por data |
| GET | `/api/executions/:id/progress` | Itens concluídos e percentual |
| GET | `/api/executions/:id/state` | Estado completo para retomar |
| POST | `/api/executions/:id/actions` | Aplica uma ação (avançar, voltar, concluir…) |

`POST` e `PUT /api/recipes` aceitam `tagIds`, `materials` e `content` e gravam tudo em uma
única transação. Veja [a arquitetura](docs/arquitetura.md#gravação-das-receitas).

Exemplo:

```bash
curl -X POST http://localhost:3000/api/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"taisa@example.com","password":"stitchlog123"}'

curl http://localhost:3000/api/recipes -H 'Authorization: Bearer <token>'
```

No Swagger UI, execute `POST /api/login`, copie o `token`, clique em **Authorize** e informe
somente o JWT.

## Verificação e testes

Backend:

```bash
cd backend
npm run typecheck
npm test
npm run build
```

`npm test` faz a checagem de tipos e roda os testes. Ele não conecta ao banco, mas precisa que
`DATABASE_URL` e `JWT_SECRET` estejam definidos (o `backend/.env` basta).

Isolamento entre contas, persistência e transações são testados contra um PostgreSQL de verdade
e aparecem como ignorados sem `TEST_DATABASE_URL`. O banco informado serve só para conectar: os
testes criam bancos próprios e os apagam ao terminar, por isso o usuário precisa de `CREATEDB`:

```bash
TEST_DATABASE_URL=postgresql://usuario:senha@localhost:5432/postgres npm test
```

Web:

```bash
cd web
npm run typecheck
npm run lint
npm run build
```

Mobile (sem testes automatizados, como o web):

```bash
cd mobile
npm run typecheck
npm run lint
npm run export
```
## Modelo de dados

```mermaid
erDiagram
    users ||--o{ recipes : "user_id"
    categories |o--o{ recipes : "user_id,category_id"
    recipe_versions |o--o{ recipes : "id,current_version_id"
    users ||--o{ categories : "user_id"
    users ||--o{ tags : "user_id"
    recipes ||--o{ recipe_tags : "user_id,recipe_id"
    tags ||--o{ recipe_tags : "user_id,tag_id"
    users ||--o{ materials : "user_id"
    recipes ||--o{ recipe_materials : "user_id,recipe_id"
    materials ||--o{ recipe_materials : "user_id,material_id"
    recipes ||--o{ executions : "user_id,recipe_id"
    users ||--o{ executions : "user_id"
    recipe_versions ||--o{ executions : "recipe_id,version_id"
    section_steps |o--o{ executions : "version_id,cursor_step_id"
    recipes ||--o{ favorites : "user_id,recipe_id"
    users ||--o{ favorites : "user_id"
    recipes ||--o{ recipe_images : "recipe_id"
    recipes ||--o{ recipe_versions : "recipe_id"
    recipe_versions ||--o{ recipe_sections : "version_id"
    recipe_versions ||--o{ glossary_entries : "version_id"
    recipe_sections ||--o{ section_steps : "version_id,section_id"
    section_steps |o--o{ section_steps : "version_id,section_id,parent_step_id"
    glossary_entries |o--o{ row_instructions : "version_id,glossary_entry_id"
    section_steps ||--o{ row_instructions : "version_id,step_id"
    row_instructions |o--o{ row_instructions : "version_id,step_id,parent_instruction_id"
    stitch_types |o--o{ row_instructions : "stitch_type_id"
    executions ||--o{ execution_rows : "execution_id,version_id"
    section_steps ||--o{ execution_rows : "version_id,step_id"
    row_instructions |o--o{ execution_rows : "version_id,step_id,current_instruction_id"
    row_instructions |o--o{ execution_rows : "version_id,step_id,current_inner_instruction_id"
    row_instructions ||--o{ execution_groups : "version_id,step_id,instruction_id"
    execution_rows ||--o{ execution_groups : "execution_id,version_id,step_id,unit,pass,row_index"
    executions ||--o{ execution_guidances : "execution_id,version_id"
    section_steps ||--o{ execution_guidances : "version_id,step_id"
    executions ||--o{ execution_loops : "execution_id,version_id"
    section_steps ||--o{ execution_loops : "version_id,step_id"
    categories {
        int id PK
        varchar name
        int user_id FK
        int position
    }
    execution_groups {
        int execution_id PK, FK
        int version_id FK
        int step_id PK, FK
        int unit PK, FK
        int pass PK, FK
        int row_index PK, FK
        int instruction_id PK, FK
        int repetitions
        bool condition_met
    }
    execution_guidances {
        int execution_id PK, FK
        int version_id FK
        int step_id PK, FK
        int unit PK
        int pass PK
        timestamptz completed_at
    }
    execution_loops {
        int execution_id PK, FK
        int version_id FK
        int step_id PK, FK
        int unit PK
        int rounds
        bool ended
    }
    execution_rows {
        int execution_id PK, FK
        int version_id FK
        int step_id PK, FK
        int unit PK
        int pass PK
        int row_index PK
        varchar status
        int current_instruction_id FK
        int current_inner_instruction_id FK
        int current_repetition
        timestamptz completed_at
    }
    executions {
        int id PK
        int user_id FK
        int recipe_id FK
        varchar status
        int progress
        timestamptz started_at
        timestamptz updated_at
        timestamptz completed_at
        int version_id FK
        int revision
        int cursor_step_id FK
        int cursor_unit
        int cursor_pass
        int cursor_row
    }
    favorites {
        int user_id PK, FK
        int recipe_id PK, FK
        timestamptz created_at
    }
    glossary_entries {
        int id PK
        int version_id FK
        varchar node_key
        int position
        varchar term
        varchar abbreviation
        varchar definition
    }
    materials {
        int id PK
        varchar name
        int user_id FK
        int position
    }
    recipe_images {
        int recipe_id PK, FK
        varchar filename
        varchar mime_type
        timestamptz updated_at
    }
    recipe_materials {
        int recipe_id PK, FK
        int material_id PK, FK
        int quantity
        varchar notes
        int user_id FK
        int position
    }
    recipe_sections {
        int id PK
        int version_id FK
        varchar node_key
        int position
        varchar name
        int units
        varchar note
    }
    recipe_tags {
        int recipe_id PK, FK
        int tag_id PK, FK
        int user_id FK
    }
    recipe_versions {
        int id PK
        int recipe_id FK
        int version_number
    }
    recipes {
        int id PK, FK
        varchar title
        text description
        varchar difficulty
        timestamptz created_at
        int user_id FK
        int category_id FK
        timestamptz deleted_at
        int current_version_id FK
    }
    row_instructions {
        int id PK
        int version_id FK
        int step_id FK
        int parent_instruction_id FK
        varchar node_key
        int position
        varchar kind
        int stitch_type_id FK
        int glossary_entry_id FK
        int quantity
        varchar text
        bool same_point
        varchar repeat_mode
        int repeat_count
        varchar condition_text
        varchar note
    }
    section_steps {
        int id PK
        int version_id FK
        int section_id FK
        int parent_step_id FK
        varchar node_key
        int position
        varchar kind
        int row_count
        int expected_stitches
        varchar repeat_mode
        int repeat_count
        varchar condition_text
        varchar text
        bool requires_completion
        varchar note
    }
    stitch_types {
        int id PK
        varchar abbreviation
        varchar name
    }
    tags {
        int id PK
        varchar name
        int user_id FK
        int position
    }
    users {
        int id PK
        varchar name
        varchar email
        timestamptz created_at
        text password_hash
    }
```