# Carry proxy — setup (do this once)

This holds your Anthropic key so it never sits in the shippable extension. Uses Haiku for
both jobs, gated by a shared secret, size-capped, and rate-limited so it can't be turned
into an open drain on your Anthropic balance.

## 1. Deploy to Netlify (your usual flow)
1. Push this `carry-proxy/` folder to a GitHub repo.
2. Netlify → New site from Git → pick the repo. No build command needed.

## 2. Set two environment variables (Site settings → Environment variables)
- `ANTHROPIC_API_KEY` = your Anthropic key (starts with `sk-ant-...`).
- `CARRY_SECRET` = a long random string. Generate one, e.g. run in any terminal:
  `openssl rand -hex 24`   (or just mash a long random password — 30+ chars)

Redeploy after setting them so they take effect.

## 3. Wire the extension
In Carry → Settings:
- **Carry proxy URL** = `https://YOUR-SITE.netlify.app/api/carry`
- **Proxy secret** = the exact same string you set as `CARRY_SECRET`
Save. Done.

## 4. Test
Open an AI site, give it a standing rule ("from now on, always cite sources") to confirm
the Yes/No box, then use it enough (~8 significant signals) to trigger a distill. Open
Carry → Persona; if it fills in, the proxy chain works. If Settings shows "proxy rejected
the secret," the two secret values don't match.

## Cost & safety notes
- Both calls run on Haiku ($1/$5 per M tokens). Heavy user ≈ under ~$1/month, billed to
  the key on THIS proxy — i.e. to you, since users share it. Fine at pilot scale.
- To raise persona quality later: change `DISTILL_MODEL` in `carry.js` to
  `claude-sonnet-4-6` and redeploy. Detection can stay on Haiku regardless.
- Guards live at the top of `carry.js`: `MAX_PROMPT_CHARS`, `RATE_MAX`, `RATE_WINDOW_MS`.
  Tighten them if you ever expose this widely. The rate limiter is best-effort (per warm
  instance); for real scale, move to per-user tokens + a durable store.
- Watch spend in the Anthropic console for the first week of any pilot and set a billing
  cap there as a hard backstop.
