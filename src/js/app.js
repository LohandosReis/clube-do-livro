// Resenhas / Leituras Individuais (para usuários habilitados)
document.getElementById('btn-toggle-resenha-individual').onclick = () => {
  if (!podeUsuarioPublicarResenha()) {
    return alert('Sua conta ainda não está habilitada pelo Admin Master para publicar resenhas individuais.');
  }
  const box = document.getElementById('box-resenha-individual');
  box.classList.toggle('oculto');
  if (box.classList.contains('oculto')) {
    document.getElementById('form-resenha-individual').reset();
    document.getElementById('resenha-edit-id').value = '';
    document.getElementById('btn-publicar-resenha').textContent = 'Publicar Resenha no Site';
  }
};

document.getElementById('form-resenha-individual').onsubmit = async (e) => {
  e.preventDefault();
  if (!podeUsuarioPublicarResenha()) {
    return alert('Sua conta ainda não está habilitada pelo Admin Master para publicar resenhas individuais.');
  }

  const btn = document.getElementById('btn-publicar-resenha');
  const editId = document.getElementById('resenha-edit-id').value;
  const titulo = document.getElementById('resenha-titulo').value.trim();
  const autor = document.getElementById('resenha-autor').value.trim();
  const texto = document.getElementById('resenha-texto').value.trim();
  const paginas = parseInt(document.getElementById('resenha-paginas').value, 10) || 0;
  const notaVal = document.getElementById('resenha-nota').value;
  const nota = notaVal !== '' ? parseFloat(notaVal) : null;

  if (!titulo || !autor || !texto) {
    return alert('Preencha título, autor e resenha.');
  }
  if (paginas < 0) return alert('O total de páginas não pode ser negativo.');
  if (nota !== null && (Number.isNaN(nota) || nota < 0 || nota > 5)) {
    return alert('A nota deve estar entre 0 e 5.');
  }
  if (editId && !confirm(`Salvar as alterações da resenha “${titulo}”?`)) return;

  btn.disabled = true;
  btn.textContent = editId ? 'Salvando...' : 'Publicando...';

  const hojeISO = new Date().toISOString().slice(0, 10);
  const nomeAutor = estadoApp.perfilUsuario?.nome || estadoApp.usuario.email;
  const itemExistente = editId
    ? estadoApp.encontros.find(item => String(item.id) === String(editId))
    : null;

  const novaResenha = {
    titulo,
    autor,
    capa: '',
    genero: document.getElementById('resenha-genero').value || 'Outro',
    status: 'lido',
    data_encontro: itemExistente?.data_encontro || hojeISO,
    horario_local: itemExistente?.horario_local || `Leitura individual de ${nomeAutor}`,
    paginas_totais: paginas,
    meta_texto: '',
    nota,
    bio_autor: '',
    discussao: texto,
    fotos: [],
    tipo_postagem: 'individual',
    autor_postagem_id: estadoApp.usuario.id,
    autor_postagem_nome: nomeAutor
  };

  try {
    const operacao = editId
      ? supabaseClient.from('encontros').update(novaResenha).eq('id', editId).eq('tipo_postagem', 'individual').eq('autor_postagem_id', estadoApp.usuario.id)
      : supabaseClient.from('encontros').insert([novaResenha]);
    const { error } = await operacao;

    if (error) throw error;

    document.getElementById('form-resenha-individual').reset();
    document.getElementById('resenha-edit-id').value = '';
    document.getElementById('box-resenha-individual').classList.add('oculto');
    document.getElementById('btn-publicar-resenha').textContent = 'Publicar Resenha no Site';
    await carregarEncontros();
  } catch (error) {
    alert(`Erro ao ${editId ? 'editar' : 'publicar'} resenha: ${error.message}`);
  } finally {
    btn.disabled = false;
  }
};

// Edição e Exclusão de Módulos
window.prepararEdicao = (id) => {
  const item = estadoApp.encontros.find(e => String(e.id) === String(id));
  if (!item) {
    return alert('Não foi possível localizar este livro. Atualize a biblioteca e tente novamente.');
  }
  if (!estadoApp.usuario) return;

  const ehIndividual = (item.tipo_postagem || 'clube') === 'individual';
  const podeEditar = estadoApp.ehAdminMaster || (ehIndividual && item.autor_postagem_id === estadoApp.usuario.id);
  if (!podeEditar) return alert('Você não tem permissão para editar este item.');

  if (!estadoApp.ehAdminMaster) {
    document.getElementById('resenha-edit-id').value = item.id;
    document.getElementById('resenha-titulo').value = item.titulo || '';
    document.getElementById('resenha-autor').value = item.autor || '';
    document.getElementById('resenha-genero').value = item.genero || 'Outro';
    document.getElementById('resenha-paginas').value = item.paginas_totais || '';
    document.getElementById('resenha-nota').value = item.nota ?? '';
    document.getElementById('resenha-texto').value = item.discussao || '';
    document.getElementById('btn-publicar-resenha').textContent = 'Salvar Alterações';
    document.getElementById('box-resenha-individual').classList.remove('oculto');
    document.getElementById('box-resenha-individual').scrollIntoView({ behavior: 'smooth' });
    return;
  }

  if (paginaAtualApp !== 'admin') navegarParaPagina('admin');
  ativarAbaAdmin('livro');
  document.getElementById('titulo-form-admin').textContent = `✏️ Editando: ${item.titulo}`;
  document.getElementById('btn-cancelar-edicao').classList.remove('oculto');
  document.getElementById('btn-salvar-modulo').textContent = 'Salvar Alterações';

  document.getElementById('edit-id').value = item.id;
  document.getElementById('edit-tipo-postagem').value = item.tipo_postagem || 'clube';
  document.getElementById('edit-autor-postagem-id').value = item.autor_postagem_id || '';
  document.getElementById('edit-autor-postagem-nome').value = item.autor_postagem_nome || '';

  estadoApp.fotosEmEdicao = Array.isArray(item.fotos) ? [...item.fotos] : [];
  renderizarFotosEmEdicao();

  document.getElementById('livro-titulo').value = item.titulo || '';
  document.getElementById('livro-autor').value = item.autor || '';
  document.getElementById('livro-capa').value = item.capa || '';
  definirGenerosSelecionados(item.genero || '');
  document.getElementById('livro-status').value = item.status || 'atual';
  document.getElementById('encontro-data').value = item.data_encontro || '';
  document.getElementById('encontro-local').value = item.horario_local || '';
  document.getElementById('livro-paginas-totais').value = item.paginas_totais || '';
  document.getElementById('livro-meta-texto').value = item.meta_texto || '';
  document.getElementById('livro-nota').value = item.nota ?? '';
  document.getElementById('autor-bio').value = item.bio_autor || '';
  document.getElementById('encontro-discussao').value = item.discussao || '';

  document.getElementById('painel-admin').scrollIntoView({ behavior: 'smooth' });
};

window.excluirModulo = async (id) => {
  const item = estadoApp.encontros.find(e => e.id === id);
  if (!item || !estadoApp.usuario) return;

  const ehIndividual = (item.tipo_postagem || 'clube') === 'individual';
  const podeExcluir = estadoApp.ehAdminMaster || (ehIndividual && item.autor_postagem_id === estadoApp.usuario.id);
  if (!podeExcluir) return alert('Você não tem permissão para excluir este item.');

  if (!confirm(`Excluir a publicação "${item.titulo}"? Conteúdo público associado também pode ser removido; dados pessoais de leitura são preservados.`)) return;
  const { error } = await supabaseClient.from('encontros').delete().eq('id', id);
  if (error) {
    if (error.code === '23503') {
      return alert('Este livro não pode ser excluído porque há progresso ou edição pessoal vinculados. Os registros e métricas foram preservados.');
    }
    return alert('Erro ao excluir: ' + error.message);
  }
  carregarEncontros();
};

