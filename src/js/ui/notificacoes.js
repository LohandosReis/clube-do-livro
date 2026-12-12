const EMOJIS_NOTIFICACAO = {
  comentario: '💬',
  resposta: '↩️',
  curtida: '❤️',
  progresso: '📊',
  lembrete_leitura: '📖',
  postagem: '📚',
  indicacao: '📌',
  resenha: '✍️'
};

function tipoNotificacaoVisivel(tipo) {
  return EMOJIS_NOTIFICACAO[tipo] ? tipo : 'postagem';
}

async function carregarNotificacoes() {
  if (!estadoApp.usuario) {
    estadoApp.notificacoes = [];
    renderizarNotificacoes();
    return;
  }

  const { data, error } = await supabaseClient
    .from('notificacoes_clube')
    .select('*')
    .eq('destinatario_id', estadoApp.usuario.id)
    .order('criado_em', { ascending: false })
    .limit(20);

  if (error) {
    console.warn('Erro ao carregar notificações:', error.message);
    return;
  }
  estadoApp.notificacoes = data || [];
  renderizarNotificacoes();
}

function renderizarNotificacoes() {
  const botao = document.getElementById('btn-notificacoes');
  const contador = document.getElementById('notificacoes-contador');
  const lista = document.getElementById('lista-notificacoes');
  const status = document.getElementById('notificacoes-status');
  if (!botao || !contador || !lista) return;

  if (status && 'Notification' in window) {
    status.textContent = Notification.permission === 'granted'
      ? 'Notificações permitidas neste aparelho.'
      : Notification.permission === 'denied'
        ? 'Notificações bloqueadas. Altere a permissão nas configurações do navegador.'
        : 'Ative as notificações do navegador para receber novidades mesmo fora do app.';
  }

  botao.classList.toggle('oculto', !estadoApp.usuario);
  const naoLidas = estadoApp.notificacoes.filter(notificacao => !notificacao.lida).length;
  contador.textContent = naoLidas > 99 ? '99+' : String(naoLidas);
  contador.classList.toggle('oculto', naoLidas === 0);

  if (!estadoApp.usuario) {
    lista.innerHTML = '<p class="texto-suave">Entre na sua conta para ver suas notificações.</p>';
    return;
  }
  if (!estadoApp.notificacoes.length) {
    lista.innerHTML = '<p class="texto-suave">Você não tem notificações ainda.</p>';
    return;
  }

  lista.innerHTML = estadoApp.notificacoes.map(notificacao => {
    const tipo = tipoNotificacaoVisivel(notificacao.tipo);
    const emoji = EMOJIS_NOTIFICACAO[tipo];
    const data = formatarDataHoraBR(notificacao.criado_em);
    return `
      <button type="button"
        class="notificacao-item ${notificacao.lida ? '' : 'nao-lida'}"
        data-action="abrir-notificacao"
        data-id="${notificacao.id}"
        data-url="${escaparHTML(notificacao.url_destino || '')}">
        <span class="notificacao-emoji" aria-hidden="true">${emoji}</span>
        <span class="notificacao-conteudo">
          <strong>${escaparHTML(notificacao.titulo)}</strong>
          <span>${escaparHTML(notificacao.mensagem)}</span>
          <small>${escaparHTML(data)}</small>
        </span>
      </button>
    `;
  }).join('');
}

async function abrirNotificacao(id, urlDestino) {
  const notificacao = estadoApp.notificacoes.find(item => String(item.id) === String(id));
  if (notificacao && !notificacao.lida) {
    await supabaseClient
      .from('notificacoes_clube')
      .update({ lida: true, lida_em: new Date().toISOString() })
      .eq('id', notificacao.id)
      .eq('destinatario_id', estadoApp.usuario.id);
  }

  await carregarNotificacoes();
  document.getElementById('painel-notificacoes').classList.add('oculto');

  if (urlDestino) {
    try {
      const url = new URL(urlDestino, window.location.origin);
      window.location.href = `${url.pathname}${url.search}${url.hash}`;
    } catch {
      window.location.href = urlDestino;
    }
  }
}

