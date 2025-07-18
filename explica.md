# Arquitetura de Leitura e Escrita do Jogo

Este documento detalha a arquitetura de dados do aplicativo, projetada para ser segura, eficiente e em tempo real, utilizando Next.js Server Actions e Firebase.

## Visão Geral da Arquitetura

O sistema se baseia em um princípio fundamental de separação de responsabilidades:

*   **Escritas (Writes):** Todas as modificações no estado do jogo (criar, entrar, jogar uma carta, votar) são feitas exclusivamente através de **Next.js Server Actions**. Isso garante que a lógica crítica e as credenciais de administrador rodem apenas no servidor, de forma segura.

*   **Leituras (Reads):** A atualização do estado do jogo na interface dos jogadores é feita através de **escutas em tempo real (real-time listeners)** do Firestore (`onSnapshot`). Isso permite que todos os clientes recebam as atualizações instantaneamente, sem a necessidade de recarregar a página ou fazer requisições repetidas (polling).

---

## Fluxograma Detalhado

### 1. Autenticação e Preparação (Client-Side)

*   **Onde:** `src/app/page.tsx`, `src/lib/firebase.ts`
*   **Fluxo:**
    1.  Quando um usuário acessa o aplicativo, o **Firebase Client SDK** (`src/lib/firebase.ts`) é inicializado no navegador.
    2.  O `onAuthStateChanged` verifica se o usuário está logado. Se não estiver, ele é **automaticamente logado de forma anônima** com `signInAnonymously(auth)`.
    3.  Este processo fornece um `User ID` único e seguro para o jogador, que é essencial para identificá-lo em todas as operações futuras do jogo.
    4.  Com um `User ID` em mãos, o cliente está pronto para interagir com o backend.

### 2. Escrita de Dados: Ação do Jogador (Client -> Server)

*   **Onde:** Componentes da UI (ex: `src/app/page.tsx`) e Funções de Serviço (ex: `src/lib/game-service.ts`).
*   **Fluxo:**
    1.  **Ação do Usuário:** O jogador realiza uma ação na interface, como clicar em "Criar Jogo", "Iniciar Jogo" ou "Enviar Carta".
    2.  **Chamada da Função:** O componente da UI (React) chama uma função de serviço importada diretamente, como `createGame(player)`.
    3.  **Execução da Server Action:** A função `createGame` reside no arquivo `src/lib/game-service.ts`, que é marcado com a diretiva `'use server';`. Isso instrui o Next.js a executar este código **exclusivamente no servidor**, de forma transparente para o desenvolvedor.
    4.  **Lógica de Backend:** Dentro da Server Action, o **Firebase Admin SDK** (`src/lib/firebase-admin.ts`) é utilizado. O Admin SDK é inicializado com credenciais de serviço que possuem privilégios elevados para modificar o banco de dados com segurança.
    5.  **Atualização no Firestore:** A função executa a operação de escrita no Firestore, como `db.collection('games').doc(gameId).set(...)` ou `.update(...)`. Por exemplo, ela pode adicionar um novo jogador ao array `players` ou mudar o `status` do jogo.

### 3. Leitura de Dados: Atualização em Tempo Real (Server -> Client)

*   **Onde:** Componentes da UI que precisam de dados ao vivo, como `src/app/game/[gameId]/page.tsx` e `src/app/lobby/[gameId]/page.tsx`.
*   **Fluxo:**
    1.  **Montagem do Componente:** Quando uma página de jogo ou lobby é carregada, um `useEffect` é disparado no cliente.
    2.  **Inscrição no Firestore:** Dentro do `useEffect`, a função `onSnapshot` do Firebase Client SDK é chamada para "escutar" as mudanças em um documento de jogo específico (`doc(db, 'games', gameId)`).
    3.  **Recebimento de Dados:**
        *   Imediatamente após a inscrição, o `onSnapshot` retorna o estado atual completo do documento do jogo.
        *   A partir daí, sempre que qualquer campo naquele documento for alterado no backend (pela Server Action de qualquer jogador), o Firestore **envia automaticamente** o novo estado do documento para **todos os clientes inscritos** nesta escuta.
    4.  **Atualização da UI:** O callback do `onSnapshot` recebe os novos dados e os usa para atualizar o estado do React (`setGame(gameData)`).
    5.  **Re-renderização:** O React reage à mudança de estado e re-renderiza a interface com as informações mais recentes, mostrando o progresso do jogo para todos os jogadores em tempo real (ex: um novo jogador aparecendo no placar).
    6.  **Limpeza:** Quando o jogador sai da página, a função de limpeza do `useEffect` cancela a inscrição (`unsubscribe()`), o que interrompe a escuta, evitando vazamentos de memória e cobranças desnecessárias do Firebase.

---

### Vantagens Desta Arquitetura

*   **Segurança Máxima:** A lógica de alteração de dados e as credenciais de administrador nunca são expostas no cliente. Todas as regras de negócio críticas são validadas e executadas no servidor.
*   **Eficiência e Custo:** `onSnapshot` é muito mais eficiente do que o polling (fazer requisições HTTP a cada X segundos), pois só trafega dados quando há uma mudança real, reduzindo o tráfego de rede e os custos do Firebase.
*   **Código Simplificado:** As Server Actions eliminam a necessidade de criar e gerenciar rotas de API (`/api/some-endpoint`) manualmente. A chamada de uma função de backend se torna tão simples quanto importar uma função.
*   **Experiência em Tempo Real:** Os jogadores veem as ações uns dos outros instantaneamente, criando uma experiência de jogo fluida, conectada e profissional.