function resetarFormulario() {
  document.getElementById('form-encontro').reset();
  definirGenerosSelecionados([]);

  const buscaGenero = document.getElementById('busca-genero-admin');
  if (buscaGenero) {
    buscaGenero.value = '';
    filtrarGenerosAdmin();
  }

  estadoApp.fotosEmEdicao = [];
  renderizarFotosEmEdicao();

  document.getElementById('edit-id').value = '';
  document.getElementById('edit-fotos-existentes').value = '';
  document.getElementById('edit-tipo-postagem').value = 'clube';
  document.getElementById('edit-autor-postagem-id').value = '';
  document.getElementById('edit-autor-postagem-nome').value = '';
  document.getElementById('titulo-form-admin').textContent = '⚙️ Novo Módulo / Leitura';
  document.getElementById('btn-cancelar-edicao').classList.add('oculto');
  document.getElementById('btn-salvar-modulo').textContent = 'Publicar no Site';
}

// Abas do Painel Admin e Guia de Discussão
function ativarAbaAdmin(abaAtiva) {
  if (!estadoApp.ehAdminMaster) return;

  const abaLivro = document.getElementById('aba-livro');
  const abaUsuarios = document.getElementById('aba-usuarios');
  const abaEstante = document.getElementById('aba-estante');
  const abaGuia = document.getElementById('aba-guia');
  const abaVisitas = document.getElementById('aba-visitas');

  abaLivro.classList.toggle('oculto', abaAtiva !== 'livro');
  abaUsuarios.classList.toggle('oculto', abaAtiva !== 'usuarios');
  abaEstante.classList.toggle('oculto', abaAtiva !== 'estante');
  abaGuia.classList.toggle('oculto', abaAtiva !== 'guia');
  abaVisitas.classList.toggle('oculto', abaAtiva !== 'visitas');

  document.getElementById('tab-btn-livro').className = abaAtiva === 'livro' ? 'btn-primario' : 'btn-secundario';
  document.getElementById('tab-btn-usuarios').className = abaAtiva === 'usuarios' ? 'btn-primario' : 'btn-secundario';
  document.getElementById('tab-btn-estante').className = abaAtiva === 'estante' ? 'btn-primario' : 'btn-secundario';
  document.getElementById('tab-btn-guia').className = abaAtiva === 'guia' ? 'btn-primario' : 'btn-secundario';
  document.getElementById('tab-btn-visitas').className = abaAtiva === 'visitas' ? 'btn-primario' : 'btn-secundario';

  if (abaAtiva === 'usuarios') {
    carregarPerfis().then(renderizarUsuariosAdmin);
  }
  if (abaAtiva === 'estante') {
    carregarEstantesAdmin();
  }
  if (abaAtiva === 'visitas') {
    carregarVisitasAdmin();
  }
}

async function carregarGuia() {
  const { data, error } = await supabaseClient
    .from('guia_clube')
    .select('*')
    .eq('id', 1)
    .single();

  if (error) {
    console.error('Erro ao carregar guia:', error);
    document.getElementById('guia-titulo-exibicao').textContent =
      '🧭 Guia do Clube (erro ao carregar)';
    document.getElementById('guia-conteudo-exibicao').textContent =
      'Não foi possível carregar o guia. Recarregue a página.';
    return;
  }

  if (data) {
    document.getElementById('guia-titulo-exibicao').textContent = data.titulo;
    document.getElementById('guia-conteudo-exibicao').textContent = data.conteudo;
    document.getElementById('guia-titulo-input').value = data.titulo;
    document.getElementById('guia-conteudo-input').value = data.conteudo;
  }
}

async function carregarEncontros() {
  const { data, error } = await supabaseClient
    .from('encontros')
    .select('*')
    .order('data_encontro', { ascending: false });

  if (error) {
    console.error('Erro ao carregar encontros:', error);
    estadoApp.encontros = [];
    document.getElementById('conteudo-atual').textContent =
      'Não foi possível carregar os dados do clube.';
    document.getElementById('lista-encontros').innerHTML =
      '<div class="card"><p style="margin:0;">Erro ao carregar leituras e resenhas. Recarregue a página.</p></div>';
    atualizarPlacar();
    return;
  }

  estadoApp.encontros = data || [];
  await carregarPerfis();
  atualizarPlacar();
  renderizarTela();
  Promise.allSettled([
    carregarComunidade(),
    estadoApp.usuario ? carregarProgressoLeitura() : Promise.resolve(),
    carregarMetricasGrupo()
  ]).then(() => {
    atualizarPlacar();
    renderizarTela();
  });
}

const PAGINAS_APP = {
  inicio: {
    etiqueta: 'VISÃO GERAL',
    titulo: 'Início',
    descricao: 'Acompanhe a leitura atual e as novidades do clube.'
  },
  metricas: {
    etiqueta: 'ACOMPANHAMENTO',
    titulo: 'Métricas de leitura',
    descricao: 'Veja o ritmo coletivo e, ao entrar, acompanhe suas metas e seu histórico pessoal.'
  },
  livros: {
    etiqueta: 'BIBLIOTECA',
    titulo: 'Livros e leituras',
    descricao: 'Pesquise leituras atuais, próximas, concluídas e resenhas individuais.'
  },
  escritores: {
    etiqueta: 'AUTORES',
    titulo: 'Escritores e obras',
    descricao: 'Explore escritores por literatura e descubra suas principais obras.'
  },
  comunidade: {
    etiqueta: 'PARTICIPAÇÃO',
    titulo: 'Comunidade',
    descricao: 'Explore indicações, avaliações, comentários e o guia de discussão.'
  },
  'perfil-hub': {
    etiqueta: 'MINHA CONTA',
    titulo: 'Meu espaço',
    descricao: 'Acesse suas leituras, conquistas e configurações.'
  },
  perfil: {
    etiqueta: 'CONTA',
    titulo: 'Meu perfil',
    descricao: 'Edite suas informações e escolha o que deseja compartilhar.'
  },
  estante: {
    etiqueta: 'MINHAS LEITURAS',
    titulo: 'Minha estante',
    descricao: 'Organize seus livros individuais, acompanhe seu progresso e escolha o que deseja compartilhar.'
  },
  membros: {
    etiqueta: 'COMUNIDADE',
    titulo: 'Membros',
    descricao: 'Encontre membros e veja as informações que escolheram compartilhar.'
  },
  'perfil-publico': {
    etiqueta: 'PERFIL',
    titulo: 'Perfil compartilhado',
    descricao: 'Informações que este membro escolheu compartilhar.'
  },
  admin: {
    etiqueta: 'ADMINISTRAÇÃO',
    titulo: 'Painel administrativo',
    descricao: 'Gerencie livros, permissões e o guia do clube.'
  },
  conta: {
    etiqueta: 'ACESSO',
    titulo: 'Entrar no clube',
    descricao: 'Entre na sua conta ou crie um perfil de membro.'
  }
};

let paginaAtualApp = 'inicio';
let historicoNavegacaoApp = [];
let paginaAposFluxoConta = '';
let direcaoTrocaPagina = '';

