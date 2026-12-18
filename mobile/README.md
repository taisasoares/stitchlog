# StitchLog Mobile

Aplicativo para iPhone e Android com React Native, Expo e TypeScript. Ele usa a mesma API do web e
tem as mesmas funcionalidades: conta, biblioteca de receitas, editor com materiais e passo a
passo, acompanhamento da produção, listas pessoais e lixeira.

| Tecnologia | Uso |
|---|---|
| Expo SDK 58, React Native 0.88, React 19 | Base do aplicativo |
| Expo Router | Rotas por arquivos em `src/app/` |
| Axios | Cliente da API |
| `expo-secure-store` | Token e usuário da sessão |
| `expo-image`, `expo-image-picker`, `expo-image-manipulator` | Capas das receitas |
| `react-native-reorderable-list` | Reordenar as listas de categorias, tags e materiais por arraste |
| `react-native-keyboard-controller` | Formulários sem o teclado cobrindo os campos |

## Como executar

O aplicativo foi desenvolvido e testado em um **iPhone com o Expo Go**. Não há build nativo nem
publicação em loja. Android é aceito pelo projeto, mas não foi testado.

Pré-requisitos: Node.js 22 ou compatível, a API em execução (veja o [`README.md`](../README.md)
da raiz) e o app **Expo Go** instalado no iPhone.

```bash
cd mobile
npm install
cp .env.example .env.local
```

A API roda no computador, então o iPhone precisa de um endereço que chegue até ela. O caminho
mais simples é um túnel:

1. Com a API na porta `3000`, abra um túnel público para ela, por exemplo
   `cloudflared tunnel --url http://localhost:3000`. O comando mostra um endereço
   `https://<nome>.trycloudflare.com`, que **muda a cada execução**.
2. Em `mobile/.env.local`, informe esse endereço **terminando em `/api`**:

   ```dotenv
   EXPO_PUBLIC_API_URL=https://<nome>.trycloudflare.com/api
   ```

3. Inicie o Metro com túnel (exige uma conta Expo, com `npx expo login`):

   ```bash
   npm run tunnel
   ```

4. Escaneie o QR code com a câmera do iPhone e abra no Expo Go.

Depois de mudar o `.env.local`, reinicie com `npm run tunnel -- --clear`.

Para emulador ou navegador na mesma máquina, use `npm start` (só `localhost`) e deixe
`EXPO_PUBLIC_API_URL=http://localhost:3000/api`, o valor de `.env.example`.

Contas de exemplo da seed da API: `taisa@example.com` e `gabriel@example.com`, senha
`stitchlog123`.

## Comandos

```bash
npm start         # Metro só em localhost
npm run tunnel    # Metro com túnel, para o iPhone
npm run typecheck
npm run lint
npm run export    # gera o bundle iOS, serve de checagem de build
```

Os scripts usam `--no-turbofan` e um único worker, o que evita falhas do V8 em WSL2.

## Telas

| Rota em `src/app/` | Tela |
|---|---|
| `(auth)/login`, `(auth)/register` | Entrar e criar conta |
| `(app)/(tabs)/index` | Receitas: busca, filtros, ordenação, favoritas e botão **+** |
| `(app)/(tabs)/executions` | Produções em andamento e concluídas |
| `(app)/(tabs)/settings` | Menu de configurações, tema e sair |
| `(app)/recipes/[id]` | Detalhes, materiais, passo a passo, iniciar produção, lixeira |
| `(app)/recipes/new`, `recipes/[id]/edit` | Editor de receita |
| `(app)/executions/[id]` | Acompanhamento: carreiras, repetições, unidades, linha do tempo |
| `(app)/settings/profile`, `security`, `lists`, `trash` | Perfil, senha e exclusão da conta, categorias/tags/materiais, lixeira |

### Editor de receita

Título, categoria, dificuldade, tags, descrição, capa, materiais e passo a passo (seções, carreiras,
orientações, blocos, grupos e pontos personalizados). Nada é gravado até **Salvar**; sair com
alterações pendentes pede confirmação e, se a sessão expirar, elas são mantidas até um novo login.
A ordem dos itens muda pelas setas de subir e descer. Fotos HEIC ou acima de 5 MB são convertidas
e reduzidas antes do envio.

## Organização de `src/`

| Pasta | Conteúdo |
|---|---|
| `app/` | Rotas do Expo Router; grupos `(auth)` e `(app)` protegidos por `Stack.Protected` |
| `features/` | `recipes/`, `materials/`, `content/` (passo a passo), `executions/`, `settings/` |
| `components/` | `ui/` (campos, botões, diálogos, painéis) e `auth/` |
| `auth/` | Sessão: login, logout, expiração e `keepWork` |
| `hooks/` | `useAsync`, `useInfiniteList`, `useFavorites`, `useReloadOnFocus` |
| `services/` | Chamadas à API (`apiClient` e um arquivo por recurso) e avisos (`notify`) |
| `theme/` | Cores claro e escuro, preferência do tema e fontes |

## Código compartilhado

O mobile reaproveita código em vez de repetir regras, por dois atalhos configurados em
`metro.config.js` e `tsconfig.json`:

- `@shared/` aponta para `../backend/src/` (limites de campos e imagem);
- `@web/` aponta para `../web/src/` (tipos, `domain/`, numeração e percursos do passo a passo,
  `contentEdits`, `instructionDrafts`, `recipeFormValues`, `chainEffect` e `positionDetails`).

Por isso o mobile precisa das pastas `backend/` e `web/` ao lado. Esses arquivos não podem
depender de DOM, Vite nem Node; veja a nota em [`web/README.md`](../web/README.md).

## Sessão e imagens

- O token e o usuário ficam no `expo-secure-store`. Um `401` encerra a sessão só se a requisição
  usava o token atual; um `403`, como senha atual errada, não derruba a sessão.
- As capas exigem autenticação, então o `expo-image` envia o cabeçalho `Authorization` e usa uma
  `cacheKey` que muda quando a capa é trocada.

## Limitações

- O ícone e a splash (novelo da marca) só aparecem em um build próprio; o Expo Go mostra os dele.
- Sem APK, build na nuvem ou publicação.
- Não há testes automatizados no mobile, como no web: a checagem é `typecheck`, `lint`, `export` e
  o roteiro manual no aparelho.

## Problemas comuns

| Sintoma | Causa e solução |
|---|---|
| "a rota [POST] /login não existe" | O endereço em `EXPO_PUBLIC_API_URL` está sem `/api` no fim |
| Erro `530` | O túnel da API foi reiniciado e o endereço mudou: atualize o `.env.local` e rode `npm run tunnel -- --clear` |
| "Couldn't create a signed tunnel URL" | Falta entrar na conta Expo: `npx expo login` |
| Metro encerra com erro do V8 | Falha intermitente em WSL2; execute o comando de novo |
| Imagens não aparecem após trocar a URL | Reinicie com `--clear` |
