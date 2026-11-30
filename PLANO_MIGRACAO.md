# Plano detalhado de modernização do Clube do Livro

> Documento de arquitetura e execução para agentes de inteligência artificial.

Este documento define como modernizar o projeto atual sem perder funcionalidades, dados, permissões, comportamento público ou privacidade.

Não execute ações destrutivas, migrações reais nem instalações automáticas antes de:

1. criar uma cópia de segurança do banco;
2. identificar o projeto Supabase correto;
3. confirmar o ambiente de destino;
4. executar testes em uma cópia ou ambiente de desenvolvimento.

## 1. Objetivo

Modernizar o Clube do Livro mantendo integralmente:

- leitura pública;
- login, cadastro e recuperação de senha;
- perfis públicos e privados;
- diretório de membros;
- painel administrativo;
- livros e encontros;
- resenhas individuais;
- avaliações;
- comentários;
- curtidas;
- respostas;
- indicações;
- votos;
- progresso pessoal;
- metas pessoais;
- edições e paginação individuais;
- métricas agregadas;
- cartões públicos de progresso;
- guia de discussão;
- PWA;
- integrações externas;
- segurança por RLS;
- armazenamento de imagens;
- compatibilidade com o banco Supabase existente.

A modernização deve melhorar:

- organização do código;
- segurança;
- tipagem;
- testabilidade;
- manutenção;
- experiência de carregamento;
- prevenção de erros;
- consistência entre estados da interface;
- execução de validações no frontend e no banco.

A modernização não deve substituir o Supabase por um servidor próprio sem uma necessidade explícita.

## 2. Decisão arquitetural obrigatória

Usar a seguinte combinação:

- Svelte;
- Vite;
- TypeScript;
- Supabase;
- TanStack Query;
- Zod;
- Vitest;
- Testing Library;
- PWA.

Alternativa considerada no planejamento:

- React seria uma opção viável para equipes maiores;
- Next.js não é necessário atualmente;
- Vue seria uma opção intermediária;
- Svelte foi escolhido por manter menos código de estado reativo e ser adequado ao tamanho da aplicação.

Não introduzir Next.js, Astro, Remix, Express, Node.js proprietário ou outra camada de servidor sem uma solicitação explícita posterior.

## 3. Arquitetura final desejada

```text
clube-do-livro/
├── public/
│   ├── favicon.svg
│   ├── icons/
│   ├── manifest.webmanifest
│   └── robots.txt
├── src/
│   ├── app/
│   │   ├── App.svelte
│   │   ├── router.ts
│   │   ├── providers/
│   │   │   └── auth.ts
│   │   └── layouts/
│   ├── components/
│   │   ├── common/
│   │   ├── layout/
│   │   └── feedback/
│   ├── features/
│   │   ├── auth/
│   │   ├── books/
│   │   ├── community/
│   │   ├── profiles/
│   │   ├── reading/
│   │   ├── metrics/
│   │   ├── guide/
│   │   └── admin/
│   ├── services/
│   │   ├── supabase.ts
│   │   ├── books-api.ts
│   │   └── image.ts
│   ├── stores/
│   │   ├── auth.ts
│   │   └── navigation.ts
│   ├── types/
│   │   ├── database.ts
│   │   └── domain.ts
│   ├── schemas/
│   │   ├── auth.ts
│   │   ├── books.ts
│   │   ├── profiles.ts
│   │   └── reading.ts
│   ├── lib/
│   │   ├── format.ts
│   │   ├── dates.ts
│   │   ├── html.ts
│   │   └── genres.ts
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── global.css
│   │   └── components.css
│   └── main.ts
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── .env.example
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── playwright.config.ts
└── README.md
```

Não é necessário reproduzir a árvore acima literalmente. Os nomes podem variar desde que:

- recursos independentes não fiquem misturados em arquivos monolíticos;
- consultas ao banco fiquem centralizadas em services ou repositories;
- componentes não executem SQL diretamente;
- configuração sensível não seja colocada no código versionado;
- o estado global seja limitado ao necessário.

## 4. Por que não usar React ou Next.js agora

