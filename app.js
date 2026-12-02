/* ===== EDIT THESE SETTINGS ===== */
const CONFIG = {
  // Paste your Google Apps Script web app URL here (ends in /exec)
  SHEET_URL: "",
  PHONE: "9560000000",            // digits only, e.g. 9565551234
  PHONE_DISPLAY: "(956) 000-0000",
  EMAIL: "hello@956locating.com",
  LICENSE: "000000"               // TREC license number
};
/* =============================== */

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // contact links
  const smsBody = encodeURIComponent("Hi Emily, I'm looking for a rental in the RGV.");
  $$("[data-phone-link]").forEach(a => (a.href = `tel:${CONFIG.PHONE}`));
  $$("[data-phone-text]").forEach(a => (a.textContent = CONFIG.PHONE_DISPLAY));
  $$("[data-email-link]").forEach(a => (a.href = `mailto:${CONFIG.EMAIL}`));
  $$("[data-email-text]").forEach(a => (a.textContent = CONFIG.EMAIL));
  $$("[data-sms-link]").forEach(a => (a.href = `sms:${CONFIG.PHONE}?&body=${smsBody}`));
  $$("[data-license]").forEach(s => (s.textContent = CONFIG.LICENSE));
  $("#doneText").href = `sms:${CONFIG.PHONE}?&body=${smsBody}`;

  // header shadow
  const header = $(".header");
  const onScroll = () => header.classList.toggle("is-scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // area links preselect
  $$(".area__link").forEach(a => a.addEventListener("click", () => {
    const box = $(`input[name="areas"][value="${a.dataset.area}"]`);
    if (box) box.checked = true;
  }));

  // quiz
  const form = $("#quiz");
  const steps = $$(".quiz__step", form);
  const bar = $("#quizBar"), count = $("#quizCount"), err = $("#quizError");
  const back = $("#backBtn"), next = $("#nextBtn"), submit = $("#submitBtn");
  let i = 0;

  function show(n) {
    i = n;
    steps.forEach((s, k) => s.classList.toggle("is-active", k === n));
    bar.style.width = `${((n + 1) / steps.length) * 100}%`;
    count.textContent = `Step ${n + 1} of ${steps.length}`;
    back.hidden = n === 0;
    next.hidden = n === steps.length - 1;
    submit.hidden = n !== steps.length - 1;
    err.textContent = "";
  }

  function validate(n) {
    const step = steps[n];
    let msg = "";
    $$("[required]", step).forEach(el => el.classList.remove("is-invalid"));
    for (const el of $$("[required]", step)) {
      const bad = el.type === "checkbox" ? !el.checked
        : el.type === "email" ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim())
        : el.type === "tel" ? el.value.replace(/\D/g, "").length < 10
        : !el.value.trim();
      if (bad) {
        if (el.type !== "checkbox") el.classList.add("is-invalid");
        if (!msg) {
          msg = el.type === "checkbox" ? "Please check the box so I can contact you."
            : el.type === "email" ? "Please enter a valid email."
            : el.type === "tel" ? "Please enter a 10-digit phone number."
            : "Please fill in the highlighted field.";
          el.focus();
        }
      }
    }
    if (n === 0 && !$$('input[name="areas"]:checked', step).length) msg = msg || "Pick at least one area (or \"Not sure yet\").";
    err.textContent = msg;
    return !msg;
  }

  next.addEventListener("click", () => { if (validate(i)) { show(i + 1); steps[i].querySelector("legend").scrollIntoView({ block: "nearest", behavior: "smooth" }); } });
  back.addEventListener("click", () => show(i - 1));

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (!validate(i)) return;
    const fd = new FormData(form);
    if (fd.get("website")) return; // bot trap
    const data = {
      timestamp: new Date().toLocaleString("en-US", { timeZone: "America/Chicago" }),
      name: fd.get("name"), phone: fd.get("phone"), email: fd.get("email"),
      contactPref: fd.get("contactPref"),
      areas: fd.getAll("areas").join(", "), moveDate: fd.get("moveDate"), homeType: fd.get("homeType"),
      budget: fd.get("budget"), beds: fd.get("beds"), pets: fd.get("pets"),
      musts: fd.getAll("musts").join(", "), notes: fd.get("notes") || "",
      source: document.referrer || "direct"
    };
    submit.disabled = true; submit.textContent = "Sending…";
    try {
      if (CONFIG.SHEET_URL) {
        await fetch(CONFIG.SHEET_URL, { method: "POST", mode: "no-cors", body: new URLSearchParams(data) });
      } else {
        console.warn("SHEET_URL not set. Lead not saved:", data);
      }
      form.classList.add("is-done");
      const done = $("#quizDone"); done.hidden = false; done.focus();
    } catch (x) {
      err.textContent = "Something went wrong. Please text me instead.";
      submit.disabled = false; submit.textContent = "Send me options";
    }
  });

  show(0);
})();
