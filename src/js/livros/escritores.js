const LITERATURAS_ESCRITORES = [
  {
    id: 'todos',
    nome: 'Todos',
    autores: ['Machado de Assis', 'Clarice Lispector', 'Graciliano Ramos', 'José Saramago', 'Gabriel García Márquez', 'Jane Austen', 'Virginia Woolf', 'Jorge Luis Borges']
  },
  {
    id: 'brasil',
    nome: 'Literatura brasileira',
    autores: ['Machado de Assis', 'Clarice Lispector', 'Graciliano Ramos', 'Lima Barreto', 'Rachel de Queiroz', 'João Guimarães Rosa', 'Carlos Drummond de Andrade', 'Conceição Evaristo']
  },
  {
    id: 'classica',
    nome: 'Clássicos',
    autores: ['Machado de Assis', 'Jane Austen', 'Charles Dickens', 'Liev Tolstói', 'Fiódor Dostoiévski', 'George Orwell', 'Homero', 'Mary Shelley']
  },
  {
    id: 'poesia',
    nome: 'Poesia',
    autores: ['Carlos Drummond de Andrade', 'Fernando Pessoa', 'Cecília Meireles', 'Pablo Neruda', 'Emily Dickinson', 'William Shakespeare', 'Adélia Prado', 'Vinicius de Moraes']
  },
  {
    id: 'fantasia',
    nome: 'Fantasia',
    autores: ['J. R. R. Tolkien', 'C. S. Lewis', 'Neil Gaiman', 'Ursula K. Le Guin', 'George R. R. Martin', 'J. K. Rowling', 'Italo Calvino', 'Guillermo del Toro']
  },
  {
    id: 'ficcao',
    nome: 'Ficção',
    autores: ['Gabriel García Márquez', 'Jorge Luis Borges', 'Julio Cortázar', 'Virginia Woolf', 'George Orwell', 'Haruki Murakami', 'Margaret Atwood', 'Philip K. Dick']
  },
  {
    id: 'biografia',
    nome: 'Biografia e ensaio',
    autores: ['Michel de Montaigne', 'Hannah Arendt', 'Simone de Beauvoir', 'Thomas Mann', 'James Baldwin', 'Paulo Freire', 'Émile Zola', 'Susan Sontag']
  }
];

let literaturaAtivaEscritores = 'todos';
let escritorSelecionado = null;
let inicializacaoEscritoresConcluida = false;
const CACHE_ESCRITORES_TTL = 10 * 60 * 1000;

function criarIniciaisEscritor(nome) {
  return String(nome)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(palavra => palavra[0])
    .join('')
    .toUpperCase();
}

function normalizarDescricaoEscritor(descricao) {
  if (!descricao) return '';
  if (typeof descricao === 'string') return descricao;
  if (descricao.value) return descricao.value;
  return '';
}

async function buscarAutorOpenLibrary(nome) {
  const url = `https://openlibrary.org/search/authors.json?q=${encodeURIComponent(nome)}&limit=3`;
  const dados = await fetchComTimeout(url, 7000);
  const autores = Array.isArray(dados.docs) ? dados.docs : [];
  return autores.find(autor =>
    String(autor.name || '').toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR')
  ) || autores[0] || null;
}

async function carregarAutoresPorLiteratura(literaturaId) {
  const literatura = LITERATURAS_ESCRITORES.find(item => item.id === literaturaId)
    || LITERATURAS_ESCRITORES[0];
  const container = document.getElementById('lista-escritores');
  const painel = document.getElementById('painel-escritor-selecionado');
  painel.classList.add('oculto');
  container.classList.remove('oculto');

  const chaveCache = `escritores-${literatura.id}`;
  try {
    const cache = JSON.parse(sessionStorage.getItem(chaveCache) || 'null');
    if (cache && Date.now() - cache.timestamp < CACHE_ESCRITORES_TTL && Array.isArray(cache.autores)) {
      renderizarListaEscritores(cache.autores, literatura.nome);
      return;
    }
  } catch {}

  container.textContent = 'Buscando escritores...';

  try {
    const resultados = await Promise.allSettled(
      literatura.autores.map(nome => buscarAutorOpenLibrary(nome))
    );
    const autores = resultados
      .filter(resultado => resultado.status === 'fulfilled' && resultado.value)
      .map(resultado => ({
        ...resultado.value,
        nomeExibicao: resultado.value.name
      }))
      .filter((autor, indice, lista) =>
        lista.findIndex(item => (item.key || item.name) === (autor.key || autor.name)) === indice
      );

    renderizarListaEscritores(
      autores.length ? autores : literatura.autores.map(nome => ({ name: nome, nomeExibicao: nome })),
      literatura.nome
    );
    try {
      sessionStorage.setItem(
        `escritores-${literatura.id}`,
        JSON.stringify({
          timestamp: Date.now(),
          autores: autores.length
            ? autores
            : literatura.autores.map(nome => ({ name: nome, nomeExibicao: nome }))
        })
      );
    } catch {}
  } catch (error) {
    console.error('Erro ao carregar escritores:', error);
    container.innerHTML = '<p class="mensagem-conta erro">Não foi possível carregar os escritores agora.</p>';
  }
}

