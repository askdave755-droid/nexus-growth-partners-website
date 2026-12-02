// AI front desk setup-call form for dental.html and medical.html.
// Generalizes the old js/dental-form.js: the endpoint, mail subject, and
// business label come from the form's data attributes, so the dental and
// medical pages share one script. Same phone validation, same thank-you
// pattern, same mailto fallback to Dave when the API cannot save the request.
//
// Form attributes:
//   data-endpoint      API endpoint (default /api/dental-subscribe)
//   data-mail-subject  mailto fallback subject prefix (default "Free setup call")
//   data-business-label label used in the summary/thank-you (default "Practice")
(function () {
  var MAILTO = "dave@nexusgpartners.net";

  function digits(phone) {
    var d = String(phone || "").replace(/\D/g, "");
    if (d.length === 11 && d.charAt(0) === "1") d = d.slice(1);
    return d;
  }

  function payloadFrom(form) {
    var fd = new FormData(form);
    return {
      firstName: String(fd.get("firstName") || "").trim(),
      lastName: String(fd.get("lastName") || "").trim(),
      practice: String(fd.get("practice") || "").trim(),
      city: String(fd.get("city") || "").trim(),
      state: String(fd.get("state") || "").trim(),
      phone: String(fd.get("phone") || "").trim(),
      email: String(fd.get("email") || "").trim(),
      notes: String(fd.get("notes") || "").trim(),
      consent: form.querySelector('input[name="consent"]').checked === true,
      contact_fax: String(fd.get("contact_fax") || "")
    };
  }

  function summary(payload, label) {
    return [
      "Name: " + payload.firstName + " " + payload.lastName,
      label + ": " + payload.practice,
      "City: " + payload.city + ", " + payload.state,
      "Phone: " + payload.phone,
      "Email: " + payload.email,
      "SMS consent: " + (payload.consent ? "yes" : "no"),
      "Notes: " + (payload.notes || "(none)")
    ].join("\n");
  }

  function showThanks(form, payload) {
    var thanks = form.parentElement.querySelector(".form-thanks");
    var detail = thanks.querySelector(".thanks-detail");
    var sms = payload.consent
      ? "You agreed to text messages at this number about the setup call and scheduling. Reply STOP to opt out."
      : "You did not opt in to text messages. Dave will use phone or email.";
    detail.textContent = "Dave has the request for " + payload.practice + ". He will follow up at " + payload.phone + " or " + payload.email + ". " + sms;
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus();
  }

  function showMailFallback(form, payload, mailSubject) {
    var status = form.querySelector(".form-status");
    var label = form.getAttribute("data-business-label") || "Practice";
    var text = summary(payload, label);
    status.textContent = "";
    var p = document.createElement("p");
    p.textContent = "This page could not save the form automatically. Your email app should open a draft to " + MAILTO + ". Send that draft to finish the request. If no draft opens, copy the details below or call (220) 208-0593.";
    var pre = document.createElement("pre");
    pre.textContent = text;
    status.appendChild(p);
    status.appendChild(pre);
    window.location.href = "mailto:" + MAILTO + "?subject=" + encodeURIComponent(mailSubject + " — " + payload.practice) + "&body=" + encodeURIComponent(text);
  }

  function bind(form) {
    var endpoint = form.getAttribute("data-endpoint") || "/api/dental-subscribe";
    var mailSubject = form.getAttribute("data-mail-subject") || "Free setup call";
    var phone = form.querySelector('input[name="phone"]');
    var button = form.querySelector('button[type="submit"]');
    var label = button.textContent;
    phone.addEventListener("input", function () { phone.setCustomValidity(""); });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      var d = digits(phone.value);
      if (d.length !== 10) {
        phone.setCustomValidity("Enter a 10-digit mobile number.");
        phone.reportValidity();
        return;
      }
      phone.setCustomValidity("");
      var payload = payloadFrom(form);
      button.disabled = true;
      button.textContent = "Sending…";

      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      }).then(function (res) {
        return res.text().then(function (raw) {
          var data = {};
          try { data = JSON.parse(raw); } catch (err) { data = {}; }
          return { ok: res.ok, status: res.status, data: data };
        });
      }).then(function (result) {
        if (result.status === 400) {
          var status = form.querySelector(".form-status");
          status.textContent = (result.data && result.data.error) || "Check the form and try again.";
          return;
        }
        if (result.ok && result.data && result.data.success) {
          showThanks(form, payload);
          return;
        }
        showMailFallback(form, payload, mailSubject);
      }).catch(function () {
        showMailFallback(form, payload, mailSubject);
      }).then(function () {
        if (!form.hidden) {
          button.disabled = false;
          button.textContent = label;
        }
      });
    });
  }

  document.querySelectorAll("form.front-desk-form").forEach(bind);
})();
