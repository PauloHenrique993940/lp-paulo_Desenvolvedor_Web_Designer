# Formulário, Chatwoot e notificações por e-mail

O endpoint `POST /api/contact` recebe os dados do formulário, cria um contato e uma conversa no Chatwoot e envia um e-mail de notificação pelo Resend quando as variáveis de e-mail estão configuradas. As chaves ficam somente no ambiente server-side do Vercel.

## Chatwoot

1. No Chatwoot, crie um inbox do tipo **API** e adicione os agentes que devem receber solicitações.
2. Copie o identificador do inbox e informe-o como `CHATWOOT_INBOX_IDENTIFIER`.
3. Configure `CHATWOOT_BASE_URL` como `https://app.chatwoot.com` ou como a URL da sua instalação.
4. Ative notificações para novos atendimentos na conta/perfil do Chatwoot e confira o endereço de e-mail usado para receber alertas.

O endpoint usa a API pública do inbox para abrir as conversas. Não coloque token de acesso do Chatwoot no site.

## E-mail via Resend

1. Crie uma API key no Resend.
2. Verifique um domínio de envio no Resend e escolha um remetente desse domínio para `CONTACT_EMAIL_FROM`.
3. Use `CONTACT_EMAIL_TO` para o endereço que receberá os novos pedidos. Vários destinatários podem ser separados por vírgula.
4. Cadastre `RESEND_API_KEY` como variável secreta no Vercel.

Em uma instalação própria do Chatwoot, também é possível configurar SMTP na instalação e receber as notificações nativas por e-mail. O formulário do site não usa credenciais Gmail/SMTP diretamente.

## Variáveis no Vercel

Cadastre estas variáveis em **Project Settings → Environment Variables**, pelo menos em **Production**:

| Nome | Tipo | Valor |
| --- | --- | --- |
| `CHATWOOT_BASE_URL` | Config | URL da instalação Chatwoot |
| `CHATWOOT_INBOX_IDENTIFIER` | Config | Identificador do inbox API |
| `RESEND_API_KEY` | Secret | Chave da API Resend |
| `CONTACT_EMAIL_FROM` | Config | Remetente verificado no Resend |
| `CONTACT_EMAIL_TO` | Config | Endereço que receberá os pedidos |

Depois de salvar as variáveis, crie um novo deploy do projeto para ativá-las. Não adicione valores reais ao repositório nem ao `.env.example`.

## Resposta ao visitante

O formulário mostra confirmação quando pelo menos um canal recebeu o pedido. Se o Chatwoot estiver ativo e o e-mail não, a tela informa que a notificação por e-mail ainda precisa ser configurada. A caixa de entrada do Chatwoot também deve ter agentes e notificações habilitados.