O projeto atual não exige SSR, API própria ou renderização no servidor.

Usar Next.js adicionaria complexidade sem resolver o principal problema: organização do estado, tipagem e separação de responsabilidades.

Uma SPA com Svelte continua adequada porque:

- muitas informações dependem de autenticação;
- a navegação já usa páginas internas em uma experiência de página única;
- o backend é hospedado no Supabase;
- o projeto pode ser publicado em uma hospedagem estática;
- não há necessidade imediata de gerar páginas HTML no servidor.

Se SEO público e compartilhamento de páginas individuais forem requisitados no futuro, avaliar SSG ou SSR. Não implementar essa mudança apenas por preferência técnica.

## 5. Tecnologias e instalação

Criar um projeto Vite com:

```bash
npm create vite@latest . -- --template svelte-ts
npm install
npm install @supabase/supabase-js @tanstack/svelte-query zod browser-image-compression
npm install -D vitest @testing-library/svelte @testing-library/jest-dom @playwright/test
npm install -D svelte-check typescript
```

A IA deve:

- verificar a versão disponível do Node.js antes de selecionar versões;
- usar lockfile;
- não instalar dependências desnecessárias;
- não substituir os componentes existentes antes de concluir migração incremental;
- registrar todas as dependências em `package.json`.

PWA pode ser implementado com `vite-plugin-pwa` ou com revisão cuidadosa do service worker atual. A prioridade é manter o comportamento offline dos arquivos estáticos e nunca armazenar dados pessoais ou respostas privadas do Supabase no cache.

## 6. Scripts necessários

