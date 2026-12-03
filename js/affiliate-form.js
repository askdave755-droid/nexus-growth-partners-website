// AI side-hustle opt-in form for ai-side-hustle.html.
// Posts first name + email to /api/affiliate-subscribe, then shows a
// two-path choice inside the hero card instead of auto-redirecting:
// starter (Freedom Blueprint, $12.97) or scale (7-Figure Accelerator).
// The visitor's pick is recorded in Brevo (FUNNEL_PATH) with a
// fire-and-forget POST that never blocks or delays the click — navigation
// to the offer always happens, whether that POST succeeds or not.
// The save succeeding or failing never strands anyone on this page.
(function () {
  function bind(form) {
    var endpoint = form.getAttribute("data-endpoint") || "/api/affiliate-subscribe";
    var button = form.querySelector('button[type="submit"]');
    var status = form.querySelector(".form-status");
    var label = button.textContent;
    var choice = document.getElementById("pathChoice");
    var card = form.closest(".form-card");
    var email = "";

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;

      var fd = new FormData(form);
      email = String(fd.get("email") || "").trim();
      var payload = {
        firstName: String(fd.get("firstName") || "").trim(),
        email: email,
        contact_fax: String(fd.get("contact_fax") || ""),
        website: String(fd.get("website") || "")
      };

      button.disabled = true;
      button.textContent = "You're in…";
      if (status) status.textContent = "You're in — one quick question…";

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
        showChoice();
      }).catch(function () {
        showChoice();
      });
    });

    function showChoice() {
      if (!choice) return;
      if (card) card.hidden = true;
      else form.hidden = true;
      choice.hidden = false;
      choice.scrollIntoView({ block: "nearest" });
    }

    if (choice) {
      choice.querySelectorAll(".path-option").forEach(function (link) {
        link.addEventListener("click", function () {
          var path = link.getAttribute("data-path");
          if (!email || !path) return;
          // Fire-and-forget: the link navigates immediately; this must
          // never block or delay the click.
          try {
            fetch(endpoint, {
              method: "POST",
              headers: { "Content-Type": "application/json", "Accept": "application/json" },
              body: JSON.stringify({ email: email, path: path }),
              keepalive: true
            }).catch(function () {});
          } catch (err) {}
        });
      });
    }
  }

  document.querySelectorAll(".affiliate-form").forEach(bind);
})();
