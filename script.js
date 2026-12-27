// Only add quotes here after the client approves the wording and attribution.
// Each entry needs three strings: quote, name and byline. Never commit private feedback.
const testimonials = [];

function prepareMessage(event, subject, body) {
  const status = event.currentTarget.querySelector('[role="status"]');
  if (event.submitter?.value === 'whatsapp') {
    window.open('https://wa.me/916306799173?text=' + encodeURIComponent(subject + '\n\n' + body), '_blank', 'noopener,noreferrer');
    status.textContent = 'Send the prepared message in WhatsApp. If it didn’t open, you can also email contact@nexwith.in.';
  } else {
    status.textContent = 'Send the draft in your email app. If it didn’t open, email contact@nexwith.in directly.';
    location.href = 'mailto:contact@nexwith.in?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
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
        $('#application-note').textContent = 'The application service could not load. Refresh the page or contact contact@nexwith.in.';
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
      if (event.target === dialog || event.target.closest('[data-close], a[href]')) dialog.close();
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
  const reviewForm = $('#review-form');
  if (reviewForm) {
    const dialog = $('#feedback');
    const language = $('#review-language');
    const consent = reviewForm.elements.publish;
    const preview = $('#quote-preview');
    const fields = reviewForm.elements;
    const copy = {
      en: {
        title: 'How did it go?', name: 'Your name', byline: 'Role or business',
        question: 'What did we work on together?',
        prompt: 'What changed in your day-to-day work? What could we improve?',
        permission: 'Nexwith may publish my feedback with my name and role or business.',
        send: 'Prepare email', notice: 'Send the draft in your email app. Your feedback stays private unless you give permission above.',
        ready: 'Send the draft in your email app. If it didn’t open, email contact@nexwith.in.',
        required: 'Please fill out this field.', preview: 'Your testimonial preview'
      },
      mixed: {
        title: 'Project kaisa raha?', name: 'Aapka naam', byline: 'Aapka role ya business',
        question: 'Humne saath mein kis project par kaam kiya?',
        prompt: 'Aapki daily routine mein kya change aaya? Hum kya better kar sakte hain?',
        permission: 'Nexwith mera feedback mere naam aur role ya business ke saath publish kar sakta hai.',
        send: 'Email draft banayein', notice: 'Draft apni email app se send karein. Permission ke bina feedback private rahega.',
        ready: 'Apni email app se draft send karein. App nahi khuli? contact@nexwith.in par email karein.',
        required: 'Ye field fill karein.', preview: 'Aapke testimonial ka preview'
      },
      hi: {
        title: 'Anubhav kaisa raha?', name: 'Aapka naam', byline: 'Aapka pad ya kaarobaar',
        question: 'Humne milkar kya kaam kiya?',
        prompt: 'Roz ke kaam mein kya farq pada? Humein kya sudhaarna chahiye?',
        permission: 'Nexwith meri raay mere naam aur pad ya kaarobaar ke saath saajha kar sakta hai.',
        send: 'Email taiyaar karein', notice: 'Apne email se sandesh bhejein. Aapki anumati ke bina hum aapki raay saajha nahi karenge.',
        ready: 'Ab apne email se sandesh bhejein. Agar sandesh na khule toh contact@nexwith.in par likhein.',
        required: 'Kripya yahaan likhein.', preview: 'Aapki raay aise dikhegi'
      }
    };
    const status = reviewForm.querySelector('[role="status"]');
    function updatePreview() {
      const quote = fields.quote.value.trim();
      preview.hidden = !consent.checked || !quote;
      preview.querySelector('blockquote').textContent = preview.hidden ? '' : '“' + quote + '”';
      preview.querySelector('figcaption').textContent = preview.hidden ? '' :
        [fields.namedItem('name').value.trim(), fields.byline.value.trim()].filter(Boolean).join(' · ');
    }
    function changeLanguage() {
      const words = copy[language.value];
      dialog.lang = language.value === 'en' ? 'en' : 'hi-Latn';
      for (const node of dialog.querySelectorAll('[data-copy]')) node.textContent = words[node.dataset.copy];
      fields.quote.placeholder = words.prompt;
      for (const input of reviewForm.querySelectorAll('[required]')) input.setCustomValidity('');
      status.textContent = words.notice;
    }
    language.addEventListener('change', changeLanguage);
    reviewForm.addEventListener('input', event => {
      event.target.setCustomValidity('');
      status.textContent = copy[language.value].notice;
      updatePreview();
    });
    reviewForm.addEventListener('submit', event => {
      event.preventDefault();
      const words = copy[language.value];
      for (const field of reviewForm.querySelectorAll('[required]')) {
        if (field.value.trim()) continue;
        field.setCustomValidity(words.required);
        field.reportValidity();
        return;
      }
      const permission = consent.checked ?
        'I give permission to publish my quote, name and attribution.' : 'Private feedback only. Do not publish.';
      prepareMessage(event, 'Nexwith project feedback', [
        language.selectedOptions[0].textContent, fields.namedItem('name').value.trim(),
        fields.byline.value.trim(), fields.quote.value.trim(), permission
      ].join('\n\n'));
      status.textContent = words.ready;
    });
    dialog.addEventListener('close', () => {
      if (location.pathname === dialog.dataset.route) {
        history.replaceState(history.state, '', document.body.dataset.route + location.search);
      }
      reviewForm.reset();
      changeLanguage();
      updatePreview();
    });
    changeLanguage();
    updatePreview();
  }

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

  // Only intercept links within this document. Keep form values and selections intact.
  const routes = new Map(Array.from(document.querySelectorAll('[data-route]'),
    element => [element.dataset.route, element]));
  function showSection(target, behavior) {
    const feedback = $('#feedback');
    if (feedback && target === feedback) {
      if (!feedback.open) feedback.showModal();
      return;
    }
    if (feedback?.open) feedback.close();
    if (!target.hasAttribute('tabindex')) target.tabIndex = -1;
    target.focus({preventScroll: true});
    target.scrollIntoView({behavior, block: 'start'});
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.target || link.hasAttribute('download') || link.origin !== location.origin ||
        link.search || link.hash || !routes.has(link.pathname)) return;
    event.preventDefault();
    if (link.hasAttribute('data-skip')) {
      showSection($('#main'), 'instant');
      return;
    }
    if (location.pathname !== link.pathname || location.hash) {
      history.pushState(null, '', link.pathname + location.search);
    }
    showSection(routes.get(link.pathname), 'auto');
  });

  function followLocation() {
    let target = routes.get(location.pathname);
    // Existing bookmarks, including /careers#apply and /#feedback.
    if (location.hash) {
      const old = document.getElementById(location.hash.slice(1));
      if (!old) return;
      target = old.id === 'home' ? document.body : old;
      if (!target.dataset.route && target.id !== 'main') return;
      const path = target.dataset.route || document.body.dataset.route;
      history.replaceState(history.state, '', path + location.search);
    }
    if (target) showSection(target, 'instant');
  }
  window.addEventListener('popstate', () => requestAnimationFrame(followLocation));
  window.addEventListener('hashchange', followLocation);
  if (location.hash || location.pathname !== document.body.dataset.route) followLocation();
})();