function renderizarListaEscritores(autores, titulo) {
  const container = document.getElementById('lista-escritores');
  container.innerHTML = `
    <div class="escritores-lista-titulo">
      <h3>${escaparHTML(titulo)}</h3>
      <small>${autores.length} escritor${autores.length === 1 ? '' : 'es'} encontrados</small>
    </div>
    <div class="escritores-grid-cards">
      ${autores.map((autor, indice) => `
        <button
          type="button"
          class="escritor-card"
          data-escritor-indice="${indice}"
          data-escritor-key="${escaparHTML(autor.key || '')}"
          data-escritor-nome="${escaparHTML(autor.nomeExibicao || autor.name || 'Escritor')}"
        >
          ${autor.photos?.length
            ? `<img src="https://covers.openlibrary.org/a/id/${escaparHTML(autor.photos[0])}-M.jpg" alt="" loading="lazy">`
            : `<span class="escritor-inicial">${escaparHTML(criarIniciaisEscritor(autor.nomeExibicao || autor.name || 'Escritor'))}</span>`
          }
          <span class="escritor-card-texto">
            <strong>${escaparHTML(autor.nomeExibicao || autor.name || 'Escritor')}</strong>
            ${autor.top_subjects?.length
              ? `<small>${escaparHTML(autor.top_subjects.slice(0, 3).join(' • '))}</small>`
              : `<small>${escaparHTML(autor.work_count ? `${autor.work_count} obras catalogadas` : 'Obras catalogadas no acervo')}</small>`
            }
          </span>
          <span aria-hidden="true">›</span>
        </button>
      `).join('')}
    </div>
  `;
  container.dataset.escritores = JSON.stringify(autores);
}

async function buscarEscritores() {
  const termo = document.getElementById('busca-escritores').value.trim();
  const container = document.getElementById('lista-escritores');
  const painel = document.getElementById('painel-escritor-selecionado');
  if (!termo) {
    await carregarAutoresPorLiteratura(literaturaAtivaEscritores);
    return;
  }

  painel.classList.add('oculto');
  container.classList.remove('oculto');
  container.textContent = 'Pesquisando escritores...';

  try {
    const url = `https://openlibrary.org/search/authors.json?q=${encodeURIComponent(termo)}&limit=18`;
    const dados = await fetchComTimeout(url, 7000);
    const autores = (Array.isArray(dados.docs) ? dados.docs : [])
      .filter(autor => autor.name);
    if (!autores.length) {
      container.innerHTML = '<p class="texto-suave">Nenhum escritor encontrado. Tente escrever o nome completo ou outro sobrenome.</p>';
      return;
    }
    renderizarListaEscritores(autores, `Resultados para “${termo}”`);
  } catch (error) {
    console.error('Erro na busca de escritores:', error);
    container.innerHTML = '<p class="mensagem-conta erro">Não foi possível pesquisar escritores agora.</p>';
  }
}

