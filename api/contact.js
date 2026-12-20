const MAX_LENGTHS = {
  name: 120,
  email: 254,
  phone: 40,
  company: 120,
  audience: 120,
  service: 120,
  source: 80,
  message: 5000,
};

function text(value, limit) {
  return typeof value === 'string' ? value.trim().slice(0, limit) : '';
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function respond(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

async function postJson(url, payload, headers = {}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Provider returned HTTP ${response.status}`);
  return data;
}

async function sendToChatwoot(form) {
  const baseUrl = process.env.CHATWOOT_BASE_URL?.trim().replace(/\/+$/, '');
  const inboxIdentifier = process.env.CHATWOOT_INBOX_IDENTIFIER?.trim();
  if (!baseUrl || !inboxIdentifier) return 'not_configured';

  const inbox = encodeURIComponent(inboxIdentifier);
  const api = `${baseUrl}/public/api/v1/inboxes/${inbox}`;
  const contact = await postJson(`${api}/contacts`, {
    identifier: form.email.toLowerCase(),
    email: form.email,
    name: form.name,
    phone_number: form.phone,
    custom_attributes: {
      source: 'website_quote_form',
      company: form.company,
      audience: form.audience,
      service: form.service,
      referral_source: form.source,
    },
  });
  const contactIdentifier = contact.source_id;
  if (!contactIdentifier) throw new Error('Chatwoot did not return a contact source id');

  const conversation = await postJson(
    `${api}/contacts/${encodeURIComponent(contactIdentifier)}/conversations`,
    { custom_attributes: { service: form.service, source: 'website_quote_form' } },
  );
  if (!conversation.id) throw new Error('Chatwoot did not return a conversation id');

  const content = [
    `Pedido de orçamento pelo site: ${form.service}`,
    `Nome: ${form.name}`,
    `E-mail: ${form.email}`,
    `Telefone / WhatsApp: ${form.phone}`,
    `Empresa: ${form.company || 'Não informada'}`,
    `Segmento: ${form.audience || 'Não informado'}`,
    `Como conheceu o site: ${form.source || 'Não informado'}`,
    '',
    'Descrição do projeto:',
    form.message,
  ].join('\n');

  await postJson(
    `${api}/contacts/${encodeURIComponent(contactIdentifier)}/conversations/${conversation.id}/messages`,
    { content, echo_id: `quote-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` },
  );
  return 'sent';
}

async function sendNotificationEmail(form) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.CONTACT_EMAIL_FROM?.trim();
  const to = process.env.CONTACT_EMAIL_TO?.split(',').map(address => address.trim()).filter(Boolean);
  if (!apiKey || !from || !to?.length) return 'not_configured';

  const rows = [
    ['Nome', form.name], ['E-mail', form.email], ['Telefone / WhatsApp', form.phone],
    ['Empresa', form.company || 'Não informada'], ['Segmento', form.audience || 'Não informado'],
    ['Serviço', form.service], ['Origem', form.source || 'Não informada'],
  ];
  const html = `<h2>Novo pedido de orçamento</h2><table>${rows.map(([label, value]) => `<tr><th align="left">${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`).join('')}</table><h3>Descrição</h3><p>${escapeHtml(form.message).replace(/\n/g, '<br>')}</p>`;
  const result = await postJson('https://api.resend.com/emails', {
    from,
    to,
    reply_to: form.email,
    subject: `Orçamento: ${form.service} — ${form.name}`,
    html,
    text: [
      `Novo pedido de orçamento: ${form.service}`,
      ...rows.map(([label, value]) => `${label}: ${value}`),
      '', 'Descrição:', form.message,
    ].join('\n'),
  }, { Authorization: `Bearer ${apiKey}` });
  return result.id ? 'sent' : 'failed';
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return respond(res, 405, { ok: false, message: 'Método não permitido.' });
  }

  const origin = req.headers.origin;
  const requestHost = req.headers['x-forwarded-host'] || req.headers.host;
  if (origin && requestHost) {
    try {
      if (new URL(origin).host !== requestHost) return respond(res, 403, { ok: false, message: 'Origem inválida.' });
    } catch {
      return respond(res, 403, { ok: false, message: 'Origem inválida.' });
    }
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  if (text(body.website, 200)) return respond(res, 200, { ok: true });

  const form = Object.fromEntries(Object.entries(MAX_LENGTHS).map(([key, limit]) => [key, text(body[key], limit)]));
  if (!form.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) || !form.phone || !form.service || form.message.length < 10) {
    return respond(res, 400, { ok: false, message: 'Confira os campos obrigatórios e tente novamente.' });
  }
  if (body.consent !== true) return respond(res, 400, { ok: false, message: 'Confirme a autorização para enviar seus dados.' });

  const results = await Promise.allSettled([sendToChatwoot(form), sendNotificationEmail(form)]);
  const channels = results.map(result => result.status === 'fulfilled' ? result.value : 'failed');
  const [chatwoot, email] = channels;
  if (!channels.includes('sent')) {
    console.error('Contact submission failed in configured delivery channels', {
      chatwoot: results[0].status === 'rejected' ? 'failed' : chatwoot,
      email: results[1].status === 'rejected' ? 'failed' : email,
    });
    return respond(res, 502, { ok: false, message: 'Não foi possível encaminhar sua solicitação agora. Tente novamente ou fale pelo WhatsApp.' });
  }

  return respond(res, 200, {
    ok: true,
    channels: { chatwoot, email },
  });
};
