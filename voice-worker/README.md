# Nickie voice guide relay (Cloudflare Worker)

Free backend for the voice guide button on the site. The browser handles speech
recognition and speech output; this Worker only sends the conversation to a
Workers AI text model and returns the reply. The system prompt lives in
`src/prompt.js`, so visitors can't change it.

Cost: runs on the Cloudflare Workers Free plan. Workers AI includes 10,000
Neurons per day; with Llama 3.3 70B that is roughly 100 replies. Past that,
requests fail until 00:00 UTC. A Free-plan account is never billed.

## Deploy

Requires Node.js 18 or later.

```sh
cd voice-worker
npx wrangler login     # opens a browser to authorize your Cloudflare account
npx wrangler deploy
```

`deploy` prints a URL like `https://nickie-voice-guide.<your-subdomain>.workers.dev`.
Put that URL in `VOICE_API_URL` in `ng-v26.js`, set `SHOW_VOICE_GUIDE` to `true`,
and bump the `?v=` value in `index.html`.

## Change settings

- Model: `MODEL` in `wrangler.toml` (any Workers AI text-generation model).
- Allowed sites: `ALLOWED_ORIGINS` in `wrangler.toml`.
- What Nickie knows and how it talks: `src/prompt.js`.

Run `npx wrangler deploy` again after any change.
