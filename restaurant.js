const questions = [
  { title: "What type of food business do you run?", hint: "Choose the closest match.", answers: ["Restaurant","Café or coffee shop","Dhaba or casual dining","Cloud kitchen or takeaway","Other food business"] },
  { title: "How many outlets do you operate?", hint: "We can plan for one location or multiple branches.", answers: ["1 outlet","2–3 outlets","4–10 outlets","More than 10 outlets","Planning to open soon"] },
  { title: "What would you most like to improve?", hint: "Choose your biggest current priority.", answers: ["Digital menu and QR access","Order handling and kitchen coordination","Table and staff management","Billing and payment workflow","Customer feedback and repeat visits","A complete restaurant system"] },
  { title: "How do customers currently place orders?", hint: "Pick the closest description.", answers: ["Directly with staff / at the counter","Through printed menus and phone calls","Through WhatsApp or social media","Through delivery platforms","We use an existing POS or software","We are setting up the process"] },
  { title: "When are you looking to get started?", hint: "This helps us understand your timeline.", answers: ["Immediately","Within 2–4 weeks","In 1–3 months","Just exploring options"] }
];

const answers = [];
const stage = document.querySelector('#wizard-stage');
const contact = document.querySelector('#wizard-contact');
const back = document.querySelector('#wizard-back');
const progress = document.querySelector('#progress');
const step = document.querySelector('#wizard-step-label');
const form = document.querySelector('#restaurant-lead-form');
let current = 0;

function renderQuestion(moveFocus = true) {
  const q = questions[current];
  back.hidden = current === 0;
  stage.hidden = !q;
  contact.hidden = !!q;
  progress.max = questions.length + 1;
  progress.value = current + 1;
  step.textContent = q ? `Question ${current + 1} of ${questions.length}` : 'Contact details';
  const heading = q ? document.createElement('h3') : contact.querySelector('h3');
  if (q) {
    heading.tabIndex = -1;
    heading.textContent = q.title;
    const hint = document.createElement('p');
    hint.textContent = q.hint;
    const options = document.createElement('div');
    options.className = 'options';
    q.answers.forEach(answer => {
      const option = document.createElement('button');
      option.type = 'button';
      option.textContent = answer;
      option.setAttribute('aria-pressed', String(answers[current] === answer));
      option.addEventListener('click', () => {
        answers[current] = answer;
        current++;
        renderQuestion();
      });
      options.append(option);
    });
    stage.replaceChildren(heading, hint, options);
  }
  if (moveFocus) {
    heading.focus({preventScroll: true});
    const card = document.querySelector('#restaurant-enquiry');
    if (card.getBoundingClientRect().top < 70 || heading.getBoundingClientRect().top > innerHeight / 2) {
      card.scrollIntoView({block: 'start'});
    }
  }
}
back.addEventListener('click', () => {
  if (current > 0) current--;
  renderQuestion();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  const brief = [
    ...questions.map((q, i) => q.title + '\n' + answers[i]),
    'Contact details',
    data.get('name') + ' · ' + data.get('business'),
    data.get('city') + ' · ' + data.get('phone'),
    data.get('email')
  ].join('\n\n');
  prepareMessage(event, 'Restaurant OS enquiry', brief);
});
renderQuestion(false);