O `package.json` deve conter pelo menos:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "check": "svelte-check --tsconfig ./tsconfig.json",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test"
  }
}
```

A IA deve adaptar os nomes ao projeto real, mas não entregar uma aplicação que dependa exclusivamente de scripts não documentados.

## 7. Variáveis de ambiente

Criar `.env.example` sem valores reais:

```dotenv
VITE_SUPABASE_URL=https://SEU-PROJETO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=SUA_CHAVE_PUBLICAVEL
VITE_ADMIN_EMAIL=email-do-administrador@example.com
```

Regras:

- nunca colocar `service_role key`, chave secreta ou senha no frontend;
- a chave publicável não substitui RLS;
- não versionar `.env`;
- permitir `.env.local` em desenvolvimento;
- para produção, configurar variáveis no provedor de hospedagem;
- manter `VITE_ADMIN_EMAIL` sincronizado com `clube_e_admin()` no Supabase.

Não assumir que a variável de ambiente de admin é uma fonte segura. Ela apenas melhora a experiência da interface. O banco continua sendo a autoridade das permissões.

## 8. Migração incremental

Não reescrever todos os arquivos de uma vez.

### Fase 0 — Baseline

Antes de migrar:

1. documentar todas as funções globais;
2. gerar inventário de DOM por ID;
3. documentar todas as consultas Supabase;
4. documentar todas as APIs externas;
5. criar backup do banco;
6. exportar os tipos básicos das tabelas;
7. verificar os fluxos críticos;
8. registrar o comportamento atual.

Fluxos críticos mínimos:

- entrar e sair;
- confirmar cadastro;
- recuperar senha;
- editar perfil;
- restringir visibilidade;
- criar e editar livro como admin;
- criar resenha como membro habilitado;
- avaliar livro;
- comentar;
- responder;
- indicar e votar;
- registrar progresso;
- alterar edição;
- alterar meta;
- publicar cartão;
- retirar cartão;
- validar RLS.

Não iniciar pelo redesign visual.

### Fase 1 — Fundação

- configurar Vite;
- configurar TypeScript;
- criar cliente Supabase;
- carregar tipos gerados;
- configurar Svelte Query;
- criar utilitários de data e texto;
- criar componentes comuns;
- criar gerenciamento de sessão;
- criar componentes de carregamento, erro e confirmação;
- preservar o visual atual por meio do CSS existente.

Não remover o aplicativo antigo até a nova versão completar os fluxos críticos.

### Fase 2 — Tipos do banco

Gerar ou criar `src/types/database.ts` usando o esquema real.

Cobrir pelo menos:

- `perfis_clube`;
- `perfis_clube_detalhes`;
- `clube_visitas_site`;
- `encontros`;
- `guia_clube`;
- `avaliacoes_livro`;
- `comentarios_livro`;
- `curtidas_comentarios_livro`;
- `respostas_comentarios_livro`;
- `indicacoes_livro`;
- `votos_indicacao`;
- `progresso_leitura`;
- `edicoes_leitura`;
- `progresso_leitura_compartilhado`;
- `curtidas_progresso_compartilhado`;
- `comentarios_progresso_compartilhado`;
- `metas_leitura`.

Os tipos devem refletir:

- tipos de chave;
- nullable;
- valores opcionais;
- enums ou unions;
- funções RPC;
- resultados de agregações;
- respostas das APIs externas.

Não usar `as any` como solução padrão.
Não usar `unknown as Tipo` para esconder incertezas.
Se um tipo não puder ser comprovado, validar a estrutura em runtime.

### Fase 3 — Migração de autenticação

Migrar:

- sessão;
- login;
- cadastro;
- confirmação de e-mail;
- recuperação de senha;
- logout;
- perfil básico;
- identificação de admin;
- preferência de publicar resenha;
- atualização do usuário.

Manter os links de redirect configurados no Supabase.

Não permitir que o frontend deduza permissões bancárias apenas pela interface.
Após login, consultar o perfil e privilégios necessários.
Ocultar ações sem permissão não é substituto para RLS.

### Fase 4 — Biblioteca e público

Migrar primeiro:

- leitura atual;
- próximos encontros;
- histórico;
- biblioteca;
- detalhes do livro;
- filtros;
- fotos;
- guia;
- estatísticas públicas;
- busca externa de livros.

Preservar:

- filtros por tipo;
- filtros por status;
- filtros por gênero;
- busca por título;
- busca por autor;
- busca por nome do autor da postagem;
- retorno ao histórico do navegador;
- seleção dos gêneros disponíveis.

As consultas externas devem tratar:

- erro de rede;
- ausência de resultados;
- timeout;
- limite de API;
- resultados malformados;
- combinação e ordenação por relevância;
- limite de 14 itens.

### Fase 5 — Comunidade

Migrar:

- avaliações;
- comentários;
- curtidas;
- respostas;
- indicações;
- votos;
- resenhas individuais;
- moderação administrativa.

Regras obrigatórias:

- uma avaliação por usuário e livro;
- visitante apenas lê conteúdo público;
- só membro conectado cria comentário;
- autor exclui próprio conteúdo;
- admin modera conteúdo público;
- membro habilitado cria resenha individual;
- membro somente edita ou exclui suas próprias resenhas individuais;
- usuário não pode curtir o próprio comentário;
- usuário não pode publicar em nome de outra pessoa;
- texto fornecido pelo usuário deve escapar HTML antes de ser renderizado.

Não interpretar resenhas ou comentários como HTML.

### Fase 6 — Perfis

Migrar:

- próprio perfil;
- diretório;
- visibilidade por campo;
- foto privada;
- preferência de aparecer no diretório;
- URLs assinadas;
- busca por membros;
- perfil público compartilhável.

Valores de visibilidade permitidos:

- `privado`;
- `membros`;
- `publico`.

Campos privados não podem aparecer em consultas públicas ou RPC.

Quando uma foto antiga estiver em URL pública:

- exigir reenvio antes de restringir visibilidade;
- não quebrar links antigos sem informar o usuário;
- evitar misturar URL pública legado com arquivo privado novo.

### Fase 7 — Progresso e métricas

Migrar:

- registro diário;
- substituição do valor de uma data;
- edição da paginação;
- metas diárias;
- metas semanais;
- métricas pessoais;
- gráficos;
- mapa anual;
- recordes;
- ritmo até o próximo encontro;
- resumo anual;
- publicação de cartão;
- remoção de cartão;
- curtidas e comentários no cartão.

Regras obrigatórias:

- chave composta `(usuario_id, encontro_id, data_leitura)`;
- edição composta `(usuario_id, encontro_id)`;
- meta uma por usuário;
- progresso privado;
- edição privada;
- metas privadas;
- Admin Master não pode ler registros privados diretamente;
- métricas coletivas usam somente agregados;
- cartão não expõe UUID da conta;
- publicação é opt-in;
- retirada remove curtidas e comentários em cascata;
- registro diário permanece quando uma publicação é retirada.

O frontend não deve calcular segurança. O frontend pode calcular apresentação e estatísticas somente com dados que o banco permitiu retornar.

### Fase 8 — Administração

Migrar:

- abas administrativas;
- gestão de livros;
- gestão de usuários;
- permissões de resenha;
- guia;
- visitas;
- moderação pública;
- remoção de cartões;
- edição de nomes e fotos públicas.

O frontend deve esconder ou desativar ações sem autorização.
O banco deve continuar impedindo ações por RLS ou funções.

## 9. Organização das consultas

Criar services por domínio:

```text
services/
  supabase.ts
  books.ts
  auth.ts
  profiles.ts
  community.ts
  reading.ts
  metrics.ts
  admin.ts
  images.ts
  external-books.ts
