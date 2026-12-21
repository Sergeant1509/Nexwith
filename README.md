# Nexwith

Nexwith's public website uses static HTML, CSS and JavaScript. Vercel serves the extensionless page URLs using `vercel.json` and redirects the earlier careers link.

## Pages

- `index.html` contains the project portfolio, services, four packages, process, FAQs and contact form.
- `restaurant-management.html` and `restaurant.js` provide the restaurant product page and setup questionnaire.
- `careers.html` and `work-with-us.js` handle job applications through the existing Firebase project. The admin workspace remains separate.
- `styles.css` and `script.js` are shared by the public pages. Update their version strings across all three pages when releasing changes.
- `assets/` includes the artwork, illustrative product mockups and self-hosted DM Sans and Space Grotesk fonts with their licences. The mockups use illustrative data.

## Feedback and testimonials

The “Share your experience” form prepares an email to Nexwith. Clients choose whether to allow publication. Feedback is never published automatically.

After confirming consent and wording, add an object with the three string fields `quote`, `name` and `byline` to `testimonials` in `script.js`. Use the approved role or business as the byline. Store only approved public information in this repository. The section stays hidden while the list is empty.

## Preview and checks

Run `npx vercel dev` from the repository root to emulate clean URLs. No build step is required. Check phone and desktop layouts, project dialogs, pricing selection, the restaurant questionnaire and the Careers form. Use a test Firebase project for submission tests.

Enquiry buttons prepare messages for email or WhatsApp. Visitors send them in their chosen app. No lead storage or automatic sending is configured for these enquiries.

Abhijeet Gautam & Paarijaat Awasthi
