# Growth playbook

The loop: sell sponsored slots cheaply → put every rupee into reach → show traffic → raise prices.
Pricing lives in `data/ads.json` (launch offer: ₹500/month, list ₹1,000).

## Weekly routine

| Day | Do |
| --- | --- |
| Mon | `npm run outreach`, then email 50 startups from `outreach.csv` (start with segment 1: hiring + funded, then 2: funded). |
| Wed | Post one stat from `/insights` or one sector page on LinkedIn and Instagram. |
| Fri | Check Vercel Analytics and Search Console. Note visitors, top pages and sponsor clicks in a sheet. |
| Any | Review new rows in the sheet, add decisions, `npm run data`, ship. |

## Before anything else

1. **Vercel Web Analytics**: the code is installed (`@vercel/analytics`); switch it on in the Vercel project → Analytics. Without numbers we can't raise prices.
2. **Google Search Console**: add `startupschennai.com`, verify through DNS, submit `https://www.startupschennai.com/sitemap.xml`.
3. **Bing Webmaster Tools**: import from Search Console. Bing powers ChatGPT search, so this matters for AI answers too.

## Email 1: "You're on the map" (badge + slot)

> **Subject:** {Company} is on Chennai Startup Map
>
> Hi {first name},
>
> We run Chennai Startup Map (startupschennai.com), a hand-checked map of {N} startups building in Chennai. {Company} is listed here: {profile link}
>
> Two things you might like:
> - A free "Listed on Chennai Startup Map" badge for your site footer. It's on your profile page. Candidates and customers use it to find you.
> - Your logo on the map itself for ₹500/month (launch price, normally ₹1,000). Founders, engineers job-hunting and investors use the map to explore the city's startups. {advertise link}
>
> Anything wrong on your listing? Reply and we'll fix it.
>
> {Your name}, Chennai Startup Map

## Email 2: hiring angle (segment 1 and 3)

> **Subject:** Engineers looking for Chennai startups are finding {Company}
>
> Hi {first name}, {Company} shows up on our Hiring page (startupschennai.com/hiring) because of your careers page. If you're hiring actively, a ₹500/month slot puts your logo on the map where job-seekers browse. First month at the launch price: {advertise link}

## Follow-up (5 days later, one line)

> Hi {first name}, bumping this in case it got buried. Happy to hold a slot for {Company} at ₹500 this month.

## Instagram / LinkedIn creator DM

> Hey {name}! We built startupschennai.com, a map of 1,400+ Chennai startups with who's hiring. Would you be up for a reel or post on it? We can pay {amount} or feature you as a partner on the site. Happy to send the stats.

## Launch posts

- **Reddit** (r/Chennai, r/developersIndia, r/StartUpIndia): lead with something useful, not a pitch. For example: "I mapped 1,400 Chennai startups and 239 that are hiring. Here's the map." Link `/hiring` or `/insights`. Answer every comment.
- **LinkedIn**: one chart or number from `/insights` per post, tagging the startups mentioned.
- **Product Hunt / Hacker News "Show HN"**: once analytics are live.

## What to measure

| Metric | Where | Why |
| --- | --- | --- |
| Monthly visitors | Vercel Analytics | The number advertisers ask for |
| Clicks on sponsor slots | Vercel Analytics custom events (to add) | Proves value to sponsors |
| Search impressions and clicks | Search Console | SEO progress for sector and neighbourhood pages |
| AI citations | Ask ChatGPT, Perplexity and Google "startups in Chennai" monthly | Agent visibility |
| Badges embedded | Search Console → Links | Backlinks = rankings |