```

Cada service deve:

- receber tipos conhecidos;
- validar dados de entrada;
- retornar dados tipados;
- não assumir que uma resposta sem erro está válida;
- manter mensagens técnicas no console;
- retornar mensagens amigáveis para a interface.

Nunca colocar o mesmo `.from('table')` em dezenas de componentes.

## 10. Estado e cache

Usar TanStack Query ou uma solução equivalente para:

- cache;
- sincronização;
- recarregamento;
- estados de carregamento;
- estados de erro;
- invalidação após mutações;
- dados obsoletos;
- atualização otimista quando segura.

O estado global deve conter apenas:

- sessão;
- usuário autenticado;
- perfil básico;
- estado de admin;
- estado da navegação;
- configurações globais necessárias.

Não armazenar globalmente:

- todos os registros do banco;
- progresso privado de múltiplos usuários;
- respostas completas de APIs externas;
- dados temporários de formulário.

Após criação, edição ou exclusão:

- invalidar queries relacionadas;
- não recarregar todo o projeto indiscriminadamente;
- atualizar somente listas e contagens afetadas;
- evitar múltiplas consultas redundantes ao Supabase.

## 11. Formulários e validações

Usar Zod ou uma biblioteca equivalente em cada formulário.

Validar no frontend:

- nome;
- e-mail;
- senha;
- confirmação de senha;
- título;
- autor;
- páginas;
- nota;
- comentário;
- motivo;
- URL pessoal;
- tamanho e tipo de imagem;
- metas;
- paginação da edição.

Requisitos conhecidos:

- senha com pelo menos oito caracteres;
- senha com maiúscula;
- senha com minúscula;
- senha com número;
- páginas não negativas;
- nota entre 0 e 5;
- comentário limitado conforme o esquema atual;
- resposta limitada a 1000 caracteres;
- URL HTTP ou HTTPS.

Usar validação no banco também. A validação do frontend melhora UX, mas não cria segurança.

## 12. Estados de interface

Todo componente com consulta assíncrona deve possuir:

- carregando;
- vazio;
- erro;
- sucesso;
- autorização insuficiente quando aplicável.

Não mostrar dados obsoletos como se fossem finais.
Não permitir cliques repetidos em ações de envio.

Cada mutação deve:

- desabilitar o botão durante o envio;
- informar progresso;
- impedir submissões duplicadas;
- impedir mutações concorrentes quando perigoso;
- mostrar sucesso;
- mostrar erro sem ocultar o estado anterior;
- evitar usar `alert()` como sistema padrão;
- usar confirmação modal adequada.

Mensagens técnicas podem existir no console, mas não devem substituir mensagens compreensíveis para o usuário.

## 13. Segurança

### Regras gerais

- manter RLS ativado em todas as tabelas sensíveis;
- não desabilitar RLS para facilitar desenvolvimento;
- não confiar em ocultação frontend;
- nunca expor chave secreta;
- nunca escrever lógica crítica somente em JavaScript;
- revisar todas as políticas após cada migração;
- testar usuário anônimo;
- testar usuário comum;
- testar admin;
- testar tentativa de alterar usuário de outra pessoa;
- testar diretório público;
- testar conteúdo privado.

### Admin

Sincronizar exatamente:

- `VITE_ADMIN_EMAIL`;
- `EMAIL_ADMIN_MASTER`, caso a versão atual ainda seja usada durante a migração;
- retorno de `clube_e_admin()`;
- comparação case-insensitive.

Não criar uma segunda lista de administradores sem atualizar o banco.

### Identidade

Nunca usar o nome informado pelo usuário como identidade única.

Para identidade usar:

- `auth.users.id`;
- `perfis_clube.id`;
- `usuario_id`.

Nomes são dados exibidos e podem ser duplicados ou alterados.

### Storage

Buckets conhecidos:

- `fotos-clube`: fotos públicas de livros;
- `fotos-perfis-clube`: fotos privadas de perfil.

Preservar regras:

- arquivos de perfil ficam na pasta do UUID do próprio usuário;
- leitura privada é feita por URLs temporárias ou assinadas;
- usuários somente alteram seus próprios arquivos;
- fotos antigas públicas não são privadas automaticamente;
- não registrar URLs privadas em locais públicos.

### Dados privados

Nunca expor em RPC, consulta ou cache público:

- e-mail;
- progresso individual;
- edição individual;
- metas pessoais;
- campos privados de perfil;
- UUID desnecessário de cartão;
- sessão identificada por usuário fora do painel permitido.

Dados agregados podem ser expostos somente quando não permitirem inferir registros individuais.

## 14. Banco e migrações

O SQL existente continua como referência funcional.

As alterações futuras devem usar migrações versionadas em Supabase, por exemplo:

```text
supabase/migrations/
  20261125000000_baseline.sql
  20261125000001_add_feature.sql
