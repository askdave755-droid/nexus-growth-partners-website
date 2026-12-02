// POST /api/launch-kit-subscribe
// Saves a Nexus Growth Partners Launch Kit setup-call request to Brevo.
//
// This file is a Vercel serverless function, mirroring api/dental-subscribe.js
// (the AI front desk endpoint). It writes ONLY to the Launch Kit list.
//
// Env (Vercel): BREVO_API_KEY, BREVO_LAUNCH_KIT_LIST_ID
// BREVO_LAUNCH_KIT_LIST_ID has no default and must be set in Vercel. If it is
// missing, the endpoint fails closed with "Server not configured" so a
// Launch Kit request can never land in another list by accident. The form
// falls back to an email draft to Dave when the API cannot save the request.
// The phone number is written to Brevo's SMS attribute only when the person
// checked the SMS consent box. This function does not call InsureFlow and
// does not place a phone call.

var NICHES = ["launch-kit", "teacher", "real-estate"];

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  var apiKey = process.env.BREVO_API_KEY;
  var listId = parseInt(process.env.BREVO_LAUNCH_KIT_LIST_ID || "", 10);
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
    var lastName = clean(body.lastName, 80);
    var business = clean(body.business, 120);
    var city = clean(body.city, 80);
    var email = clean(body.email, 120);
    var state = clean(body.state, 2).toUpperCase();
    var notes = clean(body.notes, 2000);
    var niche = NICHES.indexOf(String(body.niche || "")) !== -1 ? String(body.niche) : "launch-kit";
    var consent = body.consent === true || body.consent === "true" || body.consent === "yes";
    var sms = normalizeSms(body.phone);

    if (!firstName || !lastName || !business || !city || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Name, business, city, and a valid email are required." });
    }
    if (!/^[A-Z]{2}$/.test(state)) {
      return res.status(400).json({ error: "Choose a state." });
    }
    if (!sms) {
      return res.status(400).json({ error: "Enter a valid mobile number." });
    }

    var stamp = new Date().toISOString();
    var source = consent ? "website_launch_kit_sms" : "website_launch_kit";
    var detail = [
      "Business: " + business,
      "Niche: " + niche,
      "City: " + city,
      "Callback: " + sms,
      "SMS consent: " + (consent ? "yes" : "no"),
      "Notes: " + (notes || "none")
    ].join(" | ").slice(0, 2000);

    var rich = {
      FIRSTNAME: firstName,
      LASTNAME: lastName,
      STATE: state,
      OPT_IN_SOURCE: source,
      OPT_IN_DATE: stamp,
      COMPANY: business,
      CITY: city,
      PHONE: sms,
      MESSAGE: detail
    };
    if (consent) rich.SMS = sms;

    var saved = await saveContact(apiKey, listId, email, rich);
    if (!saved.ok) {
      var minimal = {
        FIRSTNAME: firstName,
        LASTNAME: [lastName, business, city, sms].join(" · ").slice(0, 200),
        STATE: state,
        OPT_IN_SOURCE: source,
        OPT_IN_DATE: stamp
      };
      if (consent) minimal.SMS = sms;
      saved = await saveContact(apiKey, listId, email, minimal);
      if (!saved.ok) {
        console.error("Brevo error:", saved.error);
        return res.status(502).json({ error: "Could not save the request." });
      }
      console.log("Brevo saved with the basic contact fields.");
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("Launch Kit subscribe error:", err && err.message ? err.message : err);
    return res.status(500).json({ error: "Internal error" });
  }
}

function clean(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function normalizeSms(phone) {
  var d = String(phone || "").replace(/\D/g, "");
  if (d.length === 10) d = "1" + d;
  if (d.length === 11 && d.charAt(0) === "1") return "+" + d;
  return null;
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
