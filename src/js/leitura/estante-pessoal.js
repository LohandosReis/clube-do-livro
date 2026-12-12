const STATUS_ESTANTE = {
  lendo: 'Estou lendo',
  quero_ler: 'Quero ler',
  pausado: 'Pausado',
  concluido: 'Concluído'
};

let livrosEstantePessoal = [];
let livrosEstantePublicos = [];
let resultadosBuscaEstante = [];

function dataLocalISO() {
  const data = new Date();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

function renderizarEstatisticasEstante(livros) {
  const lendo = livros.filter(livro => livro.status === 'lendo').length;
  const concluidos = livros.filter(livro => livro.status === 'concluido').length;
  const paginasLidas = livros.reduce((total, livro) => total + (Number(livro.paginas_lidas) || 0), 0);

  document.getElementById('estante-estatisticas').innerHTML = `
    <div class="stat-card"><span class="stat-numero">${livros.length}</span><span class="stat-label">Livros na estante</span></div>
    <div class="stat-card"><span class="stat-numero">${lendo}</span><span class="stat-label">Em andamento</span></div>
    <div class="stat-card"><span class="stat-numero">${concluidos}</span><span class="stat-label">Concluídos</span></div>
    <div class="stat-card"><span class="stat-numero">${paginasLidas}</span><span class="stat-label">Páginas lidas</span></div>
  `;
}

function criarCartaoLivroEstante(livro, { publico = false } = {}) {
  const totalPaginas = Number(livro.paginas_totais) || 0;
  const paginasLidas = Number(livro.paginas_lidas) || 0;
  const percentual = totalPaginas > 0
    ? Math.min(100, Math.round(paginasLidas / totalPaginas * 100))
    : null;
  const fotoCapa = livro.capa_url || 'https://placehold.co/120x170?text=Sem+Capa';
  const autor = livro.autor || 'Autor desconhecido';
  const nota = livro.nota === null || livro.nota === undefined
    ? ''
    : `<span class="estante-livro-nota">★ ${escaparHTML(livro.nota)}</span>`;
  let identidade = '';

  if (publico) {
    const nome = livro.nome_publico || 'Membro do Clube';
    const fotoPerfil = livro.foto_perfil || avatarPadrao(nome);
    identidade = `
      <div class="estante-membro">
        <img src="${escaparHTML(fotoPerfil)}" alt="" loading="lazy">
        <span>${escaparHTML(nome)}</span>
      </div>
    `;
  }

  const progresso = percentual === null
    ? ''
    : `<div class="estante-progresso">
         <div class="progresso-container"><div class="progresso-barra" style="width:${percentual}%"></div></div>
         <small>${paginasLidas} de ${totalPaginas} páginas (${percentual}%)</small>
       </div>`;
  const notaPessoal = !publico && livro.observacoes
    ? `<p class="estante-anotacao"><strong>Anotação privada:</strong> ${escaparHTML(livro.observacoes)}</p>`
    : '';
  const acoes = publico
    ? `<button type="button" class="btn-secundario btn-mini" data-action="compartilhar-livro-estante" data-id="${livro.id}">Compartilhar</button>`
    : `
        <button type="button" class="btn-secundario btn-mini" data-action="compartilhar-livro-estante" data-id="${livro.id}">Compartilhar</button>
        <button type="button" class="btn-secundario btn-mini" data-action="editar-livro-estante" data-id="${livro.id}">Editar</button>
        <button type="button" class="btn-perigo btn-mini" data-action="excluir-livro-estante" data-id="${livro.id}">Excluir</button>
      `;

  return `
    <article class="estante-livro-card">
      <img class="estante-capa" src="${escaparHTML(fotoCapa)}" alt="Capa de ${escaparHTML(livro.titulo)}" loading="lazy">
      <div class="estante-livro-conteudo">
        ${identidade}
        <div class="estante-livro-topo">
          <div>
            <h4>${escaparHTML(livro.titulo)}</h4>
            <p class="estante-livro-autor">${escaparHTML(autor)}</p>
          </div>
          <span class="estante-status estante-status-${escaparHTML(livro.status)}">${escaparHTML(STATUS_ESTANTE[livro.status] || 'Sem status')}</span>
        </div>
        <div class="estante-livro-dados">
          ${totalPaginas ? `<span>${totalPaginas} páginas</span>` : ''}
          ${nota}
          ${livro.compartilhado && !publico ? '<span>Publicado no site</span>' : ''}
        </div>
        ${progresso}
        ${notaPessoal}
        <div class="estante-livro-acoes">${acoes}</div>
      </div>
    </article>
  `;
}

function renderizarMinhaEstante() {
  const container = document.getElementById('estante-minhas-obras');
  const filtro = document.getElementById('estante-filtro-status').value;
  const livrosVisiveis = filtro === 'todos'
    ? livrosEstantePessoal
    : livrosEstantePessoal.filter(livro => livro.status === filtro);

  renderizarEstatisticasEstante(livrosEstantePessoal);
  if (!livrosVisiveis.length) {
    container.innerHTML = filtro === 'todos'
      ? '<p class="texto-suave">Sua estante está vazia. Busque um livro ou preencha os dados manualmente para começar.</p>'
      : '<p class="texto-suave">Nenhum livro corresponde a este filtro.</p>';
    return;
  }

  container.innerHTML = livrosVisiveis.map(livro => criarCartaoLivroEstante(livro)).join('');
}

async function carregarEstantePessoal() {
  const container = document.getElementById('estante-minhas-obras');
  if (!estadoApp.usuario) {
    container.textContent = 'Entre na sua conta para acessar sua estante pessoal.';
    return;
  }

  container.textContent = 'Carregando sua estante...';
  try {
    const [livros, anotacoes] = await Promise.all([
      supabaseClient
        .from('estante_livros_pessoais')
        .select('*')
        .eq('usuario_id', estadoApp.usuario.id)
        .order('atualizado_em', { ascending: false }),
      supabaseClient
        .from('estante_anotacoes_privadas')
        .select('livro_id, anotacao')
        .eq('usuario_id', estadoApp.usuario.id)
    ]);
    if (livros.error) throw livros.error;
    if (anotacoes.error) throw anotacoes.error;

    const anotacoesPorLivro = new Map((anotacoes.data || []).map(item => [String(item.livro_id), item.anotacao]));
    livrosEstantePessoal = (livros.data || []).map(livro => ({
      ...livro,
      observacoes: anotacoesPorLivro.get(String(livro.id)) || ''
    }));
    renderizarMinhaEstante();
  } catch (error) {
    console.error('Erro ao carregar a estante pessoal:', error);
    container.innerHTML = '<p class="mensagem-conta erro">Não foi possível carregar sua estante. Verifique a conexão e se a migração de estantes pessoais do Supabase foi aplicada.</p>';
  }
}

function limparEstantePessoal() {
  livrosEstantePessoal = [];
  document.getElementById('estante-estatisticas').innerHTML = '';
  document.getElementById('estante-minhas-obras').textContent =
    'Entre na sua conta para acessar sua estante pessoal.';
  resetarFormularioEstante();
}

async function carregarEstantePublica() {
  const container = document.getElementById('lista-estante-publica');
  if (!container) return;

  container.textContent = 'Carregando livros compartilhados...';
  try {
    const { data, error } = await supabaseClient.rpc('clube_estante_livros_publicos');
    if (error) throw error;

    const livroAtual = estadoApp.encontros.find(
      encontro => encontro.status === 'atual' && (encontro.tipo_postagem || 'clube') === 'clube'
    );
    const tituloAtual = String(livroAtual?.titulo || '').trim().toLocaleLowerCase('pt-BR');
    const prioridade = livro => {
      if (tituloAtual && String(livro.titulo || '').trim().toLocaleLowerCase('pt-BR') === tituloAtual) return 0;
      if (livro.status === 'lendo') return 1;
      if (livro.status === 'quero_ler') return 2;
      if (livro.status === 'concluido') return 3;
      return 4;
    };
    livrosEstantePublicos = (data || []).slice().sort(
      (a, b) => prioridade(a) - prioridade(b)
    );
    const fotosAssinadas = await assinarFotosDePerfis(
      livrosEstantePublicos.map(livro => ({ foto_url: livro.foto_perfil || '' }))
    );
    livrosEstantePublicos = livrosEstantePublicos.map((livro, indice) => ({
      ...livro,
      foto_perfil: fotosAssinadas[indice].foto_url
    }));
    container.innerHTML = livrosEstantePublicos.length
      ? livrosEstantePublicos.map(livro => criarCartaoLivroEstante(livro, { publico: true })).join('')
      : '<p class="texto-suave">Ainda não há livros compartilhados. Você pode ser a primeira pessoa a publicar um livro pela sua estante.</p>';
  } catch (error) {
    console.error('Erro ao carregar livros compartilhados:', error);
    container.innerHTML = '<p class="mensagem-conta erro">Não foi possível carregar os livros compartilhados. Verifique a conexão e se a migração de estantes pessoais do Supabase foi aplicada.</p>';
  }
}

async function buscarLivrosEstante() {
  const termo = document.getElementById('estante-busca').value.trim();
  const botao = document.getElementById('btn-buscar-estante');
  const container = document.getElementById('estante-resultados-busca');
  if (!termo) {
    container.textContent = 'Digite um título ou autor para buscar.';
    return;
  }

  botao.disabled = true;
  container.textContent = 'Buscando nos catálogos...';
  try {
    resultadosBuscaEstante = await buscarLivrosCatalogo(termo);
    if (!resultadosBuscaEstante.length) {
      container.innerHTML = '<small>Nenhum livro encontrado. Você pode preencher os dados manualmente.</small>';
      return;
    }

    container.innerHTML = resultadosBuscaEstante.map((livro, indice) => `
      <button type="button" class="item-api" data-estante-indice="${indice}">
        <img src="${escaparHTML(livro.capa)}" alt="" loading="lazy">
        <span><strong>${escaparHTML(livro.titulo)}</strong><br>
          <small>${escaparHTML(livro.autor)}${livro.paginas ? ` • ${escaparHTML(livro.paginas)} págs.` : ''}</small><br>
          <small>Fonte: ${escaparHTML(livro.fonte)}</small>
        </span>
      </button>
    `).join('');
  } catch (error) {
    console.error('Erro na busca da estante pessoal:', error);
    container.innerHTML = '<small>Não foi possível buscar livros agora. Tente novamente ou preencha os dados manualmente.</small>';
  } finally {
    botao.disabled = false;
  }
}

function selecionarLivroBuscaEstante(indice) {
  const livro = resultadosBuscaEstante[indice];
  if (!livro) return;

  document.getElementById('estante-titulo').value = livro.titulo || '';
  document.getElementById('estante-autor').value = livro.autor || '';
  document.getElementById('estante-capa').value = /^https?:\/\//i.test(livro.capa || '') ? livro.capa : '';
  document.getElementById('estante-paginas-totais').value = livro.paginas || '';
  document.getElementById('estante-resultados-busca').innerHTML =
    `<small>Livro selecionado: ${escaparHTML(livro.titulo)}. Revise os dados antes de salvar.</small>`;
}

function prepararEdicaoLivroEstante(id) {
  const livro = livrosEstantePessoal.find(item => String(item.id) === String(id));
  if (!livro) return;
  document.querySelectorAll('[data-estante-tab]').forEach(elemento => {
    const ativo = elemento.dataset.estanteTab === 'adicionar';
    elemento.className = ativo ? 'btn-primario' : 'btn-secundario';
    elemento.setAttribute('aria-selected', String(ativo));
  });
  document.querySelectorAll('[data-estante-painel]').forEach(painel => {
    painel.classList.toggle('oculto', painel.dataset.estantePainel !== 'adicionar');
  });

  document.getElementById('estante-livro-id').value = livro.id;
  document.getElementById('estante-titulo').value = livro.titulo || '';
  document.getElementById('estante-autor').value = livro.autor || '';
  document.getElementById('estante-capa').value = livro.capa_url || '';
  document.getElementById('estante-status').value = livro.status;
  document.getElementById('estante-paginas-totais').value = livro.paginas_totais || '';
  document.getElementById('estante-paginas-lidas').value = livro.paginas_lidas || 0;
  document.getElementById('estante-data-inicio').value = livro.data_inicio || '';
  document.getElementById('estante-nota').value = livro.nota ?? '';
  document.getElementById('estante-observacoes').value = livro.observacoes || '';
  document.getElementById('estante-compartilhar-site').checked = Boolean(livro.compartilhado);
  document.getElementById('estante-form-titulo').textContent = 'Editar livro da estante';
  document.getElementById('btn-salvar-estante').textContent = 'Salvar alterações';
  document.getElementById('btn-cancelar-estante').classList.remove('oculto');
  document.getElementById('form-estante-livro').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetarFormularioEstante() {
  const formulario = document.getElementById('form-estante-livro');
  formulario.reset();
  document.getElementById('estante-livro-id').value = '';
  document.getElementById('estante-form-titulo').textContent = 'Adicionar livro';
  document.getElementById('btn-salvar-estante').textContent = 'Adicionar à minha estante';
  document.getElementById('btn-cancelar-estante').classList.add('oculto');
  document.getElementById('estante-resultados-busca').textContent = '';
}

async function salvarLivroEstante(event) {
  event.preventDefault();
  if (!estadoApp.usuario) {
    alert('Entre na sua conta para adicionar livros à sua estante.');
    return;
  }

  const titulo = document.getElementById('estante-titulo').value.trim();
  const autor = document.getElementById('estante-autor').value.trim();
  const capaUrl = document.getElementById('estante-capa').value.trim();
  const paginasTotais = Number(document.getElementById('estante-paginas-totais').value) || 0;
  const paginasLidas = Number(document.getElementById('estante-paginas-lidas').value) || 0;
  const notaValor = document.getElementById('estante-nota').value;
  const status = document.getElementById('estante-status').value;
  const id = document.getElementById('estante-livro-id').value;
  const botao = document.getElementById('btn-salvar-estante');

  if (!titulo || !autor) {
    alert('Informe o título e o autor do livro.');
    return;
  }
  if (paginasTotais < 0 || paginasLidas < 0 || paginasLidas > 100000 || paginasTotais > 100000) {
    alert('Informe uma quantidade válida de páginas.');
    return;
  }
  if (paginasTotais > 0 && paginasLidas > paginasTotais) {
    alert('As páginas lidas não podem ultrapassar o total de páginas.');
    return;
  }
  if (notaValor !== '' && (Number(notaValor) < 0 || Number(notaValor) > 5)) {
    alert('A nota deve estar entre 0 e 5.');
    return;
  }

  const livroExistente = id
    ? livrosEstantePessoal.find(livro => String(livro.id) === String(id))
    : null;
  const dataConclusao = status === 'concluido'
    ? livroExistente?.data_conclusao || dataLocalISO()
    : null;
  const paginasFinais = status === 'concluido' && paginasTotais > 0 ? paginasTotais : paginasLidas;
  const registro = {
    usuario_id: estadoApp.usuario.id,
    titulo,
    autor,
    capa_url: capaUrl,
    paginas_totais: paginasTotais,
    paginas_lidas: paginasFinais,
    status,
    data_inicio: document.getElementById('estante-data-inicio').value || null,
    data_conclusao: dataConclusao,
    nota: notaValor !== '' ? Number(notaValor) : null,
    compartilhado: document.getElementById('estante-compartilhar-site').checked,
    atualizado_em: new Date().toISOString()
  };
  const anotacao = document.getElementById('estante-observacoes').value.trim();

  botao.disabled = true;
  try {
    const resultado = id
      ? await supabaseClient.from('estante_livros_pessoais').update(registro)
        .eq('id', id).eq('usuario_id', estadoApp.usuario.id).select('id').single()
      : await supabaseClient.from('estante_livros_pessoais').insert([registro]).select('id').single();
    if (resultado.error) throw resultado.error;

    const livroId = resultado.data.id;
    const resultadoAnotacao = anotacao
      ? await supabaseClient.from('estante_anotacoes_privadas').upsert({
        livro_id: livroId,
        usuario_id: estadoApp.usuario.id,
        anotacao
      }, { onConflict: 'livro_id,usuario_id' })
      : await supabaseClient.from('estante_anotacoes_privadas').delete()
        .eq('livro_id', livroId).eq('usuario_id', estadoApp.usuario.id);
    if (resultadoAnotacao.error) {
      await carregarEstantePessoal();
      prepararEdicaoLivroEstante(livroId);
      throw new Error(`O livro foi salvo, mas a anotação privada não pôde ser atualizada: ${resultadoAnotacao.error.message}`);
    }

    resetarFormularioEstante();
    await carregarEstantePessoal();
    await carregarEstantePublica();
  } catch (error) {
    console.error('Erro ao salvar livro na estante:', error);
    alert(`Não foi possível salvar o livro: ${error.message}`);
  } finally {
    botao.disabled = false;
  }
}

async function excluirLivroEstante(id) {
  const livro = livrosEstantePessoal.find(item => String(item.id) === String(id));
  if (!livro || !estadoApp.usuario) return;
  if (!confirm(`Remover “${livro.titulo}” da sua estante?`)) return;

  const { error } = await supabaseClient
    .from('estante_livros_pessoais')
    .delete()
    .eq('id', id)
    .eq('usuario_id', estadoApp.usuario.id);
  if (error) {
    console.error('Erro ao excluir livro da estante:', error);
    alert(`Não foi possível remover o livro: ${error.message}`);
    return;
  }

  if (document.getElementById('estante-livro-id').value === String(id)) resetarFormularioEstante();
  await carregarEstantePessoal();
  await carregarEstantePublica();
}

async function compartilharLivroEstante(id) {
  const livro = livrosEstantePessoal.find(item => String(item.id) === String(id))
    || livrosEstantePublicos.find(item => String(item.id) === String(id));
  if (!livro) return;

  const url = new URL(window.location.href);
  url.searchParams.set('secao', 'comunidade');
  const status = STATUS_ESTANTE[livro.status] || 'Na minha estante';
  const progresso = livro.paginas_totais
    ? ` Progresso: ${livro.paginas_lidas || 0}/${livro.paginas_totais} páginas.`
    : '';
  const texto = `${status}: “${livro.titulo}”, de ${livro.autor}.${progresso}\n${url.href}`;

  try {
    const blob = await window.gerarCartaoLivroEstante(livro);
    const nomeArquivo = `minha-leitura-${String(livro.titulo || 'livro')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48) || 'livro'}.png`;
    const arquivo = new File([blob], nomeArquivo, { type: 'image/png' });

    if (navigator.share && navigator.canShare?.({ files: [arquivo] })) {
      await navigator.share({
        title: livro.titulo,
        text: `${status}: “${livro.titulo}”, de ${livro.autor}.${progresso}`,
        files: [arquivo]
      });
      return;
    }

    const linkDownload = document.createElement('a');
    const urlImagem = URL.createObjectURL(blob);
    linkDownload.href = urlImagem;
    linkDownload.download = nomeArquivo;
    linkDownload.click();
    window.setTimeout(() => URL.revokeObjectURL(urlImagem), 1000);

    if (navigator.share) {
      await navigator.share({ title: livro.titulo, text: texto, url: url.href });
      return;
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      alert('O cartão do livro foi baixado e o texto foi copiado. Agora você pode publicar a imagem nas redes sociais.');
      return;
    }
    alert('O cartão do livro foi baixado. Anexe a imagem ao publicar nas redes sociais.');
  } catch (error) {
    if (error.name === 'AbortError') return;
    console.error('Erro ao compartilhar livro:', error);
    alert(`Não foi possível compartilhar o livro: ${error.message}`);
  }
}

function renderizarEstantesAdmin(registros) {
  const container = document.getElementById('admin-estante-conteudo');
  const membros = new Map();
  registros.forEach(registro => {
    if (!membros.has(registro.usuario_id)) {
      membros.set(registro.usuario_id, { perfil: registro, livros: [] });
    }
    if (registro.livro_id) membros.get(registro.usuario_id).livros.push(registro);
  });

  if (!membros.size) {
    container.innerHTML = '<p class="texto-suave">Ainda não há membros cadastrados.</p>';
    return;
  }

  const totalLivros = Array.from(membros.values()).reduce((soma, membro) => soma + membro.livros.length, 0);
  const totalPaginas = Array.from(membros.values()).reduce(
    (soma, membro) => soma + membro.livros.reduce((subtotal, livro) => subtotal + (Number(livro.paginas_lidas) || 0), 0),
    0
  );
  const resumo = `
    <div class="estante-admin-resumo">
      <div><strong>${membros.size}</strong><span>Membros</span></div>
      <div><strong>${totalLivros}</strong><span>Livros pessoais cadastrados</span></div>
      <div><strong>${totalPaginas}</strong><span>Páginas registradas</span></div>
    </div>
  `;
  const lista = Array.from(membros.values()).map(({ perfil, livros }) => {
    const lendo = livros.filter(livro => livro.status === 'lendo').length;
    const concluidos = livros.filter(livro => livro.status === 'concluido').length;
    const listaLivros = livros.length
      ? `<ul>${livros.map(livro => `
          <li>
            <strong>${escaparHTML(livro.titulo)}</strong> — ${escaparHTML(livro.autor)}
            <span>${escaparHTML(STATUS_ESTANTE[livro.status] || 'Sem status')} · ${Number(livro.paginas_lidas) || 0}/${Number(livro.paginas_totais) || '?'} páginas${livro.compartilhado ? ' · publicado' : ' · privado'}</span>
          </li>
        `).join('')}</ul>`
      : '<p class="texto-suave">Este membro ainda não adicionou livros.</p>';

    return `
      <details class="estante-admin-membro">
        <summary>
          <span><strong>${escaparHTML(perfil.nome || 'Membro')}</strong><small>${escaparHTML(perfil.email || '')}</small></span>
          <span>${livros.length} livros · ${lendo} lendo · ${concluidos} concluídos</span>
        </summary>
        ${listaLivros}
      </details>
    `;
  }).join('');

  container.innerHTML = `${resumo}${lista}`;
}

async function carregarEstantesAdmin() {
  if (!estadoApp.ehAdminMaster) return;
  const container = document.getElementById('admin-estante-conteudo');
  container.textContent = 'Carregando estantes dos membros...';
  try {
    const { data, error } = await supabaseClient.rpc('clube_estantes_pessoais_admin');
    if (error) throw error;
    renderizarEstantesAdmin(data || []);
  } catch (error) {
    console.error('Erro ao carregar estantes para administração:', error);
    container.innerHTML = `
      <p class="mensagem-conta erro">Não foi possível consultar as estantes. Verifique a conexão e se a migração de estantes pessoais do Supabase foi aplicada.</p>
      <small>Detalhes: ${escaparHTML(error.message || 'Erro desconhecido')}</small>
    `;
  }
}