```

Cada migração deve:

- ter propósito único;
- preservar dados existentes;
- usar `if exists`/`if not exists` quando seguro;
- incluir reversão ou plano de reversão;
- atualizar RLS;
- atualizar funções;
- testar em banco limpo;
- testar em cópia com dados existentes.

Não substituir `supabase-migration.sql` sem migrar ou documentar o banco existente.

Para o projeto atual, o banco não precisa ser reestruturado durante a primeira migração apenas para seguir um framework.

## 15. Preservação das tabelas

Não renomear ou remover as seguintes entidades sem migração compatível:

- `perfis_clube`;
- `perfis_clube_detalhes`;
- `clube_visitas_site`;
- `encontros`;
- `guia_clube`;
- `avaliacoes_livro`;
- `comentarios_livro`;
- `curtidas_comentarios_livro`;
- `respostas_comentarios_livro`;
- `indicacoes_livro`;
- `votos_indicacao`;
- `progresso_leitura`;
- `edicoes_leitura`;
- `progresso_leitura_compartilhado`;
- `curtidas_progresso_compartilhado`;
- `comentarios_progresso_compartilhado`;
- `metas_leitura`.

Preservar chaves compostas e restrições estrangeiras.
Não apagar progresso ao excluir uma publicação pública.
Não permitir excluir uma leitura se houver registros privados vinculados que poderiam ser perdidos.

## 16. Supabase RPC e agregações

Toda métrica coletiva sensível deve continuar fora das tabelas públicas.

Usar funções existentes ou equivalentes para:

- métrica coletiva;
- cartões públicos;
- perfil público autorizado;
- diretório de membros;
- e-mail administrativo;
- agregados de visitas.

A IA deve revisar estas funções e não substituí-las por consultas diretas que exponham IDs e registros individuais.

Exemplos de funções existentes a preservar:

- `clube_e_admin()`;
- `clube_metricas_grupo()`;
- `clube_cartoes_progresso_publicos()`;
- funções de perfil conforme `visibilidade_*`;
- funções de visitas.

Testar cada função com JWT de usuário, usuário anônimo e admin.

## 17. HTML, CSS e DOM

Migrar o CSS atual para o novo projeto antes de redesenhar.

Preservar inicialmente:

- paleta;
- tipografia;
- tonalidade editorial;
- variáveis CSS;
- espaçamento;
- componentes;
- layout responsivo;
- breakpoint de 600px;
- animações;
- preferência `prefers-reduced-motion`.

Não continuar usando acesso direto a IDs fixos em todo o projeto.
Use componentes e bindings do framework.

O HTML pode ser interpolado apenas por dados sanitizados.
Use uma função central de escape mesmo em templates legados.
Não use `{@html}` em Svelte para conteúdo de usuário sem sanitização rigorosa.

## 18. Navegação e URLs

Áreas principais atuais:

- início;
- métricas;
- biblioteca;
- comunidade;
- perfil;
- membros;
- conta;
- administração;
- detalhe de livro.

Preservar:

- `?secao=...`;
- botão voltar;
- botão Voltar do navegador;
- atualização da URL;
- retorno ao item aberto anteriormente;
- recarregamento direto de uma rota suportada;
- 404 amigável.

Não colocar permissões administrativas em apenas uma URL. Revalidar no backend.

## 19. PWA e service worker

Preservar:

- `manifest.webmanifest`;
- nome e cores;
- ícones 192 e 512;
- ícone Apple Touch;
- instalação no Android;
- instalação no iPhone/iPad;
- instalação HTTPS;
- funcionamento local em `localhost`.

Cache:

- cachear HTML, CSS, JavaScript e ícones;
- não cachear respostas do Supabase;
- não cachear perfil;
- não cachear progresso privado;
- não cachear resposta de APIs privadas;
- remover dados obsoletos ao atualizar versão;
- avisar o usuário antes de ativar serviço novo, se necessário.

Ao migrar arquivos, atualizar versão ou precache.
Testar navegação offline somente para assets estáticos.

## 20. Integrações externas

### Open Library

- endpoint: `/search.json`;
- buscar título, autor, capa, página média e assuntos;
- tratar ausência de dados;
- não assumir que todos os campos existem.

### Gutendex

- endpoint: `/books/`;
- conteúdo de domínio público;
- tratar respostas vazias;
- usar somente o campo necessário.

### OpenAlex

- endpoint: `/works`;
- usar campo de busca;
- validar formato;
- combinar resultados sem duplicados.

### Google Agenda

- gerar URL externa;
- incluir título;
- incluir descrição;
- incluir local;
- incluir data;
- abrir em nova aba;
- não solicitar dados sensíveis no calendário.

### Google Fonts

Manter fontes como aprimoramento.
Não impedir a leitura se o CDN falhar.
Usar fallbacks serifado e sem serifa.

## 21. Testes obrigatórios

### Unitários

Testar:

- formatação de gêneros;
- escape HTML;
- cálculos de progresso;
- metas;
- datas;
- paginação;
- ritmo até encontro;
- agregados;
- validações Zod;
- visibilidade de perfil;
- normalização de edições.

### Integração

Testar serviços com Supabase local ou ambiente de staging:

- login;
- cadastro;
- recuperação;
- perfil;
- upload;
- resenha;
- avaliação;
- comentário;
- resposta;
- indicação;
- voto;
- progresso;
- edição;
- meta;
- cartão;
- moderação;
- admin.

### Segurança

Testar RLS com pelo menos:

- usuário anônimo;
- usuário comum;
- proprietário;
- outro usuário;
- admin;
- outro admin inexistente.

Verificar:

- usuário não lê meta de outro;
- usuário não lê progresso de outro;
- usuário não altera resenha de outro;
- usuário não altera perfil de outro;
- visitante não lê perfil privado;
- membro não lê perfil sem permissão;
- usuário não cria publicação como admin;
- admin não lê registro privado pela tabela.

### Navegador

Testar:

- Chrome;
- Firefox;
- Safari ou WebKit;
- Android;
- iPhone;
- viewport desktop;
- viewport 600px;
- teclado;
- leitor de tela;
- navegação com histórico;
- recarregamento direto;
- PWA.

### Cenarios obrigatórios

1. cadastro sem confirmação;
2. cadastro com confirmação;
3. recuperação com token válido;
4. recuperação com token expirado;
5. login com credenciais inválidas;
6. acesso público sem login;
7. perfil completo público;
8. perfil completo privado;
9. perfil visível apenas a membros;
10. upload com imagem grande;
11. upload com formato inválido;
12. reenvio de foto antiga;
13. publicação de cartão;
14. retirada de cartão;
15. curtida própria inválida;
16. exclusão de resenha por proprietário;
17. tentativa de exclusão por outro membro;
18. exclusão de comentário por admin;
19. edição de livro com fotos;
20. remoção de livro com progresso;
21. API externa indisponível;
22. banco indisponível;
23. sessão expirada;
24. formulário enviado duas vezes.

## 22. Critérios de conclusão

A migração só será considerada concluída quando:

- não houver dependência em scripts globais sem ordem;
- não houver uso crítico de `estadoApp` global;
- todas as tabelas sensíveis possuírem RLS;
- os tipos forem coerentes com o banco;
- todas as áreas estiverem migradas;
- os fluxos críticos tiverem testes;
- o PWA continuar instalável;
- o visual preservar a identidade atual;
- o serviço antigo puder ser desativado com segurança;
- o README estiver atualizado;
- a documentação das migrações estiver atualizada;
- o build terminar sem erros;
- `svelte-check` terminar sem erros;
- os testes unitários terminarem sem falhas;
- os testes de integração terminarem sem falhas;
- os testes principais de navegador terminarem sem falhas;
- não houver registro de chave secreta;
- não houver vazamento de dados privados;
- não houver regressão no histórico do navegador;
- o usuário consiga recuperar senha pelo endereço publicado;
- fotos públicas e privadas forem validadas;
- os dados atuais continuarem legíveis;
- os dados pessoais continuarem privados.

## 23. Estratégia de entrega

Usar commits pequenos e independentes:

1. configuração do build;
2. cliente e tipos Supabase;
3. autenticação;
4. navegação;
5. biblioteca;
6. perfil;
7. comunidade;
8. progresso;
9. métrica;
10. administração;
11. PWA;
12. testes;
13. documentação;
14. publicação.

Não criar commits de migração contendo mudanças não relacionadas.
Não apagar a versão antiga até concluir baseline e teste em staging.

## 24. Publicação

Para a primeira implantação:

1. criar branch separada;
2. implantar em ambiente temporário;
3. configurar variáveis;
4. configurar redirect URLs;
5. validar cadastro;
6. validar login;
7. validar Storage;
8. validar RLS;
9. validar PWA;
10. testar em dispositivo móvel;
11. executar migrações;
12. fazer backup;
13. publicar nova versão;
14. manter rollback disponível.

Hospedagens compatíveis:

- GitHub Pages;
- Netlify;
- Cloudflare Pages;
- Vercel;
- qualquer servidor estático.

Configurar a URL exata em Supabase para confirmação e recuperação.
Não usar `file://`.

