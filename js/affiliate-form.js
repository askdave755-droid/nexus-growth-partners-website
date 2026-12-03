// AI side-hustle opt-in form for ai-side-hustle.html.
// Posts first name + email to /api/affiliate-subscribe, then sends the
// visitor to the Freedom Blueprint offer either way — the save succeeding
// or failing never strands anyone on this page. If the endpoint is not
// configured yet (no Brevo list), the redirect still happens.
(function () {
  var OFFER_URL = "https://jvz5.com/c/3664565/414815/";

  function goToOffer() {
    window.location.href = OFFER_URL;
  }

  function bind(form) {
    var endpoint = form.getAttribute("data-endpoint") || "/api/affiliate-subscribe";
    var button = form.querySelector('button[type="submit"]');
    var status = form.querySelector(".form-status");
    var label = button.textContent;

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;

      var fd = new FormData(form);
      var payload = {
        firstName: String(fd.get("firstName") || "").trim(),
        email: String(fd.get("email") || "").trim(),
        contact_fax: String(fd.get("contact_fax") || ""),
        website: String(fd.get("website") || "")
      };

      button.disabled = true;
      button.textContent = "You're in — taking you to the offer…";
      if (status) status.textContent = "You're in — taking you to the offer…";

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
          if (status) status.textContent = (result.data && result.data.error) || "Check the form and try again.";
          button.disabled = false;
          button.textContent = label;
          return;
        }
        goToOffer();
      }).catch(function () {
        goToOffer();
      });
    });
  }

  document.querySelectorAll(".affiliate-form").forEach(bind);
})();
