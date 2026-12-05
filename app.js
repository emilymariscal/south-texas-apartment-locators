/* ===== EDIT THESE SETTINGS ===== */
const CONFIG = {
  JOTFORM_ID: "263357484772065",  // Jotform lead form
  PHONE: "9569709700",            // digits only
  PHONE_DISPLAY: "(956) 970-9700",
  EMAIL: "emilymariscalrealtor@outlook.com",
  LICENSE: "736596"               // TREC license number
};
/* =============================== */

(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // contact links
  const smsBody = encodeURIComponent(document.body.dataset.sms || "Hi Emily, I'm looking for a place to lease in the RGV.");
  $$("[data-phone-link]").forEach(a => (a.href = `tel:${CONFIG.PHONE}`));
  $$("[data-phone-text]").forEach(a => (a.textContent = CONFIG.PHONE_DISPLAY));
  $$("[data-email-link]").forEach(a => (a.href = `mailto:${CONFIG.EMAIL}`));
  $$("[data-email-text]").forEach(a => (a.textContent = CONFIG.EMAIL));
  $$("[data-sms-link]").forEach(a => (a.href = `sms:${CONFIG.PHONE}?&body=${smsBody}`));
  $$("[data-license]").forEach(s => (s.textContent = CONFIG.LICENSE));
  if ($("#doneText")) $("#doneText").href = `sms:${CONFIG.PHONE}?&body=${smsBody}`;

  // clean page addresses on the real domain
  if (/leasingriograndevalley\.com$/.test(location.hostname))
    $$('a[href$="index.html"]').forEach(a => a.setAttribute("href", a.getAttribute("href").replace(/index\.html$/, "") || "./"));

  // header shadow
  const header = $(".header");
  const onScroll = () => header.classList.toggle("is-scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // area links preselect
  $$("[data-area]").forEach(a => a.addEventListener("click", () => {
    a.dataset.area.split("|").forEach(v => {
      const box = $(`input[name="areas"][value="${v}"]`);
      if (box) box.checked = true;
    });
  }));

  // "Other" choices reveal a type-in box
  const otherBox = name => $(`#${name}Other`);
  const syncOther = name => {
    const sel = $(`select[name="${name}"]`);
    const on = sel ? sel.value === "__other" : !!$(`input[name="${name}"][value="__other"]:checked`);
    const box = otherBox(name); if (!box) return;
    const was = !box.hidden; box.hidden = !on;
    if (on && !was) box.focus();
    if (!on) box.classList.remove("is-invalid");
  };
  ["areas", "homeType", "pets", "musts", "moveDate", "budget", "beds"].forEach(name => {
    $$(`[name="${name}"]`).forEach(el => el.addEventListener("change", () => {
      ["areas", "homeType", "pets", "musts", "moveDate", "budget", "beds"].forEach(syncOther);
    }));
  });

  // "Any" type clears specific picks, and vice versa
  $$('input[name="homeType"]').forEach(box => box.addEventListener("change", () => {
    if (!box.checked) return;
    $$('input[name="homeType"]').forEach(o => { if (o !== box && (box.dataset.any !== undefined || o.dataset.any !== undefined)) o.checked = false; });
    syncOther("homeType");
  }));

  // quiz
  const form = $("#quiz");
  if (form) {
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
    if (n === 0 && !$$('input[name="homeType"]:checked', step).length) msg = msg || "Pick at least one type of place (or \"Any / Not sure yet\").";
    for (const box of $$(".other-input", step)) {
      if (!box.hidden && !box.value.trim()) {
        box.classList.add("is-invalid");
        if (!msg) { msg = "Please type your answer in the \"Other\" box."; box.focus(); }
      } else box.classList.remove("is-invalid");
    }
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
    const pick = name => fd.getAll(name).map(v => v === "__other" ? `Other: ${(fd.get(name + "_other") || "").trim()}` : v).join(", ");
    const data = {
      timestamp: new Date().toLocaleString("en-US", { timeZone: "America/Chicago" }),
      name: fd.get("name"), phone: fd.get("phone"), email: fd.get("email"),
      contactPref: fd.get("contactPref"),
      areas: pick("areas"), moveDate: pick("moveDate"), homeType: pick("homeType"),
      budget: pick("budget"), beds: pick("beds"), pets: pick("pets"),
      musts: pick("musts"), notes: fd.get("notes") || "",
      source: document.referrer || "direct"
    };
    submit.disabled = true; submit.textContent = "Sending…";
    try {
      const map = { name: 2, phone: 3, email: 4, contactPref: 5, areas: 6, moveDate: 7, homeType: 8,
        budget: 9, beds: 10, pets: 11, musts: 12, notes: 13, timestamp: 14, source: 15 };
      const body = new URLSearchParams({ formID: CONFIG.JOTFORM_ID, simple_spc: `${CONFIG.JOTFORM_ID}-${CONFIG.JOTFORM_ID}` });
      for (const [k, q] of Object.entries(map)) {
        const sub = q === 13 ? `textarea${q - 2}` : `textbox${q - 2}`;
        body.append(`q${q}_q${q}_${sub}`, data[k] || "");
      }
      await fetch(`https://submit.jotform.com/submit/${CONFIG.JOTFORM_ID}`, { method: "POST", mode: "no-cors", body });
      form.classList.add("is-done");
      const done = $("#quizDone"); done.hidden = false; done.focus();
    } catch (x) {
      err.textContent = "Something went wrong. Please text me instead.";
      submit.disabled = false; submit.textContent = "Send me options";
    }
  });

  show(0);
  }

  // commercial form
  const cf = $("#cform");
  if (cf) {
    const cErr = $("#cError"), cBtn = $("#cSubmit"), cOther = $("#cTypeOther");
    $$('input[name="cType"]', cf).forEach(b => b.addEventListener("change", () => {
      const on = !!$('input[name="cType"][value="__other"]:checked', cf);
      const was = !cOther.hidden; cOther.hidden = !on; if (on && !was) cOther.focus();
    }));
    cf.addEventListener("submit", async e => {
      e.preventDefault();
      let msg = "";
      $$("[required]", cf).forEach(el => el.classList.remove("is-invalid"));
      if (!$$('input[name="cType"]:checked', cf).length) msg = "Pick at least one type of space.";
      if (!msg && !cOther.hidden && !cOther.value.trim()) { msg = "Please type your answer in the \"Other\" box."; cOther.classList.add("is-invalid"); cOther.focus(); }
      if (!msg) for (const el of $$("[required]", cf)) {
        const bad = el.type === "checkbox" ? !el.checked
          : el.type === "email" ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim())
          : el.type === "tel" ? el.value.replace(/\D/g, "").length < 10
          : !el.value.trim();
        if (bad) {
          if (el.type !== "checkbox") el.classList.add("is-invalid");
          msg = el.type === "checkbox" ? "Please check the box so I can contact you."
            : el.type === "email" ? "Please enter a valid email."
            : el.type === "tel" ? "Please enter a 10-digit phone number."
            : "Please fill in the highlighted field.";
          el.focus(); break;
        }
      }
      cErr.textContent = msg; if (msg) return;
      const fd = new FormData(cf);
      if (fd.get("website")) return;
      const types = fd.getAll("cType").map(v => v === "__other" ? `Other: ${(fd.get("cType_other") || "").trim()}` : v).join(", ");
      const data = {
        name: fd.get("cName"), phone: fd.get("cPhone"), email: fd.get("cEmail"), contactPref: "Any",
        areas: fd.get("cCity"), moveDate: fd.get("cTimeline"), homeType: `COMMERCIAL: ${types}`,
        budget: fd.get("cBudget"), beds: fd.get("cSize"), pets: "N/A (commercial)",
        musts: `Business: ${fd.get("cBusiness")}`, notes: fd.get("cNotes") || "",
        timestamp: new Date().toLocaleString("en-US", { timeZone: "America/Chicago" }),
        source: "Commercial inquiry"
      };
      cBtn.disabled = true; cBtn.textContent = "Sending…";
      try {
        const map = { name: 2, phone: 3, email: 4, contactPref: 5, areas: 6, moveDate: 7, homeType: 8,
          budget: 9, beds: 10, pets: 11, musts: 12, notes: 13, timestamp: 14, source: 15 };
        const body = new URLSearchParams({ formID: CONFIG.JOTFORM_ID, simple_spc: `${CONFIG.JOTFORM_ID}-${CONFIG.JOTFORM_ID}` });
        for (const [k, q] of Object.entries(map)) body.append(`q${q}_q${q}_${q === 13 ? `textarea${q - 2}` : `textbox${q - 2}`}`, data[k] || "");
        await fetch(`https://submit.jotform.com/submit/${CONFIG.JOTFORM_ID}`, { method: "POST", mode: "no-cors", body });
        cf.classList.add("is-done");
        const d = $("#cDone"); d.hidden = false; d.focus();
      } catch (x) {
        cErr.textContent = "Something went wrong. Please text me instead.";
        cBtn.disabled = false; cBtn.textContent = "Send my request";
      }
    });
  }
})();