## 25. Atualização do README

Ao terminar:

- atualizar pré-requisitos;
- atualizar instalação;
- atualizar scripts;
- atualizar estrutura;
- atualizar arquitetura;
- atualizar dependências;
- atualizar configuração de ambiente;
- atualizar procedimento de migração;
- atualizar testes;
- atualizar publicação;
- atualizar PWA;
- remover afirmações obsoletas sobre ausência de build;
- manter todas as funcionalidades existentes documentadas.

## 26. Prompt operacional para agentes de IA

## 27. Observação sobre ferramentas gratuitas de IA

Este projeto pode ser modernizado com ferramentas gratuitas de IA, mas os limites de uso variam conforme o provedor, o país, o período promocional e as políticas vigentes na data de utilização.

A ferramenta recomendada para iniciar a migração é o GitHub Copilot Free integrado ao VS Code.

Motivos da recomendação:

- permite trabalhar diretamente no repositório;
- pode ler vários arquivos do projeto;
- pode editar os arquivos;
- pode executar comandos por ferramentas autorizadas;
- pode executar testes;
- mantém contexto do repositório e de `PLANO_MIGRACAO.md`;
- facilita migrações realizadas por etapas.

O Copilot Free pode ser suficiente para iniciar a migração, mas possui limites mensais ou por período. Não espere concluir todas as fases de uma única vez. Divida o trabalho em solicitações menores.