function aplicarTemaApp(tema, salvar = true) {
  const temas = ['classico', 'branco', 'escuro'];
  const temaValido = temas.includes(tema) ? tema : 'classico';
  document.documentElement.dataset.tema = temaValido;
  document.querySelectorAll('[data-tema-app]').forEach(botao => {
    botao.setAttribute('aria-pressed', String(botao.dataset.temaApp === temaValido));
  });
  const corTema = temaValido === 'escuro' ? '#17211b' : temaValido === 'branco' ? '#ffffff' : '#f7f6f0';
  document.querySelector('meta[name="theme-color"]').setAttribute('content', corTema);

  if (salvar) {
    try {
      localStorage.setItem('clube-tema', temaValido);
    } catch (error) {
      console.warn('Não foi possível salvar o tema neste aparelho:', error);
    }
  }
}

function carregarTemaApp() {
  try {
    aplicarTemaApp(localStorage.getItem('clube-tema') || 'classico', false);
  } catch (error) {
    console.warn('Não foi possível ler o tema salvo neste aparelho:', error);
    aplicarTemaApp('classico', false);
  }
}

function renderizarPerfilHub() {
  const nome = estadoApp.perfilUsuario?.nome ||
    estadoApp.usuario?.user_metadata?.nome ||
    estadoApp.usuario?.email?.split('@')[0] ||
    'Leitor(a)';
  const apelido = nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 24) || 'leitor';
  const foto = estadoApp.perfilUsuario?.foto_url || avatarPadrao(nome);
  const fotoHub = document.getElementById('perfil-hub-foto');
  fotoHub.src = foto;
  fotoHub.alt = `Foto de ${nome}`;
  fotoHub.onerror = () => {
    fotoHub.onerror = null;
    fotoHub.src = avatarPadrao(nome);
  };
  document.getElementById('perfil-hub-nome').textContent = nome;
  document.getElementById('perfil-hub-apelido').textContent = `@${apelido}`;
  document.getElementById('btn-entrar-hub').classList.toggle('oculto', Boolean(estadoApp.usuario));
  document.getElementById('preferencia-lembretes-leitura').disabled = !estadoApp.usuario;
  if (estadoApp.usuario) carregarPreferenciaLembretesLeitura();
}

function obterPaginaSolicitada() {
  if (estadoApp.recuperacaoSenhaAtiva) return 'conta';
  const parametros = new URLSearchParams(window.location.search);
  if (parametros.has('perfil')) return 'perfil-publico';
  const solicitada = parametros.get('secao') || 'inicio';
  return PAGINAS_APP[solicitada] ? solicitada : 'inicio';
}

function construirUrlPagina(pagina) {
  const url = new URL(window.location.href);
  url.searchParams.delete('livro');
  if (pagina === 'inicio') {
    url.searchParams.delete('secao');
  } else {
    url.searchParams.set('secao', pagina);
  }
  if (pagina !== 'perfil-publico') url.searchParams.delete('perfil');
  return `${url.pathname}${url.search}${url.hash}`;
}

function aplicarPaginaApp(pagina, rolar = true) {
  if (!PAGINAS_APP[pagina]) pagina = 'inicio';
  if (pagina === 'conta' && estadoApp.usuario) {
    navegarParaPagina('inicio');
    return false;
  }
  const paginasProtegidas = ['perfil', 'membros', 'estante'];
  if (paginasProtegidas.includes(pagina) && !estadoApp.usuario) {
    paginaAposFluxoConta = pagina;
    navegarParaPagina('conta');
    return false;
  }
  if (pagina === 'admin' && !estadoApp.ehAdminMaster) {
    navegarParaPagina('inicio');
    return false;
  }

  paginaAtualApp = pagina;
  atualizarVisibilidadeMetricasGrupo();
  document.querySelectorAll('[data-pagina-app]').forEach(secao => {
    secao.classList.toggle('pagina-inativa', secao.dataset.paginaApp !== pagina);
  });

  if (pagina === 'conta') {
    document.getElementById('secao-conta-usuario').classList.remove('oculto');
  } else if (pagina === 'perfil') {
    document.getElementById('secao-perfil-membros').classList.remove('oculto');
  } else if (pagina === 'membros') {
    document.getElementById('secao-diretorio-perfis').classList.remove('oculto');
  } else if (pagina === 'perfil-publico') {
    document.getElementById('perfil-compartilhado').classList.remove('oculto');
  } else if (pagina === 'estante') {
    document.getElementById('pagina-estante-pessoal').classList.remove('oculto');
  } else if (pagina === 'escritores') {
    document.getElementById('secao-escritores').classList.remove('oculto');
  } else if (pagina === 'perfil-hub') {
    renderizarPerfilHub();
  }

  const configuracao = PAGINAS_APP[pagina];
  document.getElementById('pagina-etiqueta').textContent = configuracao.etiqueta;
  document.getElementById('pagina-titulo').textContent = configuracao.titulo;
  document.getElementById('pagina-descricao').textContent = configuracao.descricao;
  document.getElementById('btn-voltar-pagina').classList.toggle('oculto', pagina === 'inicio');

  document.querySelectorAll('[data-navegar]').forEach(botao => {
    const paginaBotao = botao.dataset.navegar;
    const paginaAtiva = pagina === 'perfil-publico' ? 'membros' : pagina;
    if (paginaBotao === paginaAtiva) {
      botao.setAttribute('aria-current', 'page');
      if (window.innerWidth <= 600) {
        botao.scrollIntoView({
          behavior: 'smooth',
          inline: 'center',
          block: 'nearest'
        });
      }
    } else {
      botao.removeAttribute('aria-current');
    }
  });
  const paginaMaisAtiva = !['inicio', 'metricas', 'livros', 'escritores', 'comunidade'].includes(pagina);
  const botaoMais = document.getElementById('btn-menu-mais-mobile');
  if (paginaMaisAtiva) botaoMais?.setAttribute('aria-current', 'page');
  else botaoMais?.removeAttribute('aria-current');

  if (rolar) window.scrollTo({ top: 0, behavior: 'smooth' });
  if (pagina === 'perfil' && estadoApp.usuario) carregarMeuPerfil();
  if (pagina === 'membros' && estadoApp.usuario) buscarPerfis();
  if (pagina === 'estante' && estadoApp.usuario) carregarEstantePessoal();
  if (pagina === 'comunidade') carregarEstantePublica();
  if (pagina === 'livros') renderizarTela();
  if (direcaoTrocaPagina) {
    const main = document.querySelector('main');
    main.classList.remove('troca-pagina-entrada-esquerda', 'troca-pagina-entrada-direita');
    void main.offsetWidth;
    main.classList.add(
      direcaoTrocaPagina === 'esquerda'
        ? 'troca-pagina-entrada-esquerda'
        : 'troca-pagina-entrada-direita'
    );
    window.setTimeout(() => {
      main.classList.remove('troca-pagina-entrada-esquerda', 'troca-pagina-entrada-direita');
    }, 360);
    direcaoTrocaPagina = '';
  }
  if (pagina === 'escritores' && typeof inicializarSessaoEscritores === 'function') {
    inicializarSessaoEscritores();
  }
  return true;
}

function atualizarVisibilidadeMetricasGrupo() {
  const secao = document.getElementById('metricas-grupo');
  if (!secao) return;
  secao.dataset.paginaApp = window.matchMedia('(max-width: 760px)').matches
    ? 'inicio'
    : 'metricas';
  secao.classList.toggle('pagina-inativa', secao.dataset.paginaApp !== paginaAtualApp);
}

function abrirDetalhesLivro(id) {
  const livro = estadoApp.encontros.find(item => String(item.id) === String(id));
  if (!livro) return;

  const url = new URL(window.location.href);
  url.searchParams.set('secao', 'livros');
  url.searchParams.set('livro', String(livro.id));
  window.history.pushState(
    { paginaApp: 'livros', livroId: String(livro.id) },
    '',
    `${url.pathname}${url.search}${url.hash}`
  );
  aplicarPaginaApp('livros');
}

