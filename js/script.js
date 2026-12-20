// Contato: preencha com seu número no formato internacional, sem + ou espaços.
// Exemplo: 5571999999999. O formulário não simula recebimento por servidor.
const WHATSAPP_NUMBER = '557193411990';
const WHATSAPP_WELCOME_MESSAGE = 'Olá, Paulo! Conheci seu trabalho pelo site e gostaria de conversar sobre um projeto. Poderia me passar mais informações sobre seus serviços e valores?';

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.primary-nav');

function closeMenu() {
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', 'Abrir menu');
  navigation?.classList.remove('is-open');
  document.body.classList.remove('menu-open');
}

menuButton?.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  navigation.classList.toggle('is-open', open);
  document.body.classList.toggle('menu-open', open);
});

navigation?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
const dropdowns = [...document.querySelectorAll('.nav-dropdown')];
function closeDropdowns(except = null) {
  dropdowns.forEach(dropdown => {
    if (dropdown === except) return;
    dropdown.classList.remove('is-open');
    dropdown.querySelector('.dropdown-trigger')?.setAttribute('aria-expanded', 'false');
  });
}
dropdowns.forEach(dropdown => {
  const trigger = dropdown.querySelector('.dropdown-trigger');
  trigger?.addEventListener('click', () => {
    const open = trigger.getAttribute('aria-expanded') !== 'true';
    closeDropdowns(dropdown);
    dropdown.classList.toggle('is-open', open);
    trigger.setAttribute('aria-expanded', String(open));
  });
  dropdown.querySelectorAll('.dropdown-menu a').forEach(link => link.addEventListener('click', () => {
    closeDropdowns();
    if (window.matchMedia('(max-width: 760px)').matches) closeMenu();
  }));
});
document.addEventListener('click', event => {
  if (!event.target.closest('.nav-dropdown')) closeDropdowns();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeDropdowns();
    closeMenu();
  }
});

const sections = [...document.querySelectorAll('main section[id]')];
const navLinks = [...document.querySelectorAll('.primary-nav a[href^="#"]')];
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      navLinks.forEach(link => {
        if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-28% 0px -62% 0px' });
  sections.forEach(section => observer.observe(section));
}

const animationTargets = document.querySelectorAll('main h1, main h2, main h3, .overview-services article, .service-card, .project-tile');
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const animationObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('animate__animated', 'animate__fadeInUp');
      animationObserver.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  animationTargets.forEach(target => animationObserver.observe(target));
}

document.querySelector('#year').textContent = new Date().getFullYear();

const whatsappLinks = document.querySelectorAll('[data-whatsapp-link]');
if (WHATSAPP_NUMBER) {
  whatsappLinks.forEach(link => {
    link.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_WELCOME_MESSAGE)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  });
} else {
  whatsappLinks.forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    const feedback = document.querySelector('#form-feedback, #whatsapp-feedback');
    if (feedback) {
      feedback.textContent = 'Configure seu número de WhatsApp em js/script.js para ativar este atalho.';
      feedback.classList.add('error');
    }
  }));
}

const form = document.querySelector('#contact-form');
const feedback = document.querySelector('#form-feedback');
const requestedService = new URLSearchParams(window.location.search).get('servico');
const requestedAudience = new URLSearchParams(window.location.search).get('publico');
const serviceSelect = form?.elements.namedItem('service');
const audienceInput = form?.elements.namedItem('audience');
if (requestedService && serviceSelect) {
  const matchingOption = [...serviceSelect.options].find(option => option.text.trim().toLowerCase() === requestedService.trim().toLowerCase());
  if (matchingOption) serviceSelect.value = matchingOption.value;
}
if (requestedAudience && audienceInput) audienceInput.value = requestedAudience;
form?.addEventListener('submit', event => {
  event.preventDefault();
  feedback.classList.remove('error');
  feedback.replaceChildren();
  if (!form.reportValidity()) {
    feedback.textContent = 'Confira os campos obrigatórios e informe um e-mail válido.';
    feedback.classList.add('error');
    return;
  }
  const submitButton = form.querySelector('[type="submit"]');
  const formData = Object.fromEntries(new FormData(form));
  formData.consent = form.elements.namedItem('consent').checked;
  submitButton.disabled = true;
  feedback.textContent = 'Enviando sua solicitação…';

  fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formData),
  }).then(async response => {
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok) throw new Error(result.message || 'Não foi possível enviar sua solicitação.');
    if (result.channels?.email === 'sent') {
      feedback.textContent = 'Pedido recebido. A solicitação foi encaminhada ao atendimento e enviada por e-mail.';
    } else if (result.channels?.chatwoot === 'sent') {
      feedback.textContent = 'Pedido recebido no atendimento. A notificação por e-mail ainda precisa ser configurada.';
    } else {
      feedback.textContent = 'Pedido recebido por e-mail. O atendimento centralizado ainda precisa ser configurado.';
    }
    form.reset();
  }).catch(error => {
    feedback.textContent = error.message || 'Não foi possível enviar agora. Tente novamente ou fale pelo WhatsApp.';
    feedback.classList.add('error');
  }).finally(() => {
    submitButton.disabled = false;
  });
});

