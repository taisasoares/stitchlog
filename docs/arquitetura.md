# Arquitetura do StitchLog

## Visão geral

| Pasta | Conteúdo |
|---|---|
| `backend/` | API em Node.js, TypeScript e Express 5, com PostgreSQL pelo driver `pg`, sem ORM |
| `web/` | Aplicação React 19 com Vite |
| `mobile/` | Aplicativo React Native com Expo e Expo Router, para iPhone e Android |

O StitchLog é uma **biblioteca pessoal**: cada pessoa vê e altera somente os próprios dados.
Não há compartilhamento, comunidade nem importação de receitas.

## Camadas do backend

```text
Route → Controller → Service → Repository → PostgreSQL
```

- **Controller:** valida a entrada e traduz HTTP. Só lança o erro: o Express 5 o encaminha ao
  tratador central, sem `try/catch`.
- **Service:** regras de negócio. Recebe as dependências no construtor, para os testes usarem
  substitutos.
- **Repository:** consultas SQL.

| Módulo em `backend/src/` | Responsabilidade |
|---|---|
| `auth/`, `users/` | Login, token JWT e a própria conta |
| `access/` | Regra única de acesso a uma receita |
| `recipes/`, `recipe-images/` | Receitas, filtros e foto de capa |
| `images/` | Upload, validação e arquivos das imagens de capa |
| `named-catalog/` | CRUD e ordenação comuns de categorias, tags e materiais |
| `categories/`, `tags/`, `materials/`, `favorites/` | Organização pessoal |
| `trash/` | Lixeira de receitas |
| `recipe-content/` | Passo a passo: modelo, validação, numeração e persistência |
| `stitch-types/` | Catálogo fixo de pontos |
| `executions/` | Acompanhamento de uma receita em andamento |
| `errors/` | `AppError`, tratamento de erros e violações de restrição do banco |
| `http/` | Leitura de ids, paginação e usuário autenticado, comum aos controllers |
| `testing/` | Apoio aos testes |

Os routers são listados em `routes.ts`. Os testes de isolamento e de documentação percorrem
essa mesma lista, então uma rota nova sem teste ou sem OpenAPI faz a suíte falhar.

A documentação OpenAPI fica em `backend/docs/`, um arquivo por assunto, reunidos em
`swagger.ts`.

## Organização do web

| Pasta em `web/src/` | Conteúdo |
|---|---|
| `pages/` | Uma por rota; montam as partes de `features/` |
| `features/` | `recipes/`, `materials/`, `content/` (passo a passo), `executions/`, `settings/` |
| `components/` | `ui/` (genéricos: diálogos, campos, listas), `layout/`, `auth/` |
| `hooks/`, `domain/` | Hooks e regras usados por mais de uma área |
| `services/`, `types/` | Chamadas à API e tipos |
| `styles/` | CSS por área; a ordem dos `@import` em `index.css` faz parte da cascata |

A tela de detalhes e o editor usam os mesmos componentes de lista (`MaterialList` e
`StepList`); o editor só acrescenta a alça de arrastar e os botões. Uma mudança de visual
feita neles aparece nas duas.

## Organização do mobile

| Pasta em `mobile/src/` | Conteúdo |
|---|---|
| `app/` | Rotas do Expo Router: `(auth)` (login, cadastro) e `(app)` (abas, receitas, execuções, configurações), escolhidas por `Stack.Protected` conforme a sessão |
| `features/` | `recipes/`, `materials/`, `content/` (passo a passo), `executions/`, `settings/`, com a mesma divisão do web |
| `components/`, `hooks/` | Componentes genéricos (`ui/`) e hooks de dados (`useAsync`, `useInfiniteList`) |
| `services/`, `auth/`, `theme/` | Chamadas à API, sessão e cores claro e escuro |

As telas de detalhes e de edição reaproveitam as regras do web (numeração, validação, rascunhos
de instruções) pelo atalho `@web/`; só a interface é reescrita em componentes nativos. Detalhes de
execução e telas estão em [`mobile/README.md`](../mobile/README.md).

- **Sessão:** token e usuário ficam no armazenamento seguro do aparelho. Um `401` só encerra a
  sessão quando a requisição usava o token ainda atual, para uma resposta atrasada não derrubar um
  login novo. Um `403` (como senha atual errada) não encerra a sessão.
- **Capas:** a rota da imagem exige o token, então o app envia o cabeçalho `Authorization` e muda a
  chave de cache quando a capa é trocada. Fotos HEIC ou acima do limite são convertidas e
  reduzidas antes do envio.
- **Edição pendente:** com alterações não salvas, uma sessão expirada pede novo login sem perder
  o que foi digitado.

## Acesso e isolamento

