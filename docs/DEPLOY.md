# Deploy Wansi — Neon + Render + Vercel

Local Neon link: `neon.ts` + `.env.local` (gitignored). CLI: `neon deploy` / `neon env pull`.

Order matters: **Neon → GitHub → Render → Vercel**.

---

## 0. Push code to GitHub (once)

```bash
cd /Users/admin/Documents/Projects/wansi
git add -A
git status   # confirm no .env / secrets
git commit -m "feat: Wansi storefront + API ready for deploy"
git branch -M main
git push -u origin main
```

If `origin` missing: create repo on GitHub, then  
`git remote add origin git@github.com:YOUR_USER/wansi.git` and push.

---

## 1. Neon (database)

1. Open https://console.neon.tech → sign up / log in.
2. **New project** → name `wansi` → region close to you → create.
3. Open **Connection details** → copy the **pooled** connection string  
   (looks like `postgresql://user:pass@ep-....neon.tech/neondb?sslmode=require`).
4. Keep it — this is `DATABASE_URL`.

Optional later: run seed from your laptop against Neon:

```bash
cd backend
export DATABASE_URL='postgresql://…'   # paste Neon URL
../.venv312/bin/pip install -r requirements.txt
../.venv312/bin/python manage.py migrate
../.venv312/bin/python manage.py seed_demo
../.venv312/bin/python manage.py createsuperuser   # if needed
```

---

## 2. Render (Django API)

1. Open https://dashboard.render.com → sign up with **GitHub**.
2. **New** → **Blueprint** → select `wansi` repo → apply `render.yaml`  
   **or** **New** → **Web Service** manually:
   - Repo: `wansi`
   - Root directory: `backend`
   - Runtime: Python
   - Build: `chmod +x build.sh && ./build.sh`
   - Start: `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`
   - Instance: **Free**
3. Environment variables (copy from local `.env.local` after `neon env pull`):

| Key | Value |
|-----|--------|
| `DATABASE_URL` | Neon pooled URL |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` / `AWS_ENDPOINT_URL_S3` / `AWS_REGION` | Neon Object Storage |
| `NEON_MEDIA_BUCKET` | `media` (optional; default) |
| `DJANGO_SECRET_KEY` | long random string (or Render “generate”) |
| `DJANGO_DEBUG` | `0` |
| `DJANGO_ALLOWED_HOSTS` | `wansi-api.onrender.com` (your Render host) |
| `CORS_ALLOWED_ORIGINS` | `https://YOUR-VERCEL-URL` (update after step 3) |
| `CSRF_TRUSTED_ORIGINS` | `https://YOUR-VERCEL-URL` + `https://wansi-api.onrender.com` |

4. Deploy → wait for green. API base:  
   `https://wansi-api.onrender.com/api/v1/products/`
5. Free tier **sleeps after ~15 min idle** — first request ~30–60s.

Media note: Render free disk is ephemeral. Product images re-upload after redeploy unless you add S3/R2 later. Fine for MVP smoke.

---

## 3. Vercel (Next.js store)

1. Open https://vercel.com → log in (GitHub).
2. **Add New** → **Project** → import `wansi`.
3. Settings:
   - **Root Directory:** `web`
   - Framework: Next.js (auto)
4. Environment variables:

| Key | Value |
|-----|--------|
| `API_PROXY_TARGET` | `https://wansi-api.onrender.com` |
| `NEXT_PUBLIC_SITE_URL` | `https://wansi.pk` (canonical; sitemap + OG use this) |

5. Deploy.
6. Copy the Vercel URL → go back to Render → update  
   `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` → **Manual Deploy** once.

CLI option (after `vercel login`):

```bash
cd web
vercel link
vercel env add API_PROXY_TARGET production   # paste Render URL
vercel env add NEXT_PUBLIC_SITE_URL production
vercel --prod
```

---

## 4. Smoke check

1. `https://YOUR.vercel.app/` — home loads (may wait for Render wake).
2. Open a collection → product → Add to cart → Checkout COD.
3. Staff: `https://YOUR.vercel.app/admin` — login `admin` / seed password (or createsuperuser).
4. Django raw admin: `https://wansi-api.onrender.com/admin/`.

---

## 5. Wire custom domain (optional)

- Vercel → Project → Domains → add `www.wansi.pk`
- Render → Custom Domain → `api.wansi.pk`
- Update Neon not needed; update `CORS_*`, `ALLOWED_HOSTS`, `NEXT_PUBLIC_SITE_URL`, `API_PROXY_TARGET`.

---

## Cost / limits (free)

| Piece | Limit |
|-------|--------|
| Neon | Free compute + storage caps; scales to zero |
| Render | Sleeps when idle; 750 hrs/mo |
| Vercel | Hobby limits on bandwidth/builds |

Paid later: Render always-on (~$7) when traffic matters.

## Order emails and rate limiting (API env vars)

| Variable | Purpose |
| --- | --- |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS` | SMTP server. Without `EMAIL_HOST`, mail prints to the server log instead of sending. |
| `DEFAULT_FROM_EMAIL` | Sender address. Must be allowed by your SMTP provider. |
| `ORDER_NOTIFY_EMAILS` | Comma separated staff inboxes that get every new order. |
| `SITE_URL` | Storefront origin used in the "Track this order" link. |
| `THROTTLE_NUM_PROXIES` | Proxies between the browser and gunicorn (default `2`: Vercel then Render). Check a live request: if all visitors share one limit this is too low, if the limit can be dodged by sending `X-Forwarded-For` it is too high. |
| `TOKEN_TTL_DAYS` | Login token lifetime (default 30). |

The API refuses to start with `DJANGO_DEBUG=0` and no `DJANGO_SECRET_KEY`. Throttle counters live in process memory, so run one gunicorn worker or move `CACHES` to a shared backend before adding workers.
