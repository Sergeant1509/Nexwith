// Only add quotes here after the client approves the wording and attribution.
// Each entry needs three strings: quote, name and byline. Never commit private feedback.
const testimonials = [];

function prepareMessage(event, subject, body) {
  const status = event.currentTarget.querySelector('[role="status"]');
  if (event.submitter?.value === 'whatsapp') {
    window.open('https://wa.me/916306799173?text=' + encodeURIComponent(subject + '\n\n' + body), '_blank', 'noopener,noreferrer');
    status.textContent = 'Send the prepared message in WhatsApp. If it didn’t open, you can also email nexwith@gmail.com.';
  } else {
    status.textContent = 'Send the draft in your email app. If it didn’t open, email nexwith@gmail.com directly.';
    location.href = 'mailto:nexwith@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
}

(() => {
  const $ = selector => document.querySelector(selector);
  const menu = $('#menu');
  const nav = $('#main-nav');
  $('#year').textContent = new Date().getFullYear();
  function displayMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('open', open);
  }
  menu.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    displayMenu(open);
    if (open) nav.querySelector('a').focus({preventScroll: true});
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      displayMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) displayMenu(false);
  });
  document.addEventListener('focusin', event => {
    if (!event.target.closest('.header')) displayMenu(false);
  });
  matchMedia('(max-width: 960px)').addEventListener('change', () => displayMenu(false));

  // The application module enables submission only after Firebase is available.
  if ($('#apply-form')) {
    setTimeout(() => {
      if ($('#application-note').textContent.includes('Loading the application')) {
        $('#application-note').textContent = 'The application service could not load. Refresh the page or contact nexwith@gmail.com.';
      }
    }, 9000);
  }

  document.querySelectorAll('[data-open]').forEach(trigger => {
    trigger.addEventListener('click', () => {
      const dialog = document.getElementById(trigger.dataset.open);
      dialog.showModal();
      dialog.scrollTop = 0;
    });
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target.closest('[data-close], a[href^="#"]')) dialog.close();
    });
  });

  const reviews = $('#testimonials');
  if (reviews) {
    for (const {quote, name, byline} of testimonials) {
      if (![quote, name, byline].every(value => typeof value === 'string' && value.trim())) continue;
      const card = document.createElement('figure');
      const text = document.createElement('blockquote');
      const author = document.createElement('figcaption');
      text.textContent = '“' + quote + '”';
      author.textContent = name + ' · ' + byline;
      card.append(text, author);
      reviews.querySelector('.quotes').append(card);
      reviews.hidden = false;
    }
  }
  $('#review-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const consent = data.has('publish') ? 'I give permission to publish my quote, name and attribution.' : 'Private feedback only. Do not publish.';
    prepareMessage(event, 'Nexwith project feedback', [data.get('name'), data.get('byline'), data.get('quote'), consent].join('\n\n'));
  });

  const choices = document.querySelectorAll('.switch button');
  function choosePlan(active) {
    choices.forEach(choice => {
      choice.setAttribute('aria-pressed', String(choice === active));
      document.getElementById(choice.getAttribute('aria-controls')).hidden = choice !== active;
    });
  }
  if (choices.length) {
    $('.switch').hidden = false;
    choices.forEach(choice => choice.addEventListener('click', () => choosePlan(choice)));
    choosePlan(choices[0]);
  }

  const service = $('#service');
  const message = $('#message');
  let prefix = '';
  function clearChoice() {
    if (prefix && message.value.startsWith(prefix)) message.value = message.value.slice(prefix.length).trimStart();
    prefix = '';
  }
  service?.addEventListener('change', clearChoice);
  document.querySelectorAll('[data-service]').forEach(link => {
    link.addEventListener('click', () => {
      clearChoice();
      service.value = link.dataset.service;
      if (link.dataset.package) prefix = "I’m interested in the " + link.dataset.package + " package.";
      if (link.dataset.project) prefix = `I’d like to discuss a project similar to ${link.dataset.project}.`;
      if (prefix) message.value = prefix + (message.value ? '\n\n' + message.value : '');
    });
  });
  $('#lead-form')?.addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    prepareMessage(event, 'Nexwith enquiry — ' + data.service,
      [data.name, data.email, data.phone, '', data.message].join('\n'));
  });
})();
