# tarrynklaudia.online

Static portfolio and CV. Vercel serves `public/` as it is, with no build step on the server.

- Edit words in `src/content.mjs` and `build.mjs`, styles in `src/style.css`.
- Rebuild: `npm i sharp`, then `CONTACT_EMAIL=you@example.com ORIGINALS=/path/to/original-images node build.mjs`
- Without `CONTACT_EMAIL`, the contact button opens LinkedIn.
- The CV PDF is `src/cv.pdf`. Replace that file and rebuild to update it.
- Old addresses are redirected in `vercel.json`.
- Domain DNS is at GoDaddy (ns47/ns48.domaincontrol.com).