async function carregarObrasDoEscritor(autor) {
  const painel = document.getElementById('painel-escritor-selecionado');
  const lista = document.getElementById('lista-escritores');
  const nome = document.getElementById('nome-escritor-selecionado');
  const resumo = document.getElementById('resumo-escritor-selecionado');
  const obrasContainer = document.getElementById('lista-obras-escritor');

  escritorSelecionado = autor;
  lista.classList.add('oculto');
  painel.classList.remove('oculto');
  nome.textContent = autor.name || autor.nomeExibicao || 'Escritor';
  resumo.textContent = 'Carregando informações e obras...';
  obrasContainer.textContent = 'Carregando obras...';

  let autorDetalhado = autor;
  if (autor.key) {
    try {
      autorDetalhado = await fetchComTimeout(
        `https://openlibrary.org/authors/${encodeURIComponent(autor.key.replace('/authors/', ''))}.json`,
        7000
      );
      autorDetalhado = { ...autor, ...autorDetalhado };
    } catch (error) {
      console.warn('Não foi possível carregar o perfil detalhado do escritor:', error);
    }
  }

  const bio = normalizarDescricaoEscritor(autorDetalhado.bio);
  const nascimento = autorDetalhado.birth_date || '';
  const falecimento = autorDetalhado.death_date || '';
  const periodo = nascimento
    ? `${nascimento}${falecimento ? ` — ${falecimento}` : ' — presente'}`
    : '';
  resumo.textContent = [
    periodo,
    bio ? bio.replace(/\s+/g, ' ').slice(0, 260) : 'Obras catalogadas na Open Library.'
  ].filter(Boolean).join(' • ');

  try {
    const nomeAutor = autor.nomeExibicao || autor.name || autorDetalhado.name || '';
    const url = `https://openlibrary.org/search.json?author=${encodeURIComponent(nomeAutor)}&sort=rating&limit=30&fields=key,title,author_name,first_publish_year,cover_i,subject,first_sentence,ratings_average,ratings_count`;
    const dados = await fetchComTimeout(url, 10000);
    const obras = (Array.isArray(dados.docs) ? dados.docs : [])
      .filter((obra, indice, lista) =>
        obra.title &&
        lista.findIndex(item => item.title.toLowerCase() === obra.title.toLowerCase()) === indice
      )
      .map(obra => ({
        key: obra.key,
        titulo: obra.title,
        ano: obra.first_publish_year || '',
        capa: obra.cover_i
          ? `https://covers.openlibrary.org/b/id/${obra.cover_i}-M.jpg`
          : 'https://placehold.co/190x270?text=Sem+Capa',
        assuntos: Array.isArray(obra.subject) ? obra.subject.slice(0, 4) : [],
        primeiraFrase: Array.isArray(obra.first_sentence)
          ? obra.first_sentence[0]
          : obra.first_sentence || '',
        avaliacao: Number(obra.ratings_average) || 0,
        votos: Number(obra.ratings_count) || 0
      }))
      .sort((a, b) =>
        (b.votos + b.avaliacao * 2) - (a.votos + a.avaliacao * 2)
      )
      .slice(0, 24);

    if (!obras.length) {
      obrasContainer.innerHTML = '<p class="texto-suave">Nenhuma obra foi encontrada para este autor.</p>';
      return;
    }

    obrasContainer.innerHTML = obras.map((obra, indice) => `
      <article class="obra-escritor-card">
        <button type="button" class="obra-escritor-capa" data-obra-indice="${indice}" aria-expanded="false">
          <img src="${escaparHTML(obra.capa)}" alt="Capa de ${escaparHTML(obra.titulo)}" loading="lazy">
        </button>
        <div class="obra-escritor-conteudo">
          <button type="button" class="obra-escritor-titulo" data-obra-indice="${indice}">
            <strong>${escaparHTML(obra.titulo)}</strong>
            ${obra.ano ? `<small>${escaparHTML(obra.ano)}</small>` : ''}
          </button>
          ${obra.assuntos.length
            ? `<div class="obra-escritor-assuntos">${obra.assuntos.map(assunto => `<span>${escaparHTML(assunto)}</span>`).join('')}</div>`
            : ''
          }
          ${obra.avaliacao ? `<small class="obra-escritor-avaliacao">★ ${obra.avaliacao.toFixed(1)}${obra.votos ? ` · ${obra.votos} avaliações` : ''}</small>` : ''}
          <p class="obra-escritor-sinopse" data-obra-sinopse="${indice}">
            ${escaparHTML(obra.primeiraFrase || 'Abra para consultar uma breve sinopse desta obra.')}
          </p>
          <button type="button" class="btn-primario btn-mini" data-indicar-obra="${indice}">
            📌 Indicar como próximo livro
          </button>
        </div>
      </article>
    `).join('');
    obrasContainer.dataset.obras = JSON.stringify(obras);
  } catch (error) {
    console.error('Erro ao carregar obras do escritor:', error);
    obrasContainer.innerHTML = '<p class="mensagem-conta erro">Não foi possível carregar as obras deste escritor.</p>';
  }

  painel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function indicarObraDoEscritor(indice) {
  if (!estadoApp.usuario) {
    alert('Entre na sua conta para indicar este livro.');
    navegarParaPagina('conta');
    return;
  }

  const obrasContainer = document.getElementById('lista-obras-escritor');
  let obras = [];
  try {
    obras = JSON.parse(obrasContainer.dataset.obras || '[]');
  } catch {
    obras = [];
  }
  const obra = obras[indice];
  if (!obra) return;

  const autorNome = escritorSelecionado?.nomeExibicao
    || escritorSelecionado?.name
    || '';

  navegarParaPagina('comunidade');
  requestAnimationFrame(() => {
    document.getElementById('indicacao-titulo').value = obra.titulo || '';
    document.getElementById('indicacao-autor').value = autorNome;

    const campoGenero = document.getElementById('indicacao-genero');
    if (campoGenero && obra.assuntos?.length) {
      const generos = mapearCategoriasApiParaGeneros(obra.assuntos);
      if (generos.length) campoGenero.value = generos[0];
    }

    const campoMotivo = document.getElementById('indicacao-motivo');
    if (campoMotivo) {
      const sinopse = obra.primeiraFrase || '';
      campoMotivo.value = sinopse
        ? `Por que vale a pena ler: ${sinopse}`
        : '';
    }
    document.getElementById('indicacao-busca').value = obra.titulo || '';
    document.getElementById('indicacao-resultados-busca').innerHTML =
      `<small>✅ Dados preenchidos a partir da obra de ${escaparHTML(autorNome)}.</small>`;
    document.getElementById('form-indicacao').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

async function abrirSinopseObra(indice) {
  const obrasContainer = document.getElementById('lista-obras-escritor');
  let obras = [];
  try {
    obras = JSON.parse(obrasContainer.dataset.obras || '[]');
  } catch {
    obras = [];
  }
  const obra = obras[indice];
  if (!obra) return;

  const sinopse = obrasContainer.querySelector(`[data-obra-sinopse="${indice}"]`);
  if (!sinopse) return;
  sinopse.textContent = 'Consultando sinopse...';

  let descricao = '';
  if (obra.key) {
    try {
      const chave = String(obra.key).replace('/works/', '');
      const detalhe = await fetchComTimeout(`https://openlibrary.org/works/${encodeURIComponent(chave)}.json`, 7000);
      descricao = normalizarDescricaoEscritor(detalhe.description);
    } catch (error) {
      console.warn('Não foi possível carregar a sinopse da obra:', error);
    }
  }

  sinopse.textContent = descricao
    ? descricao.replace(/\s+/g, ' ').slice(0, 420)
    : obra.primeiraFrase
      ? obra.primeiraFrase
      : 'Não há uma sinopse curta disponível para esta obra.';

  obrasContainer.querySelectorAll('[data-obra-indice]').forEach(botao => {
    if (botao.dataset.obraIndice === String(indice)) {
      botao.setAttribute('aria-expanded', 'true');
    }
  });
}

function inicializarSessaoEscritores() {
  if (inicializacaoEscritoresConcluida) return;
  inicializacaoEscritoresConcluida = true;

  const filtros = document.getElementById('filtros-literaturas-escritores');
  filtros.innerHTML = LITERATURAS_ESCRITORES.map(literatura => `
    <button type="button" class="${literatura.id === literaturaAtivaEscritores ? 'btn-primario' : 'btn-secundario'}" data-literatura-escritor="${escaparHTML(literatura.id)}">
      ${escaparHTML(literatura.nome)}
    </button>
  `).join('');

  filtros.addEventListener('click', event => {
    const botao = event.target.closest('[data-literatura-escritor]');
    if (!botao) return;
    literaturaAtivaEscritores = botao.dataset.literaturaEscritor;
    filtros.querySelectorAll('[data-literatura-escritor]').forEach(elemento => {
      elemento.className = elemento === botao ? 'btn-primario' : 'btn-secundario';
    });
    document.getElementById('busca-escritores').value = '';
    carregarAutoresPorLiteratura(literaturaAtivaEscritores);
  });

  document.getElementById('form-busca-escritores').addEventListener('submit', event => {
    event.preventDefault();
    buscarEscritores();
  });

  document.getElementById('lista-escritores').addEventListener('click', event => {
    const card = event.target.closest('[data-escritor-key], [data-escritor-nome]');
    if (!card) return;
    let autores = [];
    try {
      autores = JSON.parse(document.getElementById('lista-escritores').dataset.escritores || '[]');
    } catch {
      autores = [];
    }
    const indice = Number(card.dataset.escritorIndice);
    const autor = autores[indice] || {
      name: card.dataset.escritorNome,
      nomeExibicao: card.dataset.escritorNome,
      key: card.dataset.escritorKey
    };
    carregarObrasDoEscritor(autor);
  });

  document.getElementById('lista-obras-escritor').addEventListener('click', event => {
    const botaoIndicacao = event.target.closest('[data-indicar-obra]');
    if (botaoIndicacao) {
      indicarObraDoEscritor(Number(botaoIndicacao.dataset.indicarObra));
      return;
    }
    const botao = event.target.closest('[data-obra-indice]');
    if (botao) abrirSinopseObra(Number(botao.dataset.obraIndice));
  });

  document.getElementById('btn-voltar-escritores').addEventListener('click', () => {
    document.getElementById('painel-escritor-selecionado').classList.add('oculto');
    document.getElementById('lista-escritores').classList.remove('oculto');
  });

  carregarAutoresPorLiteratura(literaturaAtivaEscritores);
}
