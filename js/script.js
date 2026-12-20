// Contato: preencha com seu número no formato internacional, sem + ou espaços.
// Exemplo: 5571999999999. O formulário não simula recebimento por servidor.
const WHATSAPP_NUMBER = '';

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

const whatsappLink = document.querySelector('#whatsapp-link');
if (whatsappLink && WHATSAPP_NUMBER) {
  whatsappLink.href = `https://wa.me/${WHATSAPP_NUMBER}`;
  whatsappLink.target = '_blank';
  whatsappLink.rel = 'noreferrer';
} else if (whatsappLink) {
  whatsappLink.addEventListener('click', event => {
    event.preventDefault();
    document.querySelector('#form-feedback').textContent = 'Configure seu número de WhatsApp em js/script.js para ativar este atalho.';
    document.querySelector('#form-feedback').classList.add('error');
  });
}

const form = document.querySelector('#contact-form');
const feedback = document.querySelector('#form-feedback');
form?.addEventListener('submit', event => {
  event.preventDefault();
  feedback.classList.remove('error');
  if (!form.reportValidity()) {
    feedback.textContent = 'Confira os campos obrigatórios e informe um e-mail válido.';
    feedback.classList.add('error');
    return;
  }
  if (!WHATSAPP_NUMBER) {
    feedback.textContent = 'O formulário ainda não está conectado a um serviço de recebimento. Configure o WhatsApp em js/script.js ou conecte um backend para receber solicitações.';
    feedback.classList.add('error');
    return;
  }
  const data = new FormData(form);
  const message = [
    'Olá! Gostaria de solicitar um orçamento.',
    `Nome: ${data.get('name')}`,
    `E-mail: ${data.get('email')}`,
    `WhatsApp: ${data.get('phone') || 'Não informado'}`,
    `Empresa: ${data.get('company') || 'Não informada'}`,
    `Serviço: ${data.get('service')}`,
    `Projeto: ${data.get('message')}`
  ].join('\n');
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
  feedback.textContent = 'A mensagem foi preparada no WhatsApp. Conclua o envio na conversa aberta.';
  form.reset();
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
  });

  notice.append(message, acceptButton);
  document.body.append(notice);
}