Outra opção adequada é o Claude Code, especialmente para tarefas que exigem contexto amplo e revisão de muitos arquivos. Caso seja utilizado por meio de um plano gratuito, limitado ou promocional, considerar os limites antes de pedir uma implementação completa.

Outras alternativas incluem:

- Gemini CLI em planos ou limites gratuitos aplicáveis;
- Cursor Free com limite de agentes e modelos;
- Continue integrado ao VS Code com modelos locais via Ollama;
- Cline ou ferramentas semelhantes utilizando APIs gratuitas ou modelos locais.

Modelos locais ou planos gratuitos com modelos pequenos não são ideais para migrar este projeto inteiro em uma única solicitação. Eles podem ignorar detalhes de RLS, privacidade, migrações SQL, autenticação, PWA ou compatibilidade de dados.

Antes de usar uma ferramenta diferente do Copilot Free:

1. não forneça credenciais, chaves secretas ou dados reais;
2. confirme quais arquivos e pastas a ferramenta pode acessar;
3. confirme se o histórico da conversa ou os arquivos são enviados a terceiros;
4. use um ambiente de desenvolvimento e não o banco de produção;
5. revise alterações antes de confirmar arquivos;
6. não autorize comandos destrutivos;
7. respeite os limites e regras de privacidade do provedor;
8. consulte a página oficial do serviço para confirmar preços e limites na data atual.

