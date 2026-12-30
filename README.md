# Nexwith

Nexwith's public website uses static HTML, CSS and JavaScript. Firebase Hosting serves `nexwith.in` with clean URLs. Vercel redirects the old hostname to the same paths on `nexwith.in`.

## Pages

- `index.html` contains the project portfolio, services, four packages, process, FAQs and contact form.
- `restaurant-management.html` and `restaurant.js` provide the restaurant product page and setup questionnaire.
- `careers.html` and `work-with-us.js` handle job applications through the existing Firebase project. The admin workspace remains separate.
- `styles.css` and `script.js` are shared by the public pages. Update their version strings across all public pages when releasing changes.
- `assets/` includes the artwork, illustrative product mockups and self-hosted subsets of Inter and Playfair Display with their licences. The mockups use illustrative data.

## Section links

Use paths like `/services` and `/careers/apply` in links. Set `data-route` on the destination section and keep its original `id` so existing bookmarks still work. The build generates an HTML file for each section path and checks internal links. Keep asset URLs root-relative so they work at nested paths.

## Search and utility pages

The build uses `publicPages` in `build.mjs` for the XML sitemap and `seo.mjs` for structured data. Section URLs share the parent document and canonical URL. Update `sitemap.html` when routes change. Its direct URL is `/sitemap`. The `/robots` page displays the current `/robots.txt`. Keep these pages and the 404 out of public menus. Firebase serves `dist/404.html` for missing paths with status 404. Keep its assets root-relative.

## Feedback and testimonials

Share [the feedback form](https://nexwith.in/feedback) with clients. English, Hinglish and Hindi in Roman script are available. The form prepares an email to Nexwith. Clients choose whether to allow publication. Feedback is never published automatically.

After confirming consent and wording, add an object with the three string fields `quote`, `name` and `byline` to `testimonials` in `script.js`. Use the approved role or business as the byline. Store only approved public information in this repository. The section stays hidden while the list is empty.

## Preview and checks

Run `node --test` from the repository root with Node 22 or later. The SEO tests run the build. To preview the generated `dist/` with clean URLs, headers and the custom 404, use `npx firebase-tools emulators:start --only hosting --project demo-nexwith`. Deploy only Hosting with `npx firebase-tools deploy --only hosting --project nexwith` after signing in. The Firebase predeploy hook runs `node build.mjs` automatically. Check phone and desktop layouts, project dialogs, pricing selection, the restaurant questionnaire and the Careers form. Use a test Firebase project for submission tests.

Enquiry buttons prepare messages for email or WhatsApp. Visitors send them in their chosen app. No lead storage or automatic sending is configured for these enquiries.

## Recruitment security

When changing the job, update the values in the Careers form, submission module and Firestore rules together. Test them on an isolated project. Vercel does not publish database rules. Deploy those separately through the Firebase console or with `firebase deploy --only firestore:rules --project <project-id>` after checking the project and rule diff. Keep existing records and the verified admin list intact. The Firebase client configuration is public. Never add service account keys to this repository.

The dashboard waits for an authorised server snapshot. Sign out after use. Encrypted CSV is the default for application exports. Use a unique passphrase of at least 14 characters and save it separately. Use **Unlock file** in the dashboard to recover a readable CSV from a .nxcsv file. Passphrases are processed in the browser and cannot be recovered by Nexwith. Unlocked files and standard CSV and Excel downloads contain readable personal data.

The NXCSV1 file format stores a six-byte ASCII version, 16-byte random salt, 12-byte random IV, then AES-256-GCM ciphertext with a 128-bit tag. The header is authenticated as additional data. The key uses PBKDF2-HMAC-SHA256 with 600,000 iterations and a UTF-8 passphrase. The original file is a UTF-8 CSV with a BOM. Keep the version 1 reader available when adding new formats.

Abhijeet Gautam & Paarijaat Awasthi
