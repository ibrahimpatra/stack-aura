# stackaura.cc — website

Customer-facing site (English + Arabic) + private admin panel + AI assistant.
Next.js · Firebase · Tailwind. Brand: **stackaura.cc**. Canonical host: **https://www.stackaura.cc** (change with `NEXT_PUBLIC_SITE_URL`).

## Setup
```bash
npm install
cp .env.local.example .env.local     # fill in Firebase keys, WhatsApp number, Gemini key
npm run dev
```
The sitemap is generated live by the site itself (no build step, nothing to run): `/sitemap.xml`.

## Languages (English + Arabic)
- English at `/…`, Arabic at `/ar/…` — same domain, so both languages build the same SEO strength.
- Every page automatically gets `canonical`, `hreflang` (en / ar / x-default), `og:locale`, RTL layout and Arabic fonts.
- All site copy lives in **`lib/lang/en.js`** and **`lib/lang/ar.js`** (Arabic is in friendly Kuwaiti dialect; headlines/meta keep the standard search words people actually type so it can rank).
- Projects and blog posts: use the **“Arabic version”** box in the admin editors. If empty, Arabic visitors see the English text.
- Marketing tone: edit the sentences in those two files. Nothing else needs touching.

## AI assistant (chat widget)
- Powered by **Google Gemini**. Set `GEMINI_API_KEY=...` (aistudio.google.com/apikey — server-side only, no `NEXT_PUBLIC_`).
- **Automatic model fallback** (`lib/gemini.js`): Google retires models often, so it tries `gemini-3.5-flash-lite` → `gemini-flash-lite-latest` → `gemini-3.8-flash` → `gemini-flash-latest` → … in order, remembers the one that works, and if all fail it asks Google which models your key can use. Leave `GEMINI_MODEL` empty, or list models separated by commas to force an order.
- **The key must exist on the SERVER at runtime.** Vercel: Project → Settings → Environment Variables, then redeploy. Firebase Hosting: put it in a file named `.env` (not `.env.local`) in the project root, then deploy again.
- It answers from: your site copy, your **real projects and blog posts** (read live from Firestore), and the answers you teach it.
- **Admin → AI Assistant**: see leads (name + phone), see questions it could not answer, write the answer once → it remembers it. This is how it “learns” (it retrieves what you taught; it does not retrain a model).
- Safety: it only answers from the knowledge, never invents prices or facts, never talks about who works here (“we”), and has a per-visitor rate limit. Set a spending cap on your Google AI key.
- Without a key the widget shows a polite message with a WhatsApp button.

## Something not working? → Admin → System check
Open `/admin/health`. It tests login, reading, saving, image upload, your own-domain image route and the AI with real requests, and tells you exactly how to fix whatever fails (for example “publish firestore.rules”).

## Admin (private)
Triple-click the logo, or open `/login`.
- **Projects / Blog**: add and edit. Nothing shows on the public site until you add it (no sample content).
- **Tags & Technologies**: your saved library. In any editor press **“+ Other / Custom”** to add a new one — it is kept for next time. Also choose which technologies appear on each service page. New technology logo: drop `public/tech/<name>.svg`.
- **AI Assistant**: leads, unanswered questions, taught answers.

## Images & Google Images
| What | Where |
|---|---|
| 17 fixed SEO/brand images (`IMAGE-PROMPTS.md`) incl. **5 hero banner backgrounds** | `public/images/` |
| Admin uploads (projects, blog) | **Firebase Storage**, served from `https://www.stackaura.cc/media/<keyword-name>.webp` |
| ImgBB | fallback only |

Uploads are auto-compressed to WebP, named from the alt text, cached for a year, and added to the live image sitemap + structured data. Missing pictures show the branded default tile (`public/default-image.png`).

### One-time Firebase setup
1. Console → **Storage → Get started** (needs the pay-as-you-go plan; a small site normally stays in the free quota — check current pricing).
2. `firebase deploy --only firestore:rules,storage` (files `firestore.rules`, `storage.rules`) — or paste them in Console → Firestore → Rules / Storage → Rules → Publish. “Missing or insufficient permissions” when saving always means these rules are not published (or you are logged out). They also keep leads and chat logs private.
   Also: Console → Authentication → Settings → User actions → turn OFF “Enable create (sign-up)”.
3. `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` set.

## Sitemaps (Google Search Console)
Submit these two (as separate entries):
- `https://www.stackaura.cc/sitemap.xml` — ONE self-updating sitemap: all fixed pages + every project and blog post + their images, English and Arabic with hreflang. New content appears within ~30 min, and Google finds it through `robots.txt`.
- `/sitemap-0.xml` and `/server-sitemap.xml` return the same sitemap, so older submissions keep working.
If Search Console says “Couldn't fetch”: Sitemaps → ⋮ → Remove, submit again, then URL Inspection → paste the sitemap URL → “Test live URL” to see the real reason. Open `/robots.txt` and make sure there is no `Disallow: /`. The property must be a Domain property (or exactly the `www` URL-prefix one).
Add the non-www domain as a redirect to `www` in Firebase Hosting.

## Social links
Fill `SOCIAL` in `lib/seo.js` with your real profile URLs. Empty ones are not shown anywhere (footer or Google business data).

## Before launch
- [ ] `NEXT_PUBLIC_WHATSAPP` = real number (currently a placeholder!)
- [ ] `hello@stackaura.cc` mailbox exists (or change `SITE.email` in `lib/seo.js`)
- [ ] `GEMINI_API_KEY` set on the server (then Admin → System check → AI shows green)
- [ ] Storage enabled + rules published
- [ ] Images added to `public/images/`
- [ ] Social links in `components/ui/Footer.js` and `pages/_document.js`


## Before you deploy (important)
1. Replace `admin@example.com` with your real admin email in **both** `firestore.rules` and `storage.rules`, then publish the rules (`firebase deploy --only firestore:rules,storage`).
2. Set `NEXT_PUBLIC_ADMIN_EMAIL`, `NEXT_PUBLIC_SITE_URL=https://www.stackaura.cc`, the Firebase keys and `GEMINI_API_KEY` (see `.env.local.example`). Optional: `GEMINI_MODEL` to force one model.
3. Domain: pick ONE canonical host (www). The other host must do a single 301 to it. Submit `https://www.stackaura.cc/sitemap.xml` in Search Console.
4. AI usage and available models: Admin -> AI.

## Claude connector (write blogs & projects by chatting)
1. Vercel → Environment Variables: `MCP_TOKEN` (random 24+ chars) and `FIREBASE_SERVICE_ACCOUNT` (Firebase Console → Project settings → Service accounts → Generate new private key; paste the JSON). Redeploy.
2. claude.ai → Settings → Connectors → Add custom connector → `https://www.stackaura.cc/api/mcp/<MCP_TOKEN>`.
3. Ask Claude: "write a blog about …". Tools: list/get/save posts and projects. Nothing can be deleted. Keep the token secret; change `MCP_TOKEN` to rotate it.
