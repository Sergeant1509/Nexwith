import {validEmail, safeLink} from "./application-fields.mjs";
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getFirestore,
  doc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD3rHEGsWneMRHmxSXuWtr8m9wI9zqWS_o",
  authDomain: "nexwith.firebaseapp.com",
  projectId: "nexwith",
  storageBucket: "nexwith.firebasestorage.app",
  messagingSenderId: "1005475953246",
  appId: "1:1005475953246:web:72297b71a5f4c1e83e92cf",
  measurementId: "G-DZHN68V657"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const form = document.querySelector("#apply-form");
const role = document.querySelector("#app-role");
const note = document.querySelector("#application-note");
const submitButton = form?.querySelector('button[type="submit"]');

function showSuccessPopup(applicantName) {
  let dialog = document.querySelector("#application-success-dialog");

  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "application-success-dialog";
    dialog.className = "application-success-dialog";
    dialog.setAttribute("aria-labelledby", "application-success-title");
    dialog.innerHTML = `
      <div class="success-popup-content">
        <div class="success-popup-icon" aria-hidden="true">✓</div>
        <p class="success-popup-eyebrow">NEXWITH / APPLICATION RECEIVED</p>
        <h2 id="application-success-title">You're on your way.</h2>
        <p class="success-popup-message"></p>
        <p class="success-popup-detail">Our founding team will review your application. If there's a fit, we'll contact you using the details you provided.</p>
        <button class="btn btn-dark success-popup-close" type="button">Done <span>↗</span></button>
      </div>
    `;
    document.body.appendChild(dialog);

    dialog.querySelector(".success-popup-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
  }

  dialog.querySelector(".success-popup-message").textContent =
    applicantName ? `Thanks, ${applicantName}. Your application has been submitted successfully.`
      : "Your application has been submitted successfully.";

  if (!dialog.open) dialog.showModal();
}


function showIssuePopup({ title, eyebrow, message, detail, icon = "!" }) {
  let dialog = document.querySelector("#application-issue-dialog");

  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "application-issue-dialog";
    dialog.className = "application-success-dialog application-issue-dialog";
    dialog.setAttribute("aria-labelledby", "application-issue-title");
    dialog.innerHTML = `
      <div class="success-popup-content">
        <div class="success-popup-icon issue-popup-icon" aria-hidden="true"></div>
        <p class="success-popup-eyebrow issue-popup-eyebrow"></p>
        <h2 id="application-issue-title"></h2>
        <p class="success-popup-message issue-popup-message"></p>
        <p class="success-popup-detail issue-popup-detail"></p>
        <button class="btn btn-dark success-popup-close" type="button">Got it <span>↗</span></button>
      </div>
    `;
    document.body.appendChild(dialog);
    dialog.querySelector(".success-popup-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
  }

  dialog.querySelector(".issue-popup-icon").textContent = icon;
  dialog.querySelector(".issue-popup-eyebrow").textContent = eyebrow;
  dialog.querySelector("#application-issue-title").textContent = title;
  dialog.querySelector(".issue-popup-message").textContent = message;
  dialog.querySelector(".issue-popup-detail").textContent = detail;

  if (!dialog.open) dialog.showModal();
}

const outreachRole = "Business Development & Client Outreach Intern";
const termsCheckbox = document.querySelector("#confirm-terms");
const terms = document.querySelector("#role-terms");
const confirmation = document.querySelector("#confirm-text");
let displayedRole;

