# Deploying KADAM at ₹0

You do every step yourself. Nothing here signs up or deploys for you.

Names on the provider websites may differ slightly from the ones written here.

> ## Zero cost rules
>
> - Use free tiers only. **NEVER enter a card anywhere.**
> - **If you see a payment screen, stop and close it.**
> - **Never add a card on Render.** With one, extra bandwidth is billed. Without one, Render only pauses the service.
> - Vercel Hobby is for non-commercial projects only. This demo qualifies: it sells nothing.
> - Free limits can change. Read each plan page before you sign up.

The limits of each plan are in the [cost checklist](#cost-checklist) at the end.

## 0. Before you start

You need:

- The project pushed to your GitHub repository (step 8.5 of the plan, done separately).
- Node 24 on your computer. Check with `node -v`.
- A password manager. You will keep several secrets in it.

The order of work: secrets, Atlas, Cloudinary, Render, `vercel.json`, Vercel, checks.

## 1. Make the two secrets

1. Run this **twice**:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```
2. Call the first result `JWT_SECRET`. It signs the logins.
3. Call the second result `ORIGIN_SECRET`. Vercel shows it to Render, so Render knows a request came through your site.
4. Save both in your password manager. **Never put them in git**, in a chat or in a screenshot.

## 2. MongoDB Atlas (the database)

Plan page: <https://www.mongodb.com/pricing>

1. Sign up and create a cluster. Choose the **Free (M0)** option. Not Flex, not Dedicated.
   **If it asks for a card: stop and pick the free option.**
2. Add a database user (**Database Access > Add New Database User**):
   - Method: password.
   - Password: let Atlas generate a long random one. Save it. If you type your own, symbols such as `@ : / # %` must be percent-encoded in the connection string. The generated one avoids this.
   - Privileges: **Specific Privileges** > role `readWrite`, database `kadam`. Give no other role. Do not use "admin" or "read and write to any database".
   - The first setup screen may create a user without asking for a role. Then edit that user and fix its role.
3. Allow network access (**Network Access > Add IP Address**): `0.0.0.0/0` (allow from anywhere).
   - Why: Render's free plan has no fixed IP address, so you cannot list just Render.
   - The risk: anyone can try to connect. Only the username and password keep them out. So the password must be long and random, and the user can touch only `kadam`.
4. Click **Connect > Drivers** and copy the `mongodb+srv://` string. Put your password in it. Add `kadam` after the address, before the `?`:
   ```
   mongodb+srv://<db-user>:<db-password>@<cluster-address>/kadam?<options-from-atlas>
   ```
   This whole line is your `MONGODB_URI`. It is a secret.

### Fill the database and make the admin (from your computer)

1. If you have no `backend/.env` yet, copy `backend/.env.example` to `backend/.env`.
2. Set these lines in `backend/.env`, for now:
   ```
   MONGODB_URI=<your-atlas-string>
   ADMIN_NAME=KADAM admin
   ADMIN_EMAIL=<a-private-address-you-use-nowhere-public>
   ADMIN_PASSWORD="<16 or more random characters>"
   ```
   A private address matters: someone who knows it can lock the admin login with wrong passwords. The quotes stop a `#` from cutting the password short.
3. In the project folder, run:
   ```bash
   cd backend
   npm install
   npm run seed
   npm run create-admin
   ```
4. If it warns that the password is weak, choose a stronger one and run `npm run create-admin` again.
5. Now empty `ADMIN_PASSWORD`. Empty `MONGODB_URI` too. Then `npm run dev` uses your local database again, not the live one.

## 3. Cloudinary (optional: picture uploads in the back office)

Plan page: <https://cloudinary.com/pricing>

Skip this step if you do not need uploads. The site works without it. Uploads are then refused.

1. Sign up for the **Free** plan. **If it asks for a card: stop and pick the free option.**
2. Copy the cloud name, the API key and the API secret.
3. They go into Render only (step 4). Never put them in a `VITE_` variable: everyone can read those.

Set all three or none. With only one or two, the server does not start.

## 4. Render (the backend)

Plan page: <https://render.com/docs/free>

1. Sign up. Click **New > Web Service** and connect your GitHub repository.
   **If it asks for a card: stop and pick the free option.**
   If it asks for a workspace plan, pick the free **Hobby** one. **Stop and pick the free option.**
2. Fill in:

| Setting | Value |
|---|---|
| Name | `<your-render-service>` (keep it short, for example `kadam-api-xyz`) |
| Language | Node |
| Root Directory | `backend` |
| Build Command | `npm ci --omit=dev` |
| Start Command | `npm start` |
| Instance type (compute plan) | **Free**. **Stop and pick the free option** if a paid one is selected. |
| Health Check Path (under Advanced) | `/health` |

3. Add the environment variables:

| Name | Value |
|---|---|
| `NODE_ENV` | `production` (do not skip this) |
| `MONGODB_URI` | Your Atlas string |
| `FRONTEND_ORIGIN` | `https://<your-project>.vercel.app`, with no `/` at the end |
| `TRUST_PROXY` | `1` |
| `JWT_SECRET` | First secret from step 1 |
| `ORIGIN_SECRET` | Second secret from step 1 |
| `CLOUDINARY_CLOUD_NAME` | From step 3, or leave all three out |
| `CLOUDINARY_API_KEY` | From step 3 |
| `CLOUDINARY_API_SECRET` | From step 3 |

- Do not set `PORT`. Render sets it.
- Do not put any `ADMIN_` value on Render.
- You do not have the Vercel address yet. Write the one you hope for. Correct it after step 6.
- About `TRUST_PROXY`: visitors are told apart by the address Vercel sends, which the server believes only with the right `ORIGIN_SECRET`. So leave this at `1`.

4. Click **Deploy web service**. In the log, look for a line that ends with `(production)`.
5. Copy the exact address Render shows at the top of the service page. It may differ from the name (for example, extra letters).

The free service sleeps after 15 minutes without visitors. The site wakes it and shows a small notice. Waking takes about a minute.

## 5. Put the Render name into `vercel.json`

1. Open `frontend/vercel.json`. Replace `<your-render-service>` with the part before `.onrender.com` in that exact address. Change nothing else.
2. Test and build (start in the project folder; `cd ..` if you are still in `backend`):
   ```bash
   cd backend
   npm ci
   npm test
   cd ../frontend
   npm ci
   npm run build
   ```
3. If both pass, commit and push:
   ```bash
   cd ..
   git add frontend/vercel.json
   git commit -m "Point /api at the Render service"
   git push
   ```

## 6. Vercel (the website)

Plan page: <https://vercel.com/docs/plans/hobby>

1. Sign up and choose **Hobby**. **If it asks for a card, or offers a Pro trial: stop and pick the free option.**
2. Click **Add New > Project** and import your repository.
3. Set:
   - Root Directory: `frontend`
   - Framework Preset: Vite
4. Add two environment variables:

| Name | Value |
|---|---|
| `ORIGIN_SECRET` | **Exactly** the same value as on Render (mark it Sensitive or Secret if offered) |
| `VITE_SITE_URL` | `https://<your-project>.vercel.app` |

5. Click **Deploy**.
6. Look at the real address. If it differs from your guess, fix `FRONTEND_ORIGIN` on Render and `VITE_SITE_URL` on Vercel.

**After changing `ORIGIN_SECRET` or `VITE_SITE_URL`, redeploy** (Deployments > the latest one > Redeploy). Old deployments keep the old values.

## 7. Check the live site

On Windows type `curl.exe`. On macOS or Linux type `curl`, and use `/dev/null` instead of `NUL`.

### The server

1. This shows `200`:
   ```bash
   curl.exe -s -o NUL -w "%{http_code}" https://<your-render-service>.onrender.com/health
   ```
2. This shows `403`, because it skips your website:
   ```bash
   curl.exe -s -o NUL -w "%{http_code}" https://<your-render-service>.onrender.com/api/health
   ```
3. This shows `200`:
   ```bash
   curl.exe -s -o NUL -w "%{http_code}" https://<your-project>.vercel.app/api/health
   ```
   A `403` here means the two `ORIGIN_SECRET` values differ, or Vercel has none.
4. In the Render log, the start line must end with `(production)`. If not, set `NODE_ENV=production`. The `403` alone does not prove it.

### The security headers

```bash
curl.exe -sI https://<your-project>.vercel.app/
```

Or in the browser: dev tools (F12) > Network > reload > click the page request > Response headers.

- [ ] `Content-Security-Policy`
- [ ] `X-Content-Type-Options`
- [ ] `Referrer-Policy`
- [ ] `Permissions-Policy`
- [ ] `Strict-Transport-Security`

The browser console should show no "Content Security Policy" errors.

### Use the site

Use made-up details. This is a demo.

- [ ] Home loads and the 3D shoe appears.
- [ ] Sign up, log out, log in.
- [ ] Add to the bag and place a demo order.
- [ ] Log in as admin and open the dashboard.
- [ ] If Cloudinary is set: upload one picture. Use only your own renders or screenshots. Photos can carry hidden data, such as where they were taken (GPS).
- [ ] Customizer: change a colour, copy the link, open it in another browser.
- [ ] On a real phone: try "See it on your floor".

### The rate limit sees the real visitor

The count starts again if the server slept or redeployed. So run these checks close together.

1. Run this twice:
   ```bash
   curl.exe -s -D - -o NUL https://<your-project>.vercel.app/api/health
   ```
   Find the `RateLimit` header. The number after `r=` is how many requests you have left. It goes down.
2. Fake an address. The number must **keep going down**:
   ```bash
   curl.exe -s -D - -o NUL -H "X-Real-IP: 203.0.113.7" -H "X-Forwarded-For: 203.0.113.7" https://<your-project>.vercel.app/api/health
   ```
3. Connect the computer to your phone's hotspot (mobile data) and run step 1 again. You should get your own count, close to 599.

If the count continues the old one, or jumps around, Render may not be passing the visitor's address on. That is a known limit in `SECURITY.md`: visitors then share a count, which is stricter, not weaker. Note it. Do not change `TRUST_PROXY`.

### The share picture (og:image)

1. Open the page source of your site (Ctrl+U). Search `og:image`. It must start with `https://<your-project>.vercel.app/`.
2. Paste the site link into a chat app. The preview should show the picture.

If not, check `VITE_SITE_URL` and redeploy. Chat apps can keep an old preview for a while.

### Turn on the free protections

- [ ] GitHub: repository **Settings > Advanced Security > Dependabot alerts > Enable** ([help](https://docs.github.com/en/code-security/dependabot/dependabot-alerts/configuring-dependabot-alerts)).
- [ ] Two-factor login on GitHub ([help](https://docs.github.com/en/authentication/securing-your-account-with-two-factor-authentication-2fa/configuring-two-factor-authentication)), Vercel, Render, Atlas and Cloudinary. Use a free authenticator app. Save the recovery codes.

## 8. Every later change

Every push deploys by itself. So before **every** push (start in the project folder):

```bash
cd backend
npm test
cd ../frontend
npm run build
```

Push only if both pass.

**Reset the demo data** (stock used up by demo orders): put your Atlas string back in `backend/.env` as `MONGODB_URI`, then:

```bash
cd backend
npm run seed -- --stock
```

Then empty `MONGODB_URI` again. Seeding also replaces texts and prices you edited in the back office. Without `-- --stock`, the stock stays.

**Staying at ₹0:**

- A limit is reached: wait. Never add a card, never upgrade. A paused Vercel account does not resume by itself: follow Vercel's message.
- Atlas pauses a free cluster after 30 days without activity. Log in and click **Resume**.

## 9. If something goes wrong

| You see | Likely cause and fix |
|---|---|
| Every `/api` call answers `403` | The `ORIGIN_SECRET` values differ, or Vercel has none. Fix, then redeploy. |
| Only actions fail with "This page is out of date" | Reload the page. If it stays, check that the browser allows cookies. |
| Render does not start: "The server settings are wrong" | The log names the variable. Common: `FRONTEND_ORIGIN` without `https://`, or only one or two `CLOUDINARY_` values. |
| CORS errors in the console | The page is calling Render directly. The site must call `/api` on its own address; check `frontend/vercel.json`. |
| Login works, then you are logged out | Allow cookies for your site and use its `https://` address. Check that `JWT_SECRET` on Render was not changed. A password change or an account suspension also ends logins. |
| The server cannot reach the database | Check `MONGODB_URI`, the password, `0.0.0.0/0`, and that the cluster is not paused. |
| Render build fails on `bcrypt` | Check that the build log uses Node 24 (`engines` in `backend/package.json`). |
| The site is blank | Read the Vercel build log. Check that Root Directory is `frontend`. |
| The first visit is slow | Normal: the free server was asleep. |
| A screen asks for a card | **Stop and pick the free option.** |

## Cost checklist

Checked on the providers' own pages on 23 December 2026. Limits change, so follow the links before you sign up.

| Service | Free plan | Limits that matter | At the limit | Rule |
|---|---|---|---|---|
| Vercel (website) | Hobby | Per month: 100 GB data to visitors (Fast Data Transfer), 10 GB Fast Origin Transfer, 1,000,000 CDN requests ([plan](https://vercel.com/docs/plans/hobby)) | The feature or the whole site can be paused, usually for 30 days. A paused account does not resume by itself ([fair use](https://vercel.com/docs/limits/fair-use-guidelines), [paused](https://vercel.com/docs/errors/deployment_paused)) | **Non-commercial use only** ([terms](https://vercel.com/legal/terms)). Do not upgrade or start a Pro trial |
| Render (backend) | Free web service, Hobby workspace | 750 instance hours, 5 GB outbound data and 500 build minutes per month. Sleeps after 15 minutes without traffic; waking takes about a minute. Files on its disk are lost on sleep, restart or deploy ([free](https://render.com/docs/free), [pricing](https://render.com/pricing)) | Without a card: hours or data used up, services stop until next month; build minutes used up, no new builds that month. **With a card, extra data and build minutes are billed** ([data](https://render.com/docs/outbound-bandwidth), [builds](https://render.com/docs/build-pipeline)). Unusually high traffic can also get a service suspended | **Never add a card** |
| MongoDB Atlas (database) | Free (M0) | 0.5 GB storage, 500 connections, 100 operations per second, 10 GB in and 10 GB out per rolling 7 days. Paused after 30 days with no connections ([limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/)) | Speed and data limits: requests are slowed and queued. A paused cluster can be resumed, unless its version is too old to restore. For a full disk, check the limits page | **Choose Free (M0) only** |
| Cloudinary (admin uploads) | Free | 25 credits; 1 credit is 1,000 transformations, 1 GB of storage or 1 GB of image delivery ([pricing](https://cloudinary.com/pricing)). Transformations and delivery count over a rolling 30 days ([billing](https://cloudinary.com/documentation/billing_and_plans)) | Email warnings first; if ignored, the account is disabled. A disabled account and its pictures are deleted if not restored in time (90 days for going over the limit). Restoring means choosing a plan that fits ([disabled accounts](https://cloudinary.com/documentation/ts_why_is_my_account_disabled_and_how_can_i_recover_my_disabled_account)) | **Stay on Free.** Act on the first warning: delete unused pictures |
| GitHub (code) | Free, public repository | Standard Actions runners are free for public repositories; larger runners are billed ([Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions)). Files over 100 MiB are blocked; keep the repository under 1 GB, ideally ([files](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)) | An oversized file is refused at push. This project has no Actions workflows | Keep the repository public; no larger runners, no Git LFS |

**Never add a card, anywhere. If any site asks for one, stop.**

How the site itself stays small:

- The free Render server is allowed to sleep. The site wakes it when a visitor arrives. One service running all month needs at most 744 of the 750 hours.
- The 3D models and product pictures are served by Vercel, not Render, and browsers cache them for a week (built files for a year).
- Uploads are for admins only: 2 MB each, at most 6 per shoe.
- The database holds text only: sixteen products, accounts, demo orders and the like. Models and pictures are not in it.