const cookieNoticeName = 'ph_cookie_notice';
const hasCookieNotice = document.cookie.split(';').some(cookie => cookie.trim().startsWith(`${cookieNoticeName}=`));
if (!hasCookieNotice) {
  const notice = document.createElement('aside');
  notice.className = 'cookie-consent';
  notice.setAttribute('role', 'region');
  notice.setAttribute('aria-label', 'Aviso sobre cookies');

  const message = document.createElement('p');
  message.append('Este site usa um cookie técnico para lembrar esta escolha. Não usamos cookies de rastreamento. ');

  const privacyLink = document.createElement('a');
  privacyLink.href = window.location.pathname.includes('/page/') ? 'privacy.html' : 'page/privacy.html';
  privacyLink.textContent = 'Leia a política de privacidade.';
  message.append(privacyLink);

  const acceptButton = document.createElement('button');
  acceptButton.type = 'button';
  acceptButton.textContent = 'Continuar com cookies essenciais';
  acceptButton.addEventListener('click', () => {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${cookieNoticeName}=essential; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
    notice.remove();
    updateFloatingWhatsappPosition();
  });

  notice.append(message, acceptButton);
  document.body.append(notice);
}

function updateFloatingWhatsappPosition() {
  const floatingWhatsapp = document.querySelector('.floating-whatsapp');
  if (!floatingWhatsapp) return;
  const cookieNotice = document.querySelector('.cookie-consent');
  floatingWhatsapp.style.bottom = `${cookieNotice ? cookieNotice.offsetHeight + 18 : 22}px`;
}

if (WHATSAPP_NUMBER) {
  const floatingWhatsapp = document.createElement('a');
  floatingWhatsapp.className = 'floating-whatsapp';
  floatingWhatsapp.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_WELCOME_MESSAGE)}`;
  floatingWhatsapp.target = '_blank';
  floatingWhatsapp.rel = 'noopener noreferrer';
  floatingWhatsapp.setAttribute('aria-label', 'Conversar pelo WhatsApp');
  floatingWhatsapp.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3.5A12 12 0 0 0 5.7 21.6L4.2 28l6.5-1.7A12 12 0 1 0 16 3.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11.2 9.8c-.3-.4-.6-.4-.8-.4h-.7c-.2 0-.6.1-.9.5-.3.3-1.2 1.2-1.2 2.9s1.2 3.5 1.4 3.7c.2.2 2.4 3.9 5.9 5.5 2.9 1.2 3.5 1 4.1.8.6-.2 2.3-.9 2.6-1.8.3-.9.3-1.7.2-1.9-.1-.2-.3-.2-.7-.4-.3-.2-2-1-2.3-1.1-.3-.1-.5-.2-.8.2-.2.3-.9 1.1-1.1 1.3-.2.2-.4.2-.7.1-.3-.2-1.5-.6-2.8-1.7-1-.9-1.7-2.1-1.9-2.4-.2-.3 0-.5.2-.6l.5-.6c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.6-.1-.2-.8-1.9-1.1-2.5Z" fill="currentColor"/></svg>';
  document.body.append(floatingWhatsapp);
  updateFloatingWhatsappPosition();
  window.addEventListener('resize', updateFloatingWhatsappPosition);
}
