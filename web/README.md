# StitchLog Web

Aplicação React com TypeScript e Vite para consumir a API do StitchLog.

## Configuração

Copie `.env.example` para `.env` quando precisar alterar os valores locais:

```dotenv
VITE_API_BASE_URL=/api
VITE_API_PROXY_TARGET=http://localhost:3000
```

- `VITE_API_BASE_URL`: prefixo usado pelo cliente Axios.
- `VITE_API_PROXY_TARGET`: endereço do backend usado pelo proxy do Vite em desenvolvimento.

## Comandos

```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
npm run preview
```

Com o backend na porta `3000`, as chamadas `/api` passam pelo proxy local.

## Telas

| Rota | Tela |
|---|---|
| `/login`, `/register` | Entrar e criar conta (públicas) |
| `/recipes` | Biblioteca, com pesquisa, filtros, favoritas e ordenação; tudo fica na URL |
| `/recipes/new`, `/recipes/:id/edit` | Editor de receita |
| `/recipes/:id` | Detalhes, passo a passo e início ou retomada da execução |
| `/executions` | Meus projetos: abas Em andamento e Concluídos, com busca pelo nome |
| `/executions/:id` | Acompanhamento, com roteiro e linha do tempo |
| `/settings` | **Perfil** (nome e e-mail), **Segurança** (senha e exclusão da conta), **Minhas listas** (categorias, tags e materiais, reordenáveis) e **Lixeira** |

## Listas e navegação

- A biblioteca e Meus projetos carregam 12 itens por vez, conforme a rolagem
  (`hooks/useInfiniteList.ts` e `components/ui/InfiniteScroll.tsx`). Há também o botão
  **Carregar mais**.
- **Voltar** retorna à tela anterior (`components/ui/BackLink.tsx`); em um endereço aberto
  direto, vai para a lista correspondente.
- Ao voltar, a rolagem, os itens carregados e as partes abertas são retomados
  (`hooks/useScrollMemory.ts` e `hooks/useHistoryEntryState.ts`). Recarregar a aba esquece isso.

## Autenticação

O token JWT e os dados públicos do usuário ficam no `localStorage`, e o cliente Axios envia o
cabeçalho `Authorization: Bearer <token>`. Todas as telas, exceto login e cadastro, exigem
sessão. **Sair da conta**, ou uma resposta `401`, encerra a sessão. A exceção é o editor com
alterações não salvas: ele continua na tela e a senha é pedida por cima.

Para testar com os dados de exemplo, use `taisa@example.com` e `stitchlog123` depois de rodar
`npm run seed` no backend.

## Editor de receitas

Materiais, seções e etapas são editados em janelas abertas pelo botão **+**. Nada é gravado até
**Salvar**, e a tela avisa antes de sair com alterações pendentes. A ordem muda por arrastar e
soltar, com mouse, toque ou teclado (espaço, setas, espaço), e as carreiras se renumeram.

## Código compartilhado com o backend

O que já está escrito no backend não é repetido aqui:

- tipos, numeração das carreiras e percursos do passo a passo (`../backend/src/recipe-content/`);
- limites dos campos e da imagem (`../backend/src/limits.ts`);
- níveis de dificuldade (`../backend/src/recipes/recipes.constants.ts`);
- tipos do estado de execução (`../backend/src/executions/execution.types.ts`, só tipos).

Por isso o web precisa da pasta `backend/` ao lado para rodar e gerar o build, e esses arquivos
não podem depender de Node. Os imports usam o atalho `@shared/` (`../backend/src/`). Um arquivo novo importado do backend também precisa entrar em
`server.fs.allow`, no `vite.config.ts`.

## Código usado também pelo mobile

O aplicativo `../mobile/` importa arquivos deste projeto pelo atalho `@web/`: `domain/`,
`types/`, `features/content/contentEdits.ts`, `features/content/instructions/instructionDrafts.ts`,
`features/recipes/editor/recipeFormValues.ts` e, em `features/executions/tracker/`,
`chainEffect.ts` e `positionDetails.ts`. Esses arquivos **não podem depender de DOM, Vite, React
DOM nem de `import.meta`** (inclusive os arquivos que eles importam). Lógica de tela, estilos e
componentes continuam só no web.