- Tudo exige token, exceto cadastro de conta, login e a documentação em `/api-docs`.
- O dono vem sempre do token; um `userId` enviado no corpo é ignorado.
- `access/recipe-access.ts` decide quem lê e quem altera uma receita. Hoje as duas regras são
  iguais: ser o dono e a receita não estar na lixeira.
- Um recurso de outra conta responde **404**, para não revelar que existe.
- Trocar e-mail ou senha e excluir a conta exigem a senha atual; errada, responde **403** (um
  401 encerraria a sessão no web).
- O login bloqueia por **15 minutos** depois de **3 tentativas seguidas** com credenciais
  inválidas do mesmo e-mail e IP (`429 TOO_MANY_LOGIN_ATTEMPTS`, com `Retry-After` e `details.retryAfterSeconds`). As telas de
  login desativam o botão, com contagem regressiva, enquanto o e-mail digitado está bloqueado. Um login
  correto zera a contagem. O controle fica em memória (`auth/login-attempts.ts`): reiniciar a
  API libera os bloqueios, e atrás de um proxy `req.ip` é o do proxy.
- O banco reforça a regra com chaves estrangeiras compostas com `user_id`: não é possível ligar
  a receita de uma pessoa à categoria, tag ou material de outra.
- Nomes de categoria, tag e material são únicos **por conta**, sem diferenciar maiúsculas.

## Gravação das receitas

`POST` e `PUT /api/recipes` aceitam, junto dos dados básicos, `tagIds`, `materials` e `content`.
Tudo é gravado em uma única transação (`transaction.ts`): ou entra tudo, ou nada. A imagem é
enviada ou removida à parte, em `/api/recipes/:id/image`, depois que a receita é salva.

Na edição, `content.baseVersionId` informa a versão que foi carregada. Se a receita mudou nesse
meio tempo, a resposta é `409 RECIPE_CONTENT_CONFLICT`.

## Exclusão

- Excluir uma receita a move para a lixeira (`recipes.deleted_at`). Ela some das listas, junto
  com suas execuções, e volta intacta ao ser restaurada. Não há expurgo automático.
- "Excluir de vez" apaga os registros e o arquivo da imagem.
- Excluir uma categoria deixa as receitas "Sem categoria"; excluir uma tag remove os vínculos.
- Um material usado em alguma receita, inclusive na lixeira, não pode ser excluído.
- Em `001_schema.sql`, não mude a ordem das chaves estrangeiras do fim do arquivo: as cascatas
  seguem a ordem de criação, e as receitas precisam sair antes das categorias e dos materiais.

## Ordem dos catálogos

Categorias, tags e materiais aparecem, em todo o app, na ordem definida pela pessoa
(`position`). Itens novos entram no fim. `PUT /api/categories/order` (e o equivalente de tags e
materiais) recebe todos os IDs da conta; se a lista estiver desatualizada, a resposta é
`409 CATALOG_ORDER_OUTDATED`. A ordem dos materiais dentro de cada receita é independente.

## Listagens

`GET /api/recipes` e `GET /api/executions` são paginados por `limit` (padrão 12, máximo 100) e
`offset`, e respondem `{ items, total }`. As demais listas vêm inteiras.

- Receitas: filtros, `favorites=true` e `sort`. Sem `sort`, as favoritas vêm pela data em que
  foram marcadas; as demais, pelas mais recentes. Empates sempre têm desempate por data e id.
- Execuções: `status`, `search` (sem diferenciar acentos) e `recipeId`; a resposta traz também
  `counts` por situação.

A paginação é por posição: se a lista mudar em outra aba durante a rolagem, um item pode ser
pulado até recarregar.

## Capa

A imagem é privada. `GET /api/recipes/:id/image` envia `ETag` e `Last-Modified`: o acesso é
conferido a cada pedido e, se o navegador já tem a imagem, a resposta é `304`.

## Passo a passo

```text
Versão
├── Glossário (pontos próprios da receita)
└── Seções (nome, quantidade de unidades)
    └── Etapas
        ├── Carreira ─── Instruções: ponto, ação ou grupo (de pontos e ações)
        ├── Orientação (a concluir ou apenas informativa)
        └── Bloco de carreiras (carreiras e orientações repetidas em sequência)
```

Há um único nível de aninhamento: blocos não contêm blocos e grupos não contêm grupos.

### Quatro formas de repetição

| O que se repete | Onde é informado |
|---|---|
| A seção inteira (ex.: duas asas) | `units` |
| Carreiras idênticas | `rowCount` na carreira |
| Uma sequência de carreiras | `repeat` do bloco |
| Uma sequência de instruções, como `(10 pb, 1 dim) 5x` | `repeat` do grupo |