function voltarParaBiblioteca() {
  const url = new URL(window.location.href);
  url.searchParams.delete('livro');
  url.searchParams.set('secao', 'livros');
  window.history.replaceState(
    { paginaApp: 'livros' },
    '',
    `${url.pathname}${url.search}${url.hash}`
  );
  aplicarPaginaApp('livros');
}

function navegarParaPagina(pagina) {
  if (!PAGINAS_APP[pagina]) return;
  if (['perfil', 'membros', 'estante'].includes(pagina) && !estadoApp.usuario) {
    paginaAposFluxoConta = pagina;
    navegarParaPagina('conta');
    return;
  }
  if (pagina === 'admin' && !estadoApp.ehAdminMaster) return;
  if (pagina === 'conta' && paginaAtualApp !== 'conta' && !paginaAposFluxoConta) {
    paginaAposFluxoConta = paginaAtualApp;
  }

  const destino = pagina === 'perfil-publico' && !new URLSearchParams(window.location.search).has('perfil')
    ? 'membros'
    : pagina;
  if (destino === paginaAtualApp) {
    if (destino === 'livros' && new URLSearchParams(window.location.search).has('livro')) {
      voltarParaBiblioteca();
      return;
    }
    aplicarPaginaApp(destino);
    return;
  }

  historicoNavegacaoApp.push(paginaAtualApp);
  window.history.pushState({ paginaApp: destino }, '', construirUrlPagina(destino));
  aplicarPaginaApp(destino);
}

function voltarPaginaAnterior() {
  if (paginaAtualApp === 'conta') paginaAposFluxoConta = '';
  if (historicoNavegacaoApp.length) {
    window.history.back();
    return;
  }
  if (paginaAtualApp === 'perfil-publico' && estadoApp.usuario) {
    navegarParaPagina('membros');
    return;
  }
  navegarParaPagina('inicio');
}

function concluirFluxoConta() {
  const destino = paginaAposFluxoConta || historicoNavegacaoApp[historicoNavegacaoApp.length - 1] || 'inicio';
  paginaAposFluxoConta = '';
  if (historicoNavegacaoApp[historicoNavegacaoApp.length - 1] === destino) {
    window.history.back();
    return;
  }
  window.history.replaceState({ paginaApp: destino }, '', construirUrlPagina(destino));
  aplicarPaginaApp(destino);
}

function configurarSeletorFotoPerfil(inputId, previewId, feedbackId) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  const feedback = document.getElementById(feedbackId);
  if (!input || !preview || !feedback) return;

  preview.addEventListener('error', () => {
    if (!preview.getAttribute('src') || preview.classList.contains('oculto')) return;
    if (preview.dataset.previewUrl) {
      URL.revokeObjectURL(preview.dataset.previewUrl);
      delete preview.dataset.previewUrl;
    }
    preview.removeAttribute('src');
    preview.classList.add('oculto');
    feedback.textContent = 'Não foi possível abrir esta imagem. Tente JPG, PNG ou WebP, com até 10 MB.';
    feedback.className = 'feedback-foto erro';
  });

  input.addEventListener('change', () => {
    const arquivo = input.files[0];
    if (!arquivo) return;
    const erro = validarArquivoFotoPerfil(arquivo);
    if (erro) {
      input.value = '';
      if (preview.dataset.previewUrl) {
        URL.revokeObjectURL(preview.dataset.previewUrl);
        delete preview.dataset.previewUrl;
        preview.removeAttribute('src');
        preview.classList.add('oculto');
      }
      feedback.textContent = erro;
      feedback.className = 'feedback-foto erro';
      return;
    }

    if (preview.dataset.previewUrl) URL.revokeObjectURL(preview.dataset.previewUrl);
    preview.dataset.previewUrl = URL.createObjectURL(arquivo);
    preview.src = preview.dataset.previewUrl;
    preview.classList.remove('oculto');
    feedback.textContent = 'Imagem pronta para envio. Ela será comprimida automaticamente.';
    feedback.className = 'feedback-foto';
  });
}

function limparPrevisualizacaoFotoPerfil(inputId, previewId, feedbackId) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  const feedback = document.getElementById(feedbackId);
  if (preview.dataset.previewUrl) {
    URL.revokeObjectURL(preview.dataset.previewUrl);
    delete preview.dataset.previewUrl;
  }
  preview.removeAttribute('src');
  preview.classList.add('oculto');
  input.value = '';
  feedback.textContent = 'JPG, PNG ou WebP, até 10 MB. A imagem será comprimida antes do envio.';
  feedback.className = 'feedback-foto';
}

function inicializarNavegacao() {
  window.addEventListener('popstate', () => {
    const destino = obterPaginaSolicitada();
    if (historicoNavegacaoApp[historicoNavegacaoApp.length - 1] === destino) {
      historicoNavegacaoApp.pop();
    } else if (destino !== paginaAtualApp) {
      historicoNavegacaoApp.push(paginaAtualApp);
    }
    aplicarPaginaApp(destino, false);
  });
  aplicarPaginaApp(obterPaginaSolicitada(), false);
}