function describeRole() {
  // An acknowledgement applies only to the role whose terms were displayed.
  if (displayedRole !== role.value) termsCheckbox.checked = false;
  displayedRole = role.value;
  const outreach = role.value === outreachRole;
  terms.textContent = !role.value ? "Select a role to see its duration and stipend terms."
    : outreach ? "10 openings · 6 months · Target-based stipend. There is no fixed monthly pay. The payout may be ₹0 if you don’t meet the qualifying targets."
    : "1 opening · 3 months · Unpaid project internship · 5–8 hours per week.";
  confirmation.textContent = !role.value ? "I understand the stipend terms for my selected role and that employment is not guaranteed."
    : outreach ? "I understand this six-month internship has no fixed stipend or guaranteed job. I may earn ₹0 if I miss the targets."
    : "I understand this internship is unpaid and does not guarantee a job.";
  document.querySelector("#app-about").placeholder = outreach
    ? "How would you start a conversation with a business owner and follow up?"
    : "Describe a project you tried or a skill you want to develop.";
  document.querySelector("#about-label").textContent = role.value
    ? "Why are you interested in the " + role.value + " role?"
    : "A little about you";
}
role.addEventListener("change", describeRole);
window.addEventListener("pageshow", describeRole);
describeRole();

document.querySelectorAll("[data-role]").forEach(link => {
  link.addEventListener("click", () => {
    role.value = link.dataset.role;
    describeRole();
  });
});

form?.addEventListener("submit", async event => {
  event.preventDefault();
  if (role.value !== displayedRole) describeRole();
  if (submitButton.disabled || !form.reportValidity()) return;

  const values = Object.fromEntries(new FormData(form).entries());
  for (const [field, value] of Object.entries(values)) {
    const input = form.elements.namedItem(field);
    const text = value.trim();
    let message = '';
    if (input.required && !text) message = 'Please fill out this field.';
    else if (field === 'email' && !validEmail(text)) message = 'Enter a valid email address.';
    else if (field === 'resumeLink' && text && !safeLink(text, true)) {
      message = 'Use a shared HTTPS link from drive.google.com or docs.google.com.';
    } else if (field === 'links' && text && !safeLink(text)) {
      message = 'Enter a full HTTPS link to your portfolio or profile.';
    }
    if (message) {
      input.setCustomValidity(message);
      input.addEventListener('input', () => input.setCustomValidity(''), {once: true});
      input.reportValidity();
      return;
    }
  }
  const application = {
    name: values.name.trim(),
    email: values.email.trim().toLowerCase(),
    phone: values.phone.trim(),
    city: values.city.trim(),
    education: values.education.trim(),
    role: values.role,
    roleKey: values.role.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    workMode: "Remote",
    duration: values.role === outreachRole ? "6 months" : "3 months",
    compensation: values.role === outreachRole ? "Target-based stipend" : "Unpaid",
    availability: values.availability,
    about: values.about.trim(),
    resumeLink: safeLink(values.resumeLink, true),
    links: safeLink(values.links),
    createdAt: serverTimestamp()
  };

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Submitting…";
  }
  if (note) note.textContent = "Submitting your application securely…";

  try {
    // One application per email address AND position. This allows a candidate
    // to apply for a different opening while preventing duplicate submissions
    // for the same opening. The legacy email-only record is checked by rules.
    const applicationId = `${application.email}__${application.roleKey}`;
    await setDoc(doc(db, "applications", applicationId), application);
    const applicantName = application.name;
    form.reset();
    describeRole();
    if (note) note.textContent = "Application submitted successfully. The Nexwith team will review your details.";
    showSuccessPopup(applicantName);
  } catch (error) {
    if (note) note.textContent = "Please check your application or email contact@nexwith.in.";

    if (error?.code === "permission-denied") {
      showIssuePopup({
        eyebrow: "NEXWITH / APPLICATION CHECK",
        title: "Check your application",
        message: "Check your details and links. We can only accept one application per email for this position.",
        detail: "If this is your first application for this role and the issue continues, email contact@nexwith.in.",
        icon: "↗"
      });
    } else {
      showIssuePopup({
        eyebrow: "NEXWITH / QUICK PAUSE",
        title: "That didn't go through.",
        message: "Your application hasn't been submitted yet.",
        detail: "Please try again in a moment. If the issue continues, contact us at contact@nexwith.in.",
        icon: "!"
      });
    }
  } finally {
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.innerHTML = 'Submit application <span>↗</span>';
    }
  }
});

// The form must not send details as a URL if Firebase cannot initialise.
if (submitButton) submitButton.disabled = false;
if (note) note.textContent = "Your application goes directly to the Nexwith recruitment team.";