A repetição pode ser fixa (`count`) ou até uma condição em texto (`until`), como "atingir
20 cm". Nenhuma quantidade é presumida: quem executa informa quando a condição foi atingida.
`samePoint` marca um grupo trabalhado inteiro no mesmo ponto de base.

### Numeração das carreiras

Os números não são armazenados: são calculados pela ordem, a partir da 1ª em cada seção. Por
isso arrastar uma etapa renumera as seguintes. Orientações não consomem número. Depois de uma
repetição condicional, a numeração só é conhecida na execução. Só existem receitas completas;
não há campo para começar em outro número.

### Versões

Os nós de uma versão não são alterados. Mudar o passo a passo cria outra versão; versões sem
execução são apagadas. Uma execução continua na versão em que começou, e a tela avisa que existe
uma mais nova.

## Execução

`executions/execution-navigator.ts` é a entrada de um módulo puro (sem banco e sem HTTP) que
recebe o conteúdo, o estado e uma ação, e devolve o novo estado. As ações estão em
`row-actions.ts` e `loop-actions.ts`. `execution-tracker.ts` aplica isso em uma transação.

- `POST /api/executions` com `recipeId` inicia; receita sem passo a passo responde
  `409 RECIPE_CONTENT_EMPTY`.
- `GET /api/executions/:id/state` devolve tudo o que é preciso para retomar.
- `GET /api/executions/:id/timeline` lista o que está concluído, com as datas. Reflete o
  progresso atual (desmarcar ou reiniciar retira itens); uma carreira concluída sem data entra
  só na contagem.
- `POST /api/executions/:id/actions` recebe `type` e `revision`. Se a revisão estiver
  desatualizada (outra aba ou aparelho), responde `409 EXECUTION_REVISION_CONFLICT`.

Ações: `advance`, `back`, `goto`, `complete_row`, `uncomplete_row`, `complete_guidance`,
`uncomplete_guidance`, `end_condition`, `reopen_condition` e `restart_unit`.

Regras de comportamento:

- `advance` significa "fiz o item atual"; `back` e `goto` só mudam a posição.
- Ao passar do fim com pendências, a posição vai para a primeira pendência.
- Concluir uma carreira ou orientação conclui as anteriores pendentes, e desmarcá-la desmarca
  as posteriores (que voltam ao começo), sempre dentro da mesma seção e unidade. Vale quando o
  item muda de situação: continuar por um já concluído não mexe em outros. O web pede
  confirmação quando há outros afetados (`tracker/chainEffect.ts` calcula quantos).
- A cadeia não encerra repetições até uma condição: só as voltas já abertas são concluídas.
- Concluir uma unidade não conclui as outras.
- O percentual fica nulo enquanto houver repetição de carreiras em aberto.

## Código compartilhado entre backend, web e mobile

O web importa do backend os tipos, a numeração e os percursos do passo a passo
(`recipe-content/`), os limites de entrada (`limits.ts`), os níveis de dificuldade
(`recipes/recipes.constants.ts`) e os tipos do estado de execução
(`executions/execution.types.ts`). Esses arquivos não podem depender de Node, e o build do web
precisa da pasta `backend/` ao lado.

O mobile importa do backend (atalho `@shared/`) os limites de entrada e, do web (atalho `@web/`),
os tipos, o `domain/` (formatação, senha, numeração, execução) e as funções puras do editor
(`contentEdits`, `instructionDrafts`, `recipeFormValues`, `chainEffect`, `positionDetails`). Esses
arquivos do web também não podem depender de DOM, Vite nem React DOM. O mobile precisa de
`backend/` e `web/` ao lado.

## Erros

```json
{ "error": { "code": "INVALID_RECIPE_CONTENT", "message": "…", "details": [] } }
```

`code` é estável e serve para o cliente decidir o que fazer; `message` é para exibição;
`details`, quando existe, aponta os campos inválidos. Corpos de `/api/recipes` aceitam até 1 MB
(`413 PAYLOAD_TOO_LARGE`); as demais rotas, 100 KB.

## Testes

| Tipo | Onde | Precisa de banco |
|---|---|---|
| Regras puras (validação, numeração, navegação) | `*.test.ts` | não |
| Fluxos HTTP com repositórios substitutos | `*.flow.test.ts` | não |
| Isolamento, persistência e transações | `*.db.test.ts` | sim (`TEST_DATABASE_URL`) |
| Documentação OpenAPI × rotas montadas | `docs/swagger.test.ts` | não |

O web não tem testes automatizados; é verificado por checagem de tipos, lint e build.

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

## Fora do escopo atual

Recuperação de senha; limite de tentativas de login; encerrar sessões abertas ao trocar a senha;
paginação da lixeira e dos catálogos; visibilidade, compartilhamento, comunidade e importação de
receitas.
