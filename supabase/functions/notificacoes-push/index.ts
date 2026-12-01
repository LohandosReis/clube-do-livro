import webpush from "npm:web-push@3.6.7";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const vapidPublicKey = Deno.env.get("VAPID_PUBLIC_KEY") ?? "";
const vapidPrivateKey = Deno.env.get("VAPID_PRIVATE_KEY") ?? "";
const vapidSubject = Deno.env.get("VAPID_SUBJECT") ?? "mailto:lohanpereiradosreis@gmail.com";
const webhookSecret = Deno.env.get("NOTIFICATION_WEBHOOK_SECRET") ?? "";

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
}

async function buscarInscricoes(destinatarioId: string) {
  const resposta = await fetch(
    `${supabaseUrl}/rest/v1/push_inscricoes_clube?usuario_id=eq.${destinatarioId}&select=endpoint,p256dh,auth`,
    {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`
      }
    }
  );
  if (!resposta.ok) throw new Error(await resposta.text());
  return await resposta.json();
}

Deno.serve(async requisicao => {
  if (requisicao.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }
  if (webhookSecret && requisicao.headers.get("x-webhook-secret") !== webhookSecret) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!vapidPublicKey || !vapidPrivateKey) {
    return new Response("VAPID keys not configured", { status: 503 });
  }

  try {
    const corpo = await requisicao.json();
    const registro = corpo.record ?? corpo;
    const destinatarioId = registro.destinatario_id;
    if (!destinatarioId) {
      return new Response("Missing destinatario_id", { status: 400 });
    }

    const inscricoes = await buscarInscricoes(destinatarioId);
    const payload = JSON.stringify({
      tipo: registro.tipo,
      titulo: registro.titulo,
      mensagem: registro.mensagem,
      url_destino: registro.url_destino,
      tag: `clube-notificacao-${registro.id}`
    });

    await Promise.allSettled(
      inscricoes.map((inscricao: { endpoint: string; p256dh: string; auth: string }) =>
        webpush.sendNotification(
          {
            endpoint: inscricao.endpoint,
            keys: {
              p256dh: inscricao.p256dh,
              auth: inscricao.auth
            }
          },
          payload
        )
      )
    );

    return new Response(JSON.stringify({ sent: inscricoes.length }), {
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    console.error(error);
    return new Response(String(error), { status: 500 });
  }
});
