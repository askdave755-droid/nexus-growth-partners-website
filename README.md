# Nexus Growth Partners

Website for Nexus Growth Partners LLC, doing business as Nexus G Partners — a
marketing agency for owner-run businesses in Michigan and Arizona.

Two offers:
- **AI front desk** for dental and medical practices: missed-call text-back
  and booking. No upfront cost; $1,000 when it books 10 appointments in 30
  days, then $400/month, managed.
- **Launch Kit** for new businesses: website, Google Business Profile, AI
  receptionist, missed-call text-back, and online booking. $297 setup,
  $97/month, 30-day walk-away.

Meta ads for owner-run HVAC shops in Phoenix and Arizona remain an offer, on
the HVAC page.

Contact: (220) 208-0593 · dave@nexusgpartners.net

Live: https://www.nexusgpartners.net/ (Vercel project `davidhughes`,
auto-deploys from this repo — verified Dec 2, 2026).

## What this repo is

Static HTML, CSS, and a few small JavaScript files, plus Vercel serverless
functions under `api/`. There is no `package.json` on purpose: adding one can
make a host treat the app as a Node service and stop serving the pages.

## Pages

- `/` — generic agency homepage (AI front desk + Launch Kit, with niche links)
- `/dental.html` — AI front desk for dental offices
- `/medical.html` — AI front desk for medical practices
- `/launch-kit.html` — Launch Kit for new businesses
- `/hvac.html` — Meta ads for owner-run HVAC shops (Phoenix/Arizona) + free ad audit form
- `/teacher.html` — Launch Kit for teachers & tutors
- `/real-estate.html` — AI front desk + Launch Kit for real estate agents
- `/privacy-policy.html` and `/sms-terms.html` — kept at these URLs for SMS / 10DLC
- `BingSiteAuth.xml`, `6f1e034af71e396e709fa7e5d36a2b92.html` — verification files, left unchanged
- `robots.txt`, `sitemap.xml`, `vercel.json` (`/quote` 301-redirects to `/`)

The old insurance niche pages under `/niches/` were removed. Those URLs will 404.
`/quote` (the old HVAC audit page) 301-redirects to the homepage; the audit
form now lives on `/hvac.html`.

## What `api/` does

- `api/subscribe.js` — HVAC ad-audit form. Saves the contact to Brevo list 5
  (`BREVO_LIST_ID`, default `5`). Rename that list in Brevo when you can.
- `api/dental-subscribe.js` — AI front desk setup-call form (dental + medical
  pages). Saves to the Brevo "Dental" list (`BREVO_DENTAL_LIST_ID`, list 10).
- `api/launch-kit-subscribe.js` — Launch Kit setup-call form (launch-kit,
  teacher, real-estate pages). Saves to a Brevo "Launch Kit" list
  (`BREVO_LAUNCH_KIT_LIST_ID`). **Create that list in Brevo and set the env
  var in Vercel, or the endpoint fails closed and the form falls back to an
  email draft to Dave.**

All three functions save the contact in Brevo and do not call InsureFlow. The
mobile number is stored on Brevo's SMS attribute only when the SMS checkbox
is checked. If Brevo rejects extra fields, each function retries with the
attributes the list already accepted and packs the business, city, and
callback number into the last-name field so the lead is not dropped.

`BREVO_API_KEY` is shared. Confirm no automation on any list sends a text or
starts a call merely because a contact was added.

## Preview locally

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080/ . The forms will use the email-draft
fallback, because this static server does not run the `api/` functions.

## Placeholders Dave still needs to fill in

- Confirm the SMS program still matches 10DLC: web-form checkbox plus verbal phone opt-in, Twilio as the SMS platform, and "message frequency varies".
- `[Case study coming soon]` on the homepage and the HVAC page. Add a real business, the offer, and the booked appointments. Do not invent numbers.
- `[Sample ads coming soon]` in the HVAC creative section.
- `[Audit checklist coming soon]`, `[Pricing coming soon]`, and `[Timeline coming soon]` in the HVAC FAQ.
- Official logo. The header is a type wordmark.
- Social profile URLs, if they should appear in the footer.
- No `og:image` on any page yet — create one social image and add it to the head tags (do not reuse the old shield artwork; those files were deleted).
- Google Search Console verification — the site has Bing verification only.
- Brevo "Launch Kit" list + `BREVO_LAUNCH_KIT_LIST_ID` in Vercel (see above).