O documento não garante que um plano gratuito continuará disponível. As políticas de uso podem mudar sem aviso.

### Estratégia recomendada de uso

Utilizar o GitHub Copilot Free no VS Code como ferramenta principal.

Enviar uma solicitação curta para cada fase:

```text
Leia PLANO_MIGRACAO.md completo.

Comece pela Fase 0: faça o inventário do projeto,
liste todas as alterações necessárias e não modifique arquivos.

Depois aguarde minha aprovação.
```

Após aprovar o inventário:

```text
Leia PLANO_MIGRACAO.md completo.

Execute apenas a Fase 1: configure Vite, TypeScript e Svelte,
preserve o visual atual e mantenha o projeto antigo funcionando.

Não apague arquivos antigos.
Não execute migrações no banco.
Não instale ou remova dependências sem mostrar a alteração proposta.
```

Não pedir para uma IA implementar todas as fases com uma única instrução. Trabalhar em commits pequenos e validar cada fase reduz erros e facilita reversões.

## 28. Prompt operacional para agentes de IA

Use o seguinte texto ao pedir a execução da migração:

```text
Siga integralmente o arquivo PLANO_MIGRACAO.md deste repositório.

Antes de modificar arquivos:
1. leia o README atual;
2. leia index.html;
3. leia src/js/core/config.js;
4. leia supabase-migration.sql;
5. identifique consultas, funções globais e recursos dependentes da ordem dos scripts;
6. faça um inventário das alterações necessárias.

Preserve o comportamento público, privado e administrativo atual.
Não remova dados, tabelas, políticas RLS, chaves de Storage ou fluxos de autenticação.
Não coloque service_role key ou chaves secretas no frontend.
Não use alert() ou confirm() como a solução final de feedback.
Não use alertas ou substituições de estado que possam esconder erros.

Faça a migração em fases, execute os testes menores após cada fase e informe:
- arquivos alterados;
- decisões tomadas;
- risco de regressão;
- migrações SQL necessárias;
- testes executados;
- testes ainda pendentes.

Não altere banco de produção diretamente.
Não apague arquivos antigos antes de comprovar que o novo fluxo foi validado.
Não conclua uma fase apenas por compilação: teste o comportamento descrito.

No caso de ambiguidade entre o planejamento e o código atual, investigue o código, preserve a compatibilidade e descreva a divergência antes de decidir.
```
