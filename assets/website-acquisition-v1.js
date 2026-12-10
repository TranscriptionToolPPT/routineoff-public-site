(() => {
  const api = "https://word-count-business-prod-production.up.railway.app";
  const downloadPages = new Set(["/word-count-tool/download/", "/ar/download/"]);

  function websiteVisit() {
    try {
      const visitor = localStorage.getItem("routineoff.analytics.visitor");
      const session = JSON.parse(localStorage.getItem("routineoff.analytics.session") || "null");
      if (typeof visitor !== "string" || visitor.length < 16 || typeof session?.id !== "string" ||
          session.id.length < 16 || Date.now() - Number(session.lastSeen) >= 30 * 60 * 1000) return;
      return { visitor_id: visitor, session_id: session.id };
    } catch {
      return;
    }
  }

  window.routineOffWebsiteVisit = websiteVisit;

  const labels = {
    en: {
      title: "Download Word Count Tool",
      hint: "Optional: use the same email here and in the Windows app to link your trial to this visit.",
      email: "Trial email",
      continue: "Download for Windows",
      skip: "Download without linking",
      privacy: "Privacy policy",
      failed: "Could not link this visit. Try again or download without linking.",
    },
    ar: {
      title: "تحميل برنامج Word Count Tool",
      hint: "اختياري: استخدم البريد نفسه هنا وفي برنامج ويندوز لربط تجربتك بهذه الزيارة.",
      email: "البريد الإلكتروني للتجربة",
      continue: "تحميل نسخة ويندوز",
      skip: "التحميل دون ربط الزيارة",
      privacy: "سياسة الخصوصية",
      failed: "تعذّر ربط الزيارة. أعد المحاولة أو حمّل البرنامج دون ربطها.",
    },
  };

  function showDownload(url, visit) {
    const language = location.pathname.startsWith("/ar/") ? "ar" : "en";
    const copy = labels[language];
    const dialog = document.createElement("dialog");
    dialog.className = "routineoff-trial-download";
    dialog.dir = language === "ar" ? "rtl" : "ltr";
    dialog.setAttribute("aria-labelledby", "trial-download-title");
    dialog.innerHTML = `
      <form>
        <h2 id="trial-download-title">${copy.title}</h2>
        <p id="trial-download-hint">${copy.hint}</p>
        <label for="trial-download-email">${copy.email}</label>
        <input id="trial-download-email" name="email" type="email" autocomplete="email"
          maxlength="254" aria-describedby="trial-download-hint" required>
        <p class="trial-download-status" role="status" hidden></p>
        <div class="trial-download-actions">
          <button type="submit">${copy.continue}</button>
          <a class="trial-download-skip">${copy.skip}</a>
        </div>
        <a class="trial-download-privacy" href="/privacy/${language === "ar" ? "?lang=ar" : ""}">${copy.privacy}</a>
      </form>`;
    const form = dialog.querySelector("form");
    const status = form.querySelector(".trial-download-status");
    const button = form.querySelector("button");
    const skip = form.querySelector(".trial-download-skip");
    skip.href = url;
    skip.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      button.disabled = true;
      status.hidden = true;
      try {
        const response = await fetch(api + "/api/public/analytics/trial-download", {
          method: "POST",
          credentials: "omit",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...visit, email: form.elements.email.value.trim() }),
          signal: AbortSignal.timeout(3500),
        });
        if (!response.ok) throw new Error("Could not link the download.");
        if (dialog.open) {
          dialog.close();
          window.location.assign(url);
        }
      } catch {
        status.textContent = copy.failed;
        status.hidden = false;
      } finally {
        button.disabled = false;
      }
    });
    document.body.append(dialog);
    dialog.showModal();
  }

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || !downloadPages.has(location.pathname) ||
        typeof HTMLDialogElement === "undefined") return;
    const link = event.target.closest("a[href]");
    if (!link || !link.getAttribute("href").endsWith(".exe") ||
        !link.href.startsWith("https://github.com/TranscriptionToolPPT/word-count-business-updates/releases/download/")) return;
    const visit = websiteVisit();
    if (!visit) return;
    event.preventDefault();
    showDownload(link.href, visit);
  });
})();