async function marcarNotificacoesComoLidas() {
  if (!estadoApp.usuario) return;
  const naoLidas = estadoApp.notificacoes.filter(notificacao => !notificacao.lida);
  if (!naoLidas.length) return;

  const { error } = await supabaseClient
    .from('notificacoes_clube')
    .update({ lida: true, lida_em: new Date().toISOString() })
    .eq('destinatario_id', estadoApp.usuario.id)
    .eq('lida', false);
  if (error) {
    alert(`Não foi possível marcar as notificações como lidas: ${error.message}`);
    return;
  }
  await carregarNotificacoes();
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

async function ativarNotificacoesPush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    alert('Este navegador não oferece notificações push. Você continuará recebendo o histórico dentro do aplicativo.');
    return false;
  }
  if (!('Notification' in window)) {
    alert('Este navegador não permite notificações do sistema.');
    return false;
  }

  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') {
    document.getElementById('notificacoes-status').textContent =
      'As notificações foram bloqueadas ou canceladas. Você pode permitir novamente nas configurações do navegador.';
    return false;
  }

  const chavePublica = document.documentElement.dataset.vapidPublicKey || '';
  if (!chavePublica) {
    document.getElementById('notificacoes-status').textContent =
      'Permissão concedida. Configure a chave VAPID no servidor para ativar notificações com o app fechado.';
    return false;
  }

  try {
    const registro = await navigator.serviceWorker.ready;
    let inscricao = await registro.pushManager.getSubscription();
    if (!inscricao) {
      inscricao = await registro.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(chavePublica)
      });
    }

    const dados = inscricao.toJSON();
    const { error } = await supabaseClient
      .from('push_inscricoes_clube')
      .upsert({
        usuario_id: estadoApp.usuario.id,
        endpoint: dados.endpoint,
        p256dh: dados.keys.p256dh,
        auth: dados.keys.auth,
        user_agent: navigator.userAgent,
        atualizado_em: new Date().toISOString()
      }, { onConflict: 'usuario_id,endpoint' });
    if (error) throw error;

    document.getElementById('notificacoes-status').textContent =
      'Notificações push ativadas neste aparelho.';
    return true;
  } catch (error) {
    console.error('Erro ao ativar notificações push:', error);
    alert(`Não foi possível ativar as notificações: ${error.message}`);
    return false;
  }
}

async function carregarPreferenciaLembretesLeitura() {
  const campo = document.getElementById('preferencia-lembretes-leitura');
  const status = document.getElementById('preferencia-lembretes-status');
  if (!campo || !status) return;
  campo.checked = false;
  if (!estadoApp.usuario) {
    status.textContent = 'Entre na sua conta e ative as notificações para receber lembretes.';
    return;
  }

  const { data, error } = await supabaseClient
    .from('preferencias_notificacoes_clube')
    .select('lembretes_leitura')
    .eq('usuario_id', estadoApp.usuario.id)
    .maybeSingle();
  if (error) {
    status.textContent = 'Não foi possível carregar esta preferência. Verifique se a migração atualizada do Supabase foi aplicada.';
    console.error('Erro ao carregar preferência de lembretes:', error);
    return;
  }
  campo.checked = Boolean(data?.lembretes_leitura);
  status.textContent = campo.checked
    ? 'Lembretes semanais ativados. Eles só chegam quando você permitir notificações push neste aparelho.'
    : 'Ative para receber uma mensagem carinhosa se ficar 7 dias sem atualizar uma leitura.';
}

async function salvarPreferenciaLembretesLeitura(ativar) {
  const campo = document.getElementById('preferencia-lembretes-leitura');
  const status = document.getElementById('preferencia-lembretes-status');
  if (!estadoApp.usuario || !campo || !status) return;

  if (ativar && !await ativarNotificacoesPush()) {
    campo.checked = false;
    status.textContent = 'Permita as notificações push neste aparelho para ativar os lembretes.';
    return;
  }

  const { error } = await supabaseClient
    .from('preferencias_notificacoes_clube')
    .upsert({
      usuario_id: estadoApp.usuario.id,
      lembretes_leitura: ativar,
      atualizado_em: new Date().toISOString()
    }, { onConflict: 'usuario_id' });
  if (error) {
    campo.checked = !ativar;
    status.textContent = 'Não foi possível salvar. Verifique se a migração atualizada do Supabase foi aplicada.';
    console.error('Erro ao salvar preferência de lembretes:', error);
    alert(`Não foi possível salvar a preferência de lembretes: ${error.message}`);
    return;
  }

  status.textContent = ativar
    ? 'Tudo certo! Se ficar 7 dias sem atualizar a leitura, o Clube enviará um lembrete às 10h.'
    : 'Lembretes semanais desativados.';
}

function iniciarRealtimeNotificacoes() {
  if (!estadoApp.usuario) return;
  if (estadoApp.canalNotificacoes) {
    supabaseClient.removeChannel(estadoApp.canalNotificacoes);
  }

  estadoApp.canalNotificacoes = supabaseClient
    .channel(`notificacoes-${estadoApp.usuario.id}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notificacoes_clube',
        filter: `destinatario_id=eq.${estadoApp.usuario.id}`
      },
      payload => {
        const notificacao = payload.new;
        estadoApp.notificacoes = [notificacao, ...estadoApp.notificacoes];
        renderizarNotificacoes();
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(`${EMOJIS_NOTIFICACAO[notificacao.tipo] || '🔔'} ${notificacao.titulo}`, {
            body: notificacao.mensagem,
            icon: './icons/icon-192.png',
            badge: './icons/icon-192.png',
            data: { url: notificacao.url_destino || './' }
          });
        }
      }
    )
    .subscribe();
}