function registrarEventos() {
  document.addEventListener('click', (event) => {
    const acao = event.target.closest('[data-action]');
    if (!acao) return;

    const id = acao.dataset.id;
    switch (acao.dataset.action) {
      case 'abrir-meu-perfil':
        if (window.innerWidth <= 760) navegarParaPagina('perfil-hub');
        else abrirPainelPerfil();
        break;
      case 'abrir-configuracoes-perfil':
        document.getElementById('perfil-hub-configuracoes').classList.remove('oculto');
        document.getElementById('perfil-hub-configuracoes').scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
        break;
      case 'fechar-configuracoes-perfil':
        document.getElementById('perfil-hub-configuracoes').classList.add('oculto');
        break;
      case 'sair-do-perfil-hub':
        sairDaConta();
        break;
      case 'abrir-notificacoes':
        document.getElementById('painel-notificacoes').classList.toggle('oculto');
        break;
      case 'abrir-notificacao':
        abrirNotificacao(id, acao.dataset.url);
        break;
      case 'editar-modulo':
        prepararEdicao(id);
        break;
      case 'excluir-modulo':
        excluirModulo(Number(id));
        break;
      case 'avaliar-livro':
        enviarAvaliacaoLivro(Number(id));
        break;
      case 'comentar-livro':
        enviarComentarioLivro(Number(id));
        break;
      case 'ver-detalhes-livro':
        abrirDetalhesLivro(id);
        break;
      case 'voltar-biblioteca':
        voltarParaBiblioteca();
        break;
      case 'curtir-comentario':
        alternarCurtidaComentario(Number(id));
        break;
      case 'responder-comentario':
        enviarRespostaComentario(Number(id));
        break;
      case 'editar-resposta-comentario':
        editarRespostaComentario(Number(id));
        break;
      case 'apagar-resposta-comentario':
        apagarRespostaComentario(Number(id));
        break;
      case 'curtir-progresso-compartilhado':
        alternarCurtidaProgressoCompartilhado(acao.dataset.publicacaoId);
        break;
      case 'comentar-progresso-compartilhado':
        comentarProgressoCompartilhado(acao.dataset.publicacaoId);
        break;
      case 'apagar-comentario-progresso':
        apagarComentarioProgressoCompartilhado(Number(id));
        break;
      case 'retirar-publicacao-progresso':
        document.getElementById('progresso-publicado-site').checked = false;
        salvarPreferenciaCompartilhamento();
        break;
      case 'remover-cartao-progresso-admin':
        removerCartaoProgressoAdmin(acao.dataset.publicacaoId);
        break;
      case 'editar-comentario-progresso':
        editarComentarioProgressoCompartilhado(Number(id));
        break;
      case 'apagar-comentario':
        apagarComentario(Number(id));
        break;
      case 'editar-comentario':
        editarComentario(Number(id));
        break;
      case 'votar-indicacao':
        alternarVotoIndicacao(Number(id));
        break;
      case 'apagar-indicacao':
        apagarIndicacao(Number(id));
        break;
      case 'editar-indicacao':
        editarIndicacao(Number(id));
        break;
      case 'promover-indicacao':
        promoverIndicacaoLeitura(Number(id));
        break;
      case 'remover-voto-admin':
        removerVotoAdmin(Number(id), acao.dataset.usuarioId);
        break;
      case 'editar-avaliacao':
        editarAvaliacao(Number(id), acao.dataset.usuarioId);
        break;
      case 'excluir-avaliacao':
        excluirAvaliacao(Number(id), acao.dataset.usuarioId);
        break;
      case 'remover-foto':
        removerFotoExistente(Number(id));
        break;
      case 'alternar-permissao':
        alternarPermissaoResenha(id, acao.dataset.novoValor === 'true');
        break;
      case 'editar-perfil-membro':
        editarPerfilMembro(id);
        break;
      case 'editar-livro-estante':
        prepararEdicaoLivroEstante(id);
        break;
      case 'excluir-livro-estante':
        excluirLivroEstante(id);
        break;
      case 'compartilhar-livro-estante':
        compartilharLivroEstante(id);
        break;
      case 'excluir-progresso-leitura':
        excluirProgressoLeitura(acao.dataset.data);
        break;
      case 'voltar-pagina':
        voltarPaginaAnterior();
        break;
    }
  });

  // Conta e Admin Master
  document.querySelectorAll('[data-navegar]').forEach(botao => {
    botao.addEventListener('click', () => {
      const pagina = botao.dataset.navegar;
      if (pagina === 'perfil') abrirPainelPerfil();
      else if (pagina === 'membros') abrirDiretorioMembros();
      else navegarParaPagina(pagina);
    });
  });
  document.querySelectorAll('[data-tema-app]').forEach(botao => {
    botao.addEventListener('click', () => aplicarTemaApp(botao.dataset.temaApp));
  });

  document.getElementById('btn-voltar-pagina').onclick = voltarPaginaAnterior;
  document.getElementById('btn-abrir-conta').onclick = () => {
    navegarParaPagina('conta');
    if (estadoApp.recuperacaoSenhaAtiva) ativarModoRecuperacaoSenha();
  };
  document.getElementById('btn-fechar-notificacoes').onclick = () => {
    document.getElementById('painel-notificacoes').classList.add('oculto');
  };
  document.getElementById('btn-marcar-notificacoes').onclick = marcarNotificacoesComoLidas;
  document.getElementById('btn-ativar-notificacoes').onclick = ativarNotificacoesPush;
  document.getElementById('preferencia-lembretes-leitura').addEventListener('change', event => {
    salvarPreferenciaLembretesLeitura(event.currentTarget.checked);
  });

  configurarSeletorFotoPerfil('perfil-foto', 'perfil-foto-atual', 'perfil-foto-feedback');
  configurarSeletorFotoPerfil('user-cad-foto', 'user-cad-foto-preview', 'user-cad-foto-feedback');
  configurarSeletoresVisibilidadePerfil();
  document.getElementById('form-perfil-membro').onsubmit = salvarMeuPerfil;
  document.getElementById('form-buscar-perfis').onsubmit = async (event) => {
    event.preventDefault();
    await buscarPerfis();
  };
  document.getElementById('perfil-foto').addEventListener('change', event => {
    const arquivo = event.target.files[0];
    if (!arquivo) return;
    document.getElementById('perfil-remover-foto').checked = false;
    const preview = document.getElementById('perfil-foto-atual');
    revogarPreviewFotoPerfil(preview);
    preview.dataset.previewUrl = URL.createObjectURL(arquivo);
    preview.src = preview.dataset.previewUrl;
    preview.classList.remove('oculto');
  });
  document.getElementById('perfil-remover-foto').addEventListener('change', event => {
    const inputFoto = document.getElementById('perfil-foto');
    const preview = document.getElementById('perfil-foto-atual');
    revogarPreviewFotoPerfil(preview);
    if (event.target.checked) {
      inputFoto.value = '';
      preview.removeAttribute('src');
      preview.classList.add('oculto');
      document.getElementById('perfil-foto-feedback').textContent = 'A foto será removida quando você salvar o perfil.';
      document.getElementById('perfil-foto-feedback').className = 'feedback-foto';
    } else {
      const fotoAtual = estadoApp.perfilUsuario?.foto_url || '';
      preview.src = fotoAtual;
      preview.classList.toggle('oculto', !fotoAtual);
      document.getElementById('perfil-foto-feedback').textContent = 'JPG, PNG ou WebP, até 10 MB. A imagem será comprimida antes do envio.';
      document.getElementById('perfil-foto-feedback').className = 'feedback-foto';
    }
  });

  document.getElementById('tab-user-login').onclick = () => {
    document.getElementById('conta-mensagem').classList.add('oculto');
    document.getElementById('conta-mensagem').textContent = '';
    document.getElementById('form-user-redefinir-box').classList.add('oculto');
    document.getElementById('form-user-login-box').classList.remove('oculto');
    document.getElementById('form-user-cadastro-box').classList.add('oculto');
    document.getElementById('tab-user-login').className = 'btn-primario';
    document.getElementById('tab-user-cadastro').className = 'btn-secundario';
  };

  document.getElementById('tab-user-cadastro').onclick = () => {
    document.getElementById('conta-mensagem').classList.add('oculto');
    document.getElementById('conta-mensagem').textContent = '';
    document.getElementById('form-user-redefinir-box').classList.add('oculto');
    document.getElementById('form-user-cadastro-box').classList.remove('oculto');
    document.getElementById('form-user-login-box').classList.add('oculto');
    document.getElementById('tab-user-cadastro').className = 'btn-primario';
    document.getElementById('tab-user-login').className = 'btn-secundario';
  };

  document.getElementById('form-user-login').onsubmit = async (event) => {
    event.preventDefault();
    await entrarComoMembro(
      document.getElementById('user-login-email').value.trim(),
      document.getElementById('user-login-senha').value
    );
  };

  document.getElementById('form-user-cadastro').onsubmit = async (event) => {
    event.preventDefault();
    await cadastrarMembro({
      nome: document.getElementById('user-cad-nome').value.trim(),
      email: document.getElementById('user-cad-email').value.trim(),
      password: document.getElementById('user-cad-senha').value,
      confirmarSenha: document.getElementById('user-cad-confirma-senha').value,
      fotoArquivo: document.getElementById('user-cad-foto').files[0],
      botao: document.getElementById('btn-user-cadastrar')
    });
  };

  document.getElementById('btn-esqueceu-senha').onclick = () => {
    solicitarRedefinicaoSenha(document.getElementById('user-login-email').value.trim());
  };
  document.getElementById('btn-voltar-login').onclick = voltarAoLogin;

  document.getElementById('form-user-redefinir-senha').onsubmit = async (event) => {
    event.preventDefault();
    await redefinirSenha(
      document.getElementById('user-redefinir-senha').value,
      document.getElementById('user-redefinir-confirma-senha').value,
      document.getElementById('btn-user-redefinir-senha')
    );
  };

  document.querySelectorAll('[data-toggle-password]').forEach(botao => {
    botao.onclick = () => {
      const campo = document.getElementById(botao.dataset.togglePassword);
      const mostrar = campo.type === 'password';
      campo.type = mostrar ? 'text' : 'password';
      botao.textContent = mostrar ? 'Ocultar' : 'Mostrar';
      botao.setAttribute('aria-label', `${mostrar ? 'Ocultar' : 'Mostrar'} senha`);
      botao.setAttribute('aria-pressed', String(mostrar));
    };
  });

  document.getElementById('user-cad-senha').addEventListener('input', () => {
    atualizarIndicadorForcaSenha('user-cad-senha', 'user-cad-senha-progresso', 'user-cad-senha-feedback');
    document.getElementById('user-cad-confirma-senha').dispatchEvent(new Event('input'));
  });
  document.getElementById('user-redefinir-senha').addEventListener('input', () => {
    atualizarIndicadorForcaSenha('user-redefinir-senha', 'user-redefinir-senha-progresso', 'user-redefinir-senha-feedback');
    document.getElementById('user-redefinir-confirma-senha').dispatchEvent(new Event('input'));
  });

  [
    ['user-cad-senha', 'user-cad-confirma-senha', 'user-cad-confirma-feedback'],
    ['user-redefinir-senha', 'user-redefinir-confirma-senha', 'user-redefinir-confirma-feedback']
  ].forEach(([senhaId, confirmacaoId, feedbackId]) => {
    const senha = document.getElementById(senhaId);
    const confirmacao = document.getElementById(confirmacaoId);
    confirmacao.addEventListener('input', () => {
      const feedback = document.getElementById(feedbackId);
      if (!confirmacao.value) {
        feedback.textContent = '';
        feedback.className = 'feedback-campo';
      } else if (confirmacao.value === senha.value) {
        feedback.textContent = 'As senhas coincidem.';
        feedback.className = 'feedback-campo sucesso';
      } else {
        feedback.textContent = 'As senhas não coincidem.';
        feedback.className = 'feedback-campo erro';
      }
    });
  });

  document.getElementById('btn-sair').onclick = sairDaConta;

  document.getElementById('form-edicao-leitura').onsubmit = async (event) => {
    event.preventDefault();
    const botao = document.getElementById('btn-salvar-edicao');
    botao.disabled = true;
    botao.textContent = 'Salvando...';
    try {
      await salvarEdicaoLeitura(
        document.getElementById('edicao-leitura-nome').value,
        document.getElementById('edicao-leitura-paginas').value
      );
    } finally {
      botao.disabled = false;
      botao.textContent = 'Salvar edição';
    }
  };

  document.getElementById('btn-apagar-edicao').onclick = async (event) => {
    const botao = event.currentTarget;
    botao.disabled = true;
    try {
      await apagarEdicaoLeitura();
    } finally {
      botao.disabled = false;
    }
  };

  document.getElementById('form-progresso-leitura').onsubmit = async (event) => {
    event.preventDefault();
    const botao = document.getElementById('btn-salvar-progresso');
    botao.disabled = true;
    botao.textContent = 'Registrando...';
    try {
      await salvarProgressoLeitura(
        document.getElementById('progresso-data').value,
        document.getElementById('progresso-paginas').value
      );
    } finally {
      botao.disabled = false;
      botao.textContent = 'Registrar leitura';
    }
  };

  document.getElementById('progresso-data').addEventListener('change', () => {
    if (typeof prepararPaginaLeituraPorData === 'function') {
      prepararPaginaLeituraPorData();
    }
  });
  document.getElementById('progresso-paginas').addEventListener('input', () => {
    if (typeof atualizarCampoPaginaLeitura === 'function') {
      atualizarCampoPaginaLeitura();
    }
  });

  document.getElementById('form-metas-leitura').onsubmit = async (event) => {
    event.preventDefault();
    const botao = document.getElementById('btn-salvar-metas');
    botao.disabled = true;
    botao.textContent = 'Salvando...';
    try {
      await salvarMetasLeitura(
        document.getElementById('meta-paginas-dia').value,
        document.getElementById('meta-paginas-semana').value
      );
    } finally {
      botao.disabled = false;
      botao.textContent = 'Salvar metas';
    }
  };

  document.getElementById('arquivo-ano').onchange = renderizarArquivoAnualLeitura;

  document.getElementById('btn-gerar-cartao-progresso').onclick = gerarCartaoProgresso;
  document.getElementById('btn-compartilhar-cartao-progresso').onclick = compartilharCartaoProgresso;
  document.getElementById('btn-baixar-cartao-progresso').onclick = baixarCartaoProgresso;
  document.getElementById('btn-salvar-publicacao-progresso').onclick = async (event) => {
    const botao = event.currentTarget;
    botao.disabled = true;
    try {
      await salvarPreferenciaCompartilhamento();
    } finally {
      botao.disabled = false;
    }
  };

  // Abas do Painel Admin
  document.getElementById('tab-btn-livro').onclick = () => ativarAbaAdmin('livro');
  document.getElementById('tab-btn-usuarios').onclick = () => ativarAbaAdmin('usuarios');
  document.getElementById('tab-btn-estante').onclick = () => ativarAbaAdmin('estante');
  document.getElementById('btn-atualizar-estantes-admin').onclick = carregarEstantesAdmin;
  document.getElementById('tab-btn-visitas').onclick = () => ativarAbaAdmin('visitas');
  document.getElementById('tab-btn-guia').onclick = () => ativarAbaAdmin('guia');
  document.getElementById('btn-atualizar-visitas').onclick = carregarVisitasAdmin;

  // Gêneros e busca de livros
  document.getElementById('busca-genero-admin').oninput = filtrarGenerosAdmin;
  document.getElementById('btn-limpar-generos').onclick = () => definirGenerosSelecionados([]);
  document.getElementById('btn-buscar-api').onclick = executarBuscaLivros;
  document.getElementById('input-busca-livro').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      executarBuscaLivros();
    }
  });

  // Salvar / Editar Módulo do Clube
  document.getElementById('btn-cancelar-edicao').onclick = resetarFormulario;
  document.getElementById('form-encontro').onsubmit = async (e) => {
    e.preventDefault();
    if (!estadoApp.ehAdminMaster) {
      return alert('Apenas o Admin Master pode publicar ou editar módulos principais.');
    }

    const generosSelecionados = obterGenerosSelecionados();
    if (!generosSelecionados.length) {
      return alert('Selecione pelo menos um gênero para o livro.');
    }

    const paginasTotais = parseInt(document.getElementById('livro-paginas-totais').value, 10) || 0;
    const notaRaw = document.getElementById('livro-nota').value;
    const nota = notaRaw !== '' ? parseFloat(notaRaw) : null;
    if (paginasTotais < 0) {
      return alert('Páginas não podem ser negativas.');
    }
    if (nota !== null && (Number.isNaN(nota) || nota < 0 || nota > 5)) {
      return alert('A nota deve estar entre 0 e 5.');
    }

    const btnSalvar = document.getElementById('btn-salvar-modulo');
    const editId = document.getElementById('edit-id').value;
    if (editId) {
      const livroAtual = estadoApp.encontros.find(item => String(item.id) === String(editId));
      if (!confirm(`Salvar as alterações de “${livroAtual?.titulo || 'este registro'}”?`)) return;
    }
    btnSalvar.disabled = true;
    btnSalvar.textContent = 'Processando e salvando...';

    try {
      let urlsFotos = editId ? [...estadoApp.fotosEmEdicao] : [];
      const arquivos = document.getElementById('encontro-fotos').files;

      for (const file of arquivos) {
        try {
          const url = await fazerUploadFotoComprimida(file, 'encontro');
          if (url) urlsFotos.push(url);
        } catch (err) {
          console.error('Erro ao comprimir/enviar foto:', err);
          throw new Error('Uma foto não pôde ser enviada. Confira o formato e tente novamente.');
        }
      }

      const dadosModulo = {
        titulo: document.getElementById('livro-titulo').value.trim(),
        autor: document.getElementById('livro-autor').value.trim(),
        capa: document.getElementById('livro-capa').value.trim(),
        genero: generosSelecionados.join(', '),
        status: document.getElementById('livro-status').value,
        data_encontro: document.getElementById('encontro-data').value,
        horario_local: document.getElementById('encontro-local').value.trim(),
        paginas_totais: paginasTotais,
        pagina_meta: 0,
        meta_texto: document.getElementById('livro-meta-texto').value.trim(),
        nota,
        bio_autor: document.getElementById('autor-bio').value.trim(),
        discussao: document.getElementById('encontro-discussao').value.trim(),
        fotos: urlsFotos,
        tipo_postagem: editId ? (document.getElementById('edit-tipo-postagem').value || 'clube') : 'clube',
        autor_postagem_id: editId
          ? (document.getElementById('edit-autor-postagem-id').value || estadoApp.usuario?.id || null)
          : (estadoApp.usuario?.id || null),
        autor_postagem_nome: editId
          ? (document.getElementById('edit-autor-postagem-nome').value || estadoApp.perfilUsuario?.nome || '')
          : (estadoApp.perfilUsuario?.nome || '')
      };

      const query = editId
        ? supabaseClient.from('encontros').update(dadosModulo).eq('id', editId)
        : supabaseClient.from('encontros').insert([dadosModulo]);
      const { error: erroOperacao } = await query;
      if (erroOperacao) throw erroOperacao;

      resetarFormulario();
      await carregarEncontros();
    } catch (error) {
      alert('Erro ao salvar: ' + error.message);
    } finally {
      btnSalvar.disabled = false;
      btnSalvar.textContent = document.getElementById('edit-id').value
        ? 'Salvar Alterações'
        : 'Publicar no Site';
    }
  };

  // Guia de Discussão
  document.getElementById('form-guia').onsubmit = async (e) => {
    e.preventDefault();
    if (!estadoApp.ehAdminMaster) return alert('Apenas o Admin Master pode editar o guia.');
    if (!confirm('Salvar as alterações do guia de discussão?')) return;

    const btn = document.getElementById('btn-salvar-guia');
    btn.disabled = true;
    btn.textContent = 'Salvando...';

    const titulo = document.getElementById('guia-titulo-input').value;
    const conteudo = document.getElementById('guia-conteudo-input').value;

    const { error } = await supabaseClient
      .from('guia_clube')
      .upsert({ id: 1, titulo, conteudo });

    btn.disabled = false;
    btn.textContent = 'Salvar Guia Atualizado';

    if (error) return alert('Erro ao salvar guia: ' + error.message);
    alert('Guia de discussão atualizado com sucesso!');
    carregarGuia();
  };

  // Indicações e Filtros
  document.getElementById('form-indicacao').onsubmit = (e) => {
    e.preventDefault();
    criarIndicacaoLivro({
      titulo: document.getElementById('indicacao-titulo').value.trim(),
      autor: document.getElementById('indicacao-autor').value.trim(),
      genero: document.getElementById('indicacao-genero').value,
      motivo: document.getElementById('indicacao-motivo').value.trim(),
      botao: document.getElementById('btn-enviar-indicacao')
    });
  };

  let temporizadorRestricaoIndicacao = null;
  ['indicacao-titulo', 'indicacao-autor'].forEach(idCampo => {
    document.getElementById(idCampo).addEventListener('input', () => {
      clearTimeout(temporizadorRestricaoIndicacao);
      temporizadorRestricaoIndicacao = setTimeout(() => {
        if (typeof verificarIndicacaoSelecionada === 'function') {
          verificarIndicacaoSelecionada();
        }
      }, 300);
    });
  });
  document.getElementById('form-indicacao').addEventListener('reset', () => {
    setTimeout(() => {
      const feedback = document.getElementById('indicacao-restricao');
      const botao = document.getElementById('btn-enviar-indicacao');
      if (feedback) {
        feedback.textContent = '';
        feedback.className = 'feedback-campo';
      }
      if (botao) botao.disabled = false;
    });
  });

  document.getElementById('btn-buscar-indicacao').addEventListener('click', buscarIndicacaoAutomatica);
  let temporizadorBuscaIndicacao = null;
  document.getElementById('indicacao-busca').addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      buscarIndicacaoAutomatica();
    }
  });
  document.getElementById('indicacao-busca').addEventListener('input', () => {
    clearTimeout(temporizadorBuscaIndicacao);
    temporizadorBuscaIndicacao = setTimeout(() => {
      if (document.getElementById('indicacao-busca').value.trim().length >= 3) {
        buscarIndicacaoAutomatica();
      }
    }, 500);
  });
  document.getElementById('indicacao-resultados-busca').addEventListener('click', event => {
    const resultado = event.target.closest('[data-indicacao-indice]');
    if (!resultado) return;
    let livros = [];
    try {
      livros = JSON.parse(document.getElementById('indicacao-resultados-busca').dataset.indicacaoLivros || '[]');
    } catch {
      livros = [];
    }
    const livro = livros[Number(resultado.dataset.indicacaoIndice)];
    if (livro) preencherIndicacaoComLivro(livro);
  });

  document.getElementById('btn-buscar-estante').addEventListener('click', buscarLivrosEstante);
  document.getElementById('estante-busca').addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      buscarLivrosEstante();
    }
  });
  document.getElementById('estante-resultados-busca').addEventListener('click', event => {
    const resultado = event.target.closest('[data-estante-indice]');
    if (resultado) selecionarLivroBuscaEstante(Number(resultado.dataset.estanteIndice));
  });
  document.getElementById('form-estante-livro').addEventListener('submit', salvarLivroEstante);
  document.getElementById('estante-filtro-status').addEventListener('change', renderizarMinhaEstante);
  document.getElementById('btn-cancelar-estante').addEventListener('click', resetarFormularioEstante);
  document.querySelectorAll('[data-perfil-tab]').forEach(botao => {
    botao.addEventListener('click', () => {
      const aba = botao.dataset.perfilTab;
      document.querySelectorAll('[data-perfil-tab]').forEach(elemento => {
        const ativo = elemento.dataset.perfilTab === aba;
        elemento.className = ativo ? 'btn-primario' : 'btn-secundario';
        elemento.setAttribute('aria-selected', String(ativo));
      });
      document.querySelectorAll('[data-perfil-painel]').forEach(painel => {
        painel.classList.toggle('oculto', painel.dataset.perfilPainel !== aba);
      });
    });
  });
  document.querySelectorAll('[data-estante-tab]').forEach(botao => {
    botao.addEventListener('click', () => {
      const aba = botao.dataset.estanteTab;
      document.querySelectorAll('[data-estante-tab]').forEach(elemento => {
        const ativo = elemento.dataset.estanteTab === aba;
        elemento.className = ativo ? 'btn-primario' : 'btn-secundario';
        elemento.setAttribute('aria-selected', String(ativo));
      });
      document.querySelectorAll('[data-estante-painel]').forEach(painel => {
        painel.classList.toggle('oculto', painel.dataset.estantePainel !== aba);
      });
    });
  });
  document.querySelectorAll('[data-comunidade-tab]').forEach(botao => {
    botao.addEventListener('click', () => {
      ativarAbaPorNome('comunidade', botao.dataset.comunidadeTab);
    });
  });

  function ativarAbaPorNome(tipo, nome, direcao = '') {
    const botoes = document.querySelectorAll(`[data-${tipo}-tab]`);
    const painelAtributo = `data-${tipo}-painel`;
    const painelAtual = document.querySelector(`[${painelAtributo}]:not(.oculto)`);
    const painelDestino = document.querySelector(`[${painelAtributo}="${nome}"]`);
    if (painelDestino === painelAtual) return;

    botoes.forEach(botao => {
      const ativo = botao.dataset[`${tipo}Tab`] === nome;
      botao.className = ativo ? 'btn-primario' : 'btn-secundario';
      botao.setAttribute('aria-selected', String(ativo));
      if (ativo && window.innerWidth <= 600) {
        botao.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    if (painelAtual && direcao) {
      painelAtual.classList.remove('aba-swipe-entrada-esquerda', 'aba-swipe-entrada-direita');
      painelAtual.classList.add(
        direcao === 'esquerda' ? 'aba-swipe-saida-esquerda' : 'aba-swipe-saida-direita'
      );
    }

    window.setTimeout(() => {
      document.querySelectorAll(`[${painelAtributo}]`).forEach(painel => {
        painel.classList.toggle('oculto', painel.dataset[`${tipo}Painel`] !== nome);
        painel.classList.remove('aba-swipe-saida-esquerda', 'aba-swipe-saida-direita');
      });
      if (painelDestino && direcao) {
        painelDestino.classList.remove('aba-swipe-entrada-esquerda', 'aba-swipe-entrada-direita');
        void painelDestino.offsetWidth;
        painelDestino.classList.add(
          direcao === 'esquerda' ? 'aba-swipe-entrada-esquerda' : 'aba-swipe-entrada-direita'
        );
        window.setTimeout(() => {
          painelDestino.classList.remove('aba-swipe-entrada-esquerda', 'aba-swipe-entrada-direita');
        }, 300);
      }
    }, direcao ? 180 : 0);
  }

  function configurarSwipeAbasInternas(tipo, nomes) {
    nomes.forEach(nome => {
      const painel = document.querySelector(`[data-${tipo}-painel="${nome}"]`);
      if (!painel) return;

      let inicioX = 0;
      let inicioY = 0;
      painel.addEventListener('touchstart', event => {
        if (event.changedTouches.length !== 1) return;
        if (event.target.closest('input, textarea, select, button, a')) return;
        inicioX = event.changedTouches[0].clientX;
        inicioY = event.changedTouches[0].clientY;
      }, { passive: true });
      painel.addEventListener('touchend', event => {
        if (event.changedTouches.length !== 1) return;
        if (event.target.closest('input, textarea, select, button, a')) return;
        const fimX = event.changedTouches[0].clientX;
        const fimY = event.changedTouches[0].clientY;
        const deslocamentoX = fimX - inicioX;
        const deslocamentoY = fimY - inicioY;
        if (Math.abs(deslocamentoX) < 55 || Math.abs(deslocamentoX) < Math.abs(deslocamentoY) * 1.25) return;

        const indiceAtual = nomes.indexOf(nome);
        const indiceDestino = deslocamentoX < 0
          ? Math.min(nomes.length - 1, indiceAtual + 1)
          : Math.max(0, indiceAtual - 1);
        if (indiceDestino !== indiceAtual) {
          ativarAbaPorNome(
            tipo,
            nomes[indiceDestino],
            deslocamentoX < 0 ? 'esquerda' : 'direita'
          );
        }
      }, { passive: true });
    });
  }

  configurarSwipeAbasInternas('perfil', ['identidade', 'leituras', 'compartilhamento']);
  configurarSwipeAbasInternas('estante', ['adicionar', 'colecao']);
  configurarSwipeAbasInternas('comunidade', ['indicacoes', 'leituras']);

  function configurarSwipePaginasMobile() {
    const main = document.querySelector('main');
    if (!main) return;
    let inicioX = 0;
    let inicioY = 0;

    main.addEventListener('touchstart', event => {
      if (window.innerWidth > 600 || event.changedTouches.length !== 1) return;
      inicioX = event.changedTouches[0].clientX;
      inicioY = event.changedTouches[0].clientY;
    }, { passive: true });

    main.addEventListener('touchend', event => {
      if (window.innerWidth > 600 || event.changedTouches.length !== 1) return;
      if (event.target.closest(
        'input, textarea, select, button, a, [data-perfil-painel], [data-estante-painel]'
      )) return;

      const fimX = event.changedTouches[0].clientX;
      const fimY = event.changedTouches[0].clientY;
      const deslocamentoX = fimX - inicioX;
      const deslocamentoY = fimY - inicioY;
      if (Math.abs(deslocamentoX) < 75 || Math.abs(deslocamentoX) < Math.abs(deslocamentoY) * 1.35) return;

      const paginas = ['inicio', 'metricas', 'livros', 'escritores', 'comunidade'];
      if (estadoApp.usuario) paginas.push('estante', 'membros');
      if (estadoApp.ehAdminMaster) paginas.push('admin');
      const indiceAtual = paginas.indexOf(paginaAtualApp);
      if (indiceAtual < 0) return;

      const indiceDestino = deslocamentoX < 0
        ? Math.min(paginas.length - 1, indiceAtual + 1)
        : Math.max(0, indiceAtual - 1);
      if (indiceDestino !== indiceAtual) {
        direcaoTrocaPagina = deslocamentoX < 0 ? 'esquerda' : 'direita';
        navegarParaPagina(paginas[indiceDestino]);
      }
    }, { passive: true });
  }

  configurarSwipePaginasMobile();

  const campoMotivoIndicacao = document.getElementById('indicacao-motivo');
  const ajustarAlturaMotivoIndicacao = () => {
    campoMotivoIndicacao.style.height = '3.1rem';
    campoMotivoIndicacao.style.height = `${campoMotivoIndicacao.scrollHeight}px`;
  };

  campoMotivoIndicacao.addEventListener('input', ajustarAlturaMotivoIndicacao);
  campoMotivoIndicacao.addEventListener('focus', ajustarAlturaMotivoIndicacao);
  document.getElementById('form-indicacao').addEventListener('reset', () => {
    requestAnimationFrame(() => {
      campoMotivoIndicacao.style.height = '3.1rem';
    });
  });

  document.getElementById('filtro-tipo').onchange = renderizarTela;
  document.getElementById('filtro-status').onchange = renderizarTela;
  document.getElementById('filtro-genero').onchange = renderizarTela;
  document.getElementById('filtro-texto').oninput = renderizarTela;
}

montarSeletoresDeGenero();
registrarEventos();
carregarTemaApp();
window.addEventListener('resize', atualizarVisibilidadeMetricasGrupo);
aplicarPaginaApp('inicio', false);
window.setInterval(() => {
  const mobile = window.matchMedia('(max-width: 760px)').matches;
  const metricasEstaoVisiveis = mobile
    ? paginaAtualApp === 'inicio'
    : paginaAtualApp === 'metricas';
  if (metricasEstaoVisiveis && !document.hidden) carregarMetricasGrupo();
}, 60000);
iniciarMonitoramentoRecuperacaoSenha();
inicializarRastreamentoVisitas().catch(error => {
  console.error('Não foi possível registrar a visita ao site:', error);
});
carregarGuia();
carregarEncontros().then(async () => {
  await verificarSessao();
  const paginaSolicitada = obterPaginaSolicitada();
  if (paginaSolicitada !== 'inicio') aplicarPaginaApp(paginaSolicitada, false);
  inicializarNavegacao();
  await carregarPerfilCompartilhadoSolicitado();
});