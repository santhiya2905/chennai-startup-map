# Chennai Startup Map

An interactive map and directory of Chennai's startup ecosystem. Next.js + MapLibre GL on free OpenFreeMap vector tiles.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Data

The site ships with a curated dataset built at commit time. Nothing is fetched from Google Sheets at runtime.

| File | What it is |
| --- | --- |
| `data/source/startups.csv` | "Startups" tab of the shared sheet |
| `data/source/cleaning.csv` | "Cleaning results" tab: `1 CLEAN`, `2 FREELANCE-TARGET` (site dead/parked/hijacked, so it's listed without a website link), `3 REMOVE`, `4 NOT CHENNAI` |
| `data/source/exclusions.csv` | "Exclusions" tab: rows archived after review |
| `data/curation/decisions.jsonl` | optional per-company keep/remove decisions, sector, clean name, tagline |
| `data/localities.json` | Chennai neighbourhoods; every company is assigned one from its address text or map pin |
| `data/startups.json` | **generated**: what the site reads |
| `data/report.json` | **generated**: what was removed and why, merged duplicates, bad pins |

```bash
npm run sync-data   # refresh data/source/startups.csv from the sheet
npm run data        # rebuild data/startups.json + data/report.json
npm run logos       # download any missing logos into public/logos, then rebuild
```

Logos are self-hosted in `public/logos/` (no hotlinking). Dead or hijacked domains never get a favicon.

## Ad slots

The bottom dock on the map reads `data/ads.json`. To sell a slot, set its `sponsor` to `{ "name", "logo", "url", "until" }` and redeploy; the slot reverts to "available" after `until`. Requests come in through `/submit?type=ad`.

## Startup submissions

The **Add a company** button opens `/submit`. Company name, website, one-line description and submitter email are required. The API sends all submitted details to **shivaani2905@gmail.com** through Resend, with the submitter's email as the reply-to address. The form shows success only after Resend accepts the email; acceptance does not guarantee inbox delivery.

To enable delivery:

1. Create a [Resend account](https://resend.com) and [verify a sender domain](https://resend.com/docs/dashboard/domains/introduction).
2. Create a sending API key and set `RESEND_API_KEY` in `.env.local` for local use and in your deployment's environment settings for production.
3. Set `SUBMISSION_EMAIL_FROM` to an address on your verified domain, such as `Chennai Startup Map <submissions@yourdomain.com>`.
4. Restart the local server or redeploy the site after changing these settings, then submit a test company and check the recipient's inbox and Resend delivery logs.

For an initial test, `onboarding@resend.dev` can send only to the email address associated with your Resend account. To test delivery to the recipient above using that sender, the Resend account must use `shivaani2905@gmail.com`.

Neither setting is exposed to the browser. When email is unconfigured or rejected, the API returns an error and the form retains the entered details. This replaces the previous local-file/webhook submission flow, so production no longer depends on writing to the deployment's filesystem.

## Production

```bash
npm run build
npm start
```
