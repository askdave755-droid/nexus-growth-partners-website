// POST /api/affiliate-subscribe
// Saves an AI side-hustle funnel opt-in (first name + email) to Brevo.
//
// This file is a Vercel serverless function, mirroring api/dental-subscribe.js
// (the dental AI front desk endpoint). It writes ONLY to the affiliate list.
//
// Env (Vercel): BREVO_API_KEY, BREVO_AFFILIATE_LIST_ID
// BREVO_AFFILIATE_LIST_ID has no default and must be set in Vercel. If it is
// missing, the endpoint fails closed with "Server not configured" so an
// affiliate opt-in can never land in the dental or HVAC lists by accident.
// The page redirects the visitor to the offer whether this save succeeds or
// fails, so a missing list never strands anyone.

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  var apiKey = process.env.BREVO_API_KEY;
  var listId = parseInt(process.env.BREVO_AFFILIATE_LIST_ID || "", 10);
  if (!apiKey || !listId) return res.status(500).json({ error: "Server not configured" });

  try {
    var body = req.body || {};
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch (err) { body = {}; }
    }

    if (body.contact_fax || body.website) {
      return res.status(200).json({ success: true });
    }

    var firstName = clean(body.firstName, 80);
    var email = clean(body.email, 120);

    if (!firstName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "A first name and a valid email are required." });
    }

    var stamp = new Date().toISOString();
    var source = "website_affiliate_funnel";

    var rich = {
      FIRSTNAME: firstName,
      OPT_IN_SOURCE: source,
      OPT_IN_DATE: stamp
    };

    var saved = await saveContact(apiKey, listId, email, rich);
    if (!saved.ok) {
      var minimal = {
        FIRSTNAME: firstName,
        OPT_IN_SOURCE: source,
        OPT_IN_DATE: stamp
      };
      saved = await saveContact(apiKey, listId, email, minimal);
      if (!saved.ok) {
        console.error("Brevo error:", saved.error);
        return res.status(502).json({ error: "Could not save the request." });
      }
      console.log("Brevo saved with the basic contact fields.");
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("Affiliate subscribe error:", err && err.message ? err.message : err);
    return res.status(500).json({ error: "Internal error" });
  }
}

function clean(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

async function saveContact(apiKey, listId, email, attributes) {
  Object.keys(attributes).forEach(function (key) {
    if (attributes[key] === "") delete attributes[key];
  });
  var response = await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey
    },
    body: JSON.stringify({
      email: email,
      attributes: attributes,
      listIds: [listId],
      updateEnabled: true
    })
  });
  var payload = await response.json().catch(function () { return {}; });
  var ok = response.ok || response.status === 204 || payload.code === "duplicate_parameter";
  return { ok: ok, error: payload };
}
