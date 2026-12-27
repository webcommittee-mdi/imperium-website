# 0001 Astro static site, content in JSON

Status: accepted, 18 Dec 2026.
Decision: Astro with static output. Content in JSON, validated by schemas at build time.
Why: the site must be static, keep its content in JSON and need no backend. Astro ships no JavaScript by default, builds plain HTML, and the schema check stops a bad sponsor entry or a leftover placeholder from going live.
Rejected: plain HTML (no validation, copy across pages), Next.js (more than the site needs), a CMS (adds logins and a backend).
The output is plain static files, so any static host works.
