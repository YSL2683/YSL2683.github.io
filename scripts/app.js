/* ==========================================================================
   Researcher Page Renderer & Interactions (Zero Dependencies)
   Reads window.SITE_DATA and renders clean Apple HIG / Liquid Glass UI.
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.SITE_DATA;
  if (!DATA) return;

  /* ------------------------------------------------------------------------
     Minimal Monochrome SF-Symbols-Style SVG Icons (1.5px stroke)
     ------------------------------------------------------------------------ */
  const ICONS = {
    scholar: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 2 9l10 6 10-6-10-6Z"/><path d="M6 11.5V16c0 1.8 2.7 3.5 6 3.5s6-1.7 6-3.5v-4.5"/></svg>`,
    github: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 19c-4.5 1.4-4.5-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>`,
    orcid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 10v6M8.5 7.2v.1M12 10h2.2a3 3 0 0 1 0 6H12v-6Z"/></svg>`,
    linkedin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 11v5M8 8v.01M12 16v-5m0 2c0-1.3 1-2 2.2-2 1.2 0 1.8.8 1.8 2v3"/></svg>`,
    cv: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z"/><path d="M14 2v5h5M9 13h6M9 17h4"/></svg>`,
    mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/></svg>`,
    pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg>`,
    pdf: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z"/><path d="M14 2v5h5"/></svg>`,
    code: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 9-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12"/></svg>`,
    globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/></svg>`,
    quote: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 11h4v5H6zM14 11h4v5h-4z"/><path d="M6 11c0-3 1.5-5 4-6M14 11c0-3 1.5-5 4-6"/></svg>`,
    chevron: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
    arrowUpRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>`,
    sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
    moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>`,
    monitor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="2.5"/><path d="M8 21h8M12 17v4"/></svg>`,
    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5L20 7"/></svg>`,
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatAuthors(authors) {
    const highlights = new Set(
      (DATA.highlightAuthors || [DATA.profile.name]).map((n) => n.trim().toLowerCase())
    );
    return authors
      .map((name) => {
        const safe = escapeHtml(name);
        return highlights.has(name.trim().toLowerCase()) ? `<strong>${safe}</strong>` : safe;
      })
      .join(", ");
  }

  function isExternalUrl(url) {
    return typeof url === "string" && /^https?:\/\//i.test(url);
  }

  /* ------------------------------------------------------------------------
     Toast Feedback
     ------------------------------------------------------------------------ */
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById("toast");
    const toastText = document.getElementById("toast-text");
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2400);
  }

  async function copyToClipboard(text, successMessage) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      showToast(successMessage);
    } catch {
      showToast("Copy failed — please select text manually.");
    }
  }

  /* ------------------------------------------------------------------------
     Theme Management (system -> light -> dark)
     ------------------------------------------------------------------------ */
  const THEME_KEY = "researcher-theme";
  const THEME_ORDER = ["system", "light", "dark"];
  const THEME_META = {
    system: { icon: ICONS.monitor, label: "Auto" },
    light: { icon: ICONS.sun, label: "Light" },
    dark: { icon: ICONS.moon, label: "Dark" },
  };

  function getSavedTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return THEME_ORDER.includes(saved) ? saved : "system";
    } catch {
      return "system";
    }
  }

  function applyTheme(mode) {
    const root = document.documentElement;
    if (mode === "system") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", mode);
    }
    try {
      localStorage.setItem(THEME_KEY, mode);
    } catch {
      /* ignore storage errors */
    }
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      const info = THEME_META[mode];
      btn.innerHTML = `${info.icon}<span class="theme-label">${info.label}</span>`;
      btn.setAttribute("aria-label", `Theme: ${info.label}. Click to switch.`);
      btn.setAttribute("title", `Theme: ${info.label}`);
    }
  }

  function initThemeToggle() {
    let current = getSavedTheme();
    applyTheme(current);
    const btn = document.getElementById("theme-toggle");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const nextIndex = (THEME_ORDER.indexOf(current) + 1) % THEME_ORDER.length;
      current = THEME_ORDER[nextIndex];
      applyTheme(current);
    });
  }

  /* ------------------------------------------------------------------------
     Render Sections
     ------------------------------------------------------------------------ */
  function renderMetaAndChrome() {
    if (DATA.meta && DATA.meta.siteTitle) {
      document.title = DATA.meta.siteTitle;
    }
    const desc = document.querySelector('meta[name="description"]');
    if (desc && DATA.meta && DATA.meta.description) {
      desc.setAttribute("content", DATA.meta.description);
    }
    const brand = document.getElementById("nav-brand");
    if (brand) {
      brand.textContent = DATA.profile.name;
    }
    const footerCopy = document.getElementById("footer-copy");
    if (footerCopy) {
      const year = new Date().getFullYear();
      footerCopy.textContent = `© ${year} ${DATA.profile.name}. All rights reserved.`;
    }
    const footerUpdated = document.getElementById("footer-updated");
    if (footerUpdated && DATA.meta && DATA.meta.lastUpdated) {
      footerUpdated.textContent = `Last updated ${DATA.meta.lastUpdated}`;
    }
  }

  function renderHero() {
    const el = document.getElementById("hero-container");
    if (!el) return;
    const p = DATA.profile;

    const interestItems = (p.interests || [])
      .map((item) => `<li class="interest-chip">${escapeHtml(item)}</li>`)
      .join("");

    const linkButtons = (p.links || [])
      .map((link) => {
        const icon = ICONS[link.icon] || ICONS.globe;
        const ext = isExternalUrl(link.url)
          ? ` target="_blank" rel="noopener noreferrer"`
          : "";
        const cls = link.primary ? "pill-btn is-primary" : "pill-btn";
        return `<a class="${cls}" href="${escapeHtml(link.url)}"${ext}>${icon}<span>${escapeHtml(link.label)}</span></a>`;
      })
      .join("");

    const emailBtn = p.email
      ? `<button type="button" class="pill-btn is-primary" id="copy-email-btn" data-email="${escapeHtml(p.email)}">${ICONS.mail}<span>Copy Email</span></button>`
      : "";

    el.innerHTML = `
      <div class="hero-grid">
        <div class="hero-copy">
          ${p.eyebrow ? `<p class="hero-eyebrow"><span class="status-dot" aria-hidden="true"></span>${escapeHtml(p.eyebrow)}</p>` : ""}
          <h1 class="hero-name">
            ${escapeHtml(p.name)}
            ${p.nameSub ? `<span class="hero-name-sub">${escapeHtml(p.nameSub)}</span>` : ""}
          </h1>
          ${p.affiliation ? `<p class="hero-affiliation">${escapeHtml(p.affiliation)}</p>` : ""}
          ${p.bio ? `<p class="hero-bio">${p.bio}</p>` : ""}
          ${interestItems ? `<ul class="interest-list" aria-label="Research interests">${interestItems}</ul>` : ""}
          <div class="hero-links">
            ${emailBtn}
            ${linkButtons}
          </div>
        </div>
        <div class="hero-avatar-wrap">
          <div class="hero-avatar-frame">
            <img src="${escapeHtml(p.avatar)}" alt="${escapeHtml(p.avatarAlt || p.name)}" width="224" height="224">
          </div>
          ${p.location ? `<span class="hero-location">${ICONS.pin}<span>${escapeHtml(p.location)}</span></span>` : ""}
        </div>
      </div>
    `;

    const copyBtn = document.getElementById("copy-email-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        copyToClipboard(copyBtn.dataset.email, `Copied ${copyBtn.dataset.email}`);
      });
    }
  }

  function renderNews() {
    const el = document.getElementById("news-list");
    if (!el) return;
    const rows = (DATA.news || []).map((item) => {
      const tagClass =
        item.tagType === "paper"
          ? "is-paper"
          : item.tagType === "award"
          ? "is-award"
          : item.tagType === "release"
          ? "is-release"
          : "";
      return `
        <div class="inset-row">
          <div class="inset-date">${escapeHtml(item.date)}</div>
          <div class="inset-content">
            ${item.tag ? `<span class="news-tag ${tagClass}">${escapeHtml(item.tag)}</span>` : ""}
            <span>${item.text}</span>
          </div>
        </div>
      `;
    });
    el.innerHTML = rows.join("");
  }

  /* ------------------------------------------------------------------------
     Publications: Segmented Filter + Search + Abstract Disclosure + BibTeX
     ------------------------------------------------------------------------ */
  const pubState = {
    category: "all",
    query: "",
  };

  function getCategoryLabel(cat) {
    if (cat === "conference") return "Conference";
    if (cat === "journal") return "Journal";
    if (cat === "preprint") return "Preprint";
    return "Paper";
  }

  function renderPublications() {
    const listEl = document.getElementById("pub-list");
    const countEl = document.getElementById("pub-count");
    if (!listEl) return;

    const all = DATA.publications || [];
    const q = pubState.query.trim().toLowerCase();

    const filtered = all.filter((pub) => {
      if (pubState.category !== "all" && pub.category !== pubState.category) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        pub.title,
        (pub.authors || []).join(" "),
        pub.venue,
        pub.venueFull,
        (pub.tags || []).join(" "),
        String(pub.year || ""),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    if (countEl) {
      countEl.textContent =
        filtered.length === all.length
          ? `${all.length} publications`
          : `${filtered.length} of ${all.length}`;
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-state">No publications match your current filter.</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map((pub) => {
        const badgeClass =
          pub.category === "journal"
            ? "badge-journal"
            : pub.category === "preprint"
            ? "badge-preprint"
            : "badge-conference";

        const links = pub.links || {};
        const actionBtns = [];
        if (links.pdf) {
          actionBtns.push(
            `<a class="mini-btn" href="${escapeHtml(links.pdf)}" target="_blank" rel="noopener noreferrer">${ICONS.pdf}<span>PDF</span></a>`
          );
        }
        if (links.code) {
          actionBtns.push(
            `<a class="mini-btn" href="${escapeHtml(links.code)}" target="_blank" rel="noopener noreferrer">${ICONS.code}<span>Code</span></a>`
          );
        }
        if (links.project) {
          actionBtns.push(
            `<a class="mini-btn" href="${escapeHtml(links.project)}" target="_blank" rel="noopener noreferrer">${ICONS.globe}<span>Project</span></a>`
          );
        }
        if (pub.abstract) {
          actionBtns.push(
            `<button type="button" class="mini-btn" data-toggle-abstract="${escapeHtml(pub.id)}" aria-expanded="false" aria-controls="abs-${escapeHtml(pub.id)}"><span>Abstract</span>${ICONS.chevron}</button>`
          );
        }
        if (pub.bibtex) {
          actionBtns.push(
            `<button type="button" class="mini-btn" data-open-bibtex="${escapeHtml(pub.id)}">${ICONS.quote}<span>BibTeX</span></button>`
          );
        }

        return `
          <article class="pub-card">
            <div class="pub-card-main">
              <div class="pub-thumb">
                <img src="${escapeHtml(pub.thumbnail || "assets/paper-1.svg")}" alt="${escapeHtml(pub.title)} diagram" loading="lazy">
              </div>
              <div class="pub-body">
                <div class="pub-badges">
                  <span class="badge ${badgeClass}">${escapeHtml(pub.venue || getCategoryLabel(pub.category))}</span>
                  ${pub.award ? `<span class="badge badge-award">${escapeHtml(pub.award)}</span>` : ""}
                  <span class="pub-year">${escapeHtml(pub.year)}</span>
                </div>
                <h3 class="pub-title">${escapeHtml(pub.title)}</h3>
                <p class="pub-authors">${formatAuthors(pub.authors || [])}</p>
                ${pub.venueFull ? `<p class="pub-venue-line">${escapeHtml(pub.venueFull)}</p>` : ""}
                <div class="pub-actions">${actionBtns.join("")}</div>
              </div>
            </div>
            ${
              pub.abstract
                ? `
              <div class="pub-abstract" id="abs-${escapeHtml(pub.id)}" hidden>
                <div class="pub-abstract-inner">
                  <div class="pub-abstract-box">
                    <span class="pub-abstract-label">Abstract</span>
                    ${escapeHtml(pub.abstract)}
                  </div>
                </div>
              </div>`
                : ""
            }
          </article>
        `;
      })
      .join("");
  }

  function positionSegmentThumb() {
    const group = document.getElementById("pub-filter");
    const thumb = document.getElementById("segment-thumb");
    if (!group || !thumb) return;
    const active = group.querySelector('.segment-btn[aria-selected="true"]');
    if (!active) return;
    thumb.style.width = `${active.offsetWidth}px`;
    thumb.style.transform = `translateX(${active.offsetLeft - 3}px)`;
  }

  function initPublicationControls() {
    const group = document.getElementById("pub-filter");
    const search = document.getElementById("pub-search");
    const list = document.getElementById("pub-list");

    if (group) {
      group.addEventListener("click", (e) => {
        const btn = e.target.closest(".segment-btn");
        if (!btn) return;
        group.querySelectorAll(".segment-btn").forEach((b) => {
          b.setAttribute("aria-selected", b === btn ? "true" : "false");
        });
        pubState.category = btn.dataset.filter || "all";
        positionSegmentThumb();
        renderPublications();
      });
      window.addEventListener("resize", positionSegmentThumb);
    }

    if (search) {
      search.addEventListener("input", () => {
        pubState.query = search.value;
        renderPublications();
      });
    }

    if (list) {
      list.addEventListener("click", (e) => {
        const absBtn = e.target.closest("[data-toggle-abstract]");
        if (absBtn) {
          const id = absBtn.dataset.toggleAbstract;
          const panel = document.getElementById(`abs-${id}`);
          if (!panel) return;
          const isOpen = absBtn.getAttribute("aria-expanded") === "true";
          absBtn.setAttribute("aria-expanded", String(!isOpen));
          if (isOpen) {
            panel.classList.remove("is-open");
            window.setTimeout(() => {
              if (!panel.classList.contains("is-open")) panel.hidden = true;
            }, 320);
          } else {
            panel.hidden = false;
            requestAnimationFrame(() => panel.classList.add("is-open"));
          }
          return;
        }

        const bibBtn = e.target.closest("[data-open-bibtex]");
        if (bibBtn) {
          const pub = (DATA.publications || []).find(
            (item) => item.id === bibBtn.dataset.openBibtex
          );
          if (pub) openBibtexModal(pub);
        }
      });
    }

    renderPublications();
    requestAnimationFrame(positionSegmentThumb);
  }

  /* ------------------------------------------------------------------------
     Projects Bento Grid
     ------------------------------------------------------------------------ */
  function renderProjects() {
    const el = document.getElementById("projects-grid");
    if (!el) return;
    el.innerHTML = (DATA.projects || [])
      .map((proj) => {
        const tags = (proj.tags || [])
          .map((t) => `<span class="bento-tag">${escapeHtml(t)}</span>`)
          .join("");
        const links = (proj.links || [])
          .map((l) => {
            const ext = isExternalUrl(l.url)
              ? ` target="_blank" rel="noopener noreferrer"`
              : "";
            return `<a class="bento-link" href="${escapeHtml(l.url)}"${ext}><span>${escapeHtml(l.label)}</span>${ICONS.arrowUpRight}</a>`;
          })
          .join("");
        return `
          <article class="bento-card${proj.featured ? " is-featured" : ""}">
            <div>
              <div class="bento-top">
                <span class="bento-eyebrow">${escapeHtml(proj.eyebrow || "Project")}</span>
                ${proj.metric ? `<span class="bento-metric">${escapeHtml(proj.metric)}</span>` : ""}
              </div>
              <h3 class="bento-title">${escapeHtml(proj.title)}</h3>
              <p class="bento-desc">${escapeHtml(proj.description)}</p>
              ${tags ? `<div class="bento-tags">${tags}</div>` : ""}
            </div>
            ${links ? `<div class="bento-footer">${links}</div>` : ""}
          </article>
        `;
      })
      .join("");
  }

  /* ------------------------------------------------------------------------
     Background / CV Grouped Lists
     ------------------------------------------------------------------------ */
  function renderCvList(containerId, items) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = (items || [])
      .map(
        (item) => `
      <div class="inset-row">
        <div class="inset-date">${escapeHtml(item.period)}</div>
        <div class="inset-content">
          <div class="inset-content-title">${escapeHtml(item.title)}</div>
          ${item.sub ? `<div class="inset-content-sub">${escapeHtml(item.sub)}</div>` : ""}
          ${item.detail ? `<div class="inset-content-detail">${escapeHtml(item.detail)}</div>` : ""}
        </div>
      </div>
    `
      )
      .join("");
  }

  function renderService() {
    const el = document.getElementById("service-list");
    if (!el) return;
    el.innerHTML = (DATA.service || [])
      .map((s) => `<li class="service-chip">${escapeHtml(s)}</li>`)
      .join("");
  }

  /* ------------------------------------------------------------------------
     BibTeX Liquid Glass Modal
     ------------------------------------------------------------------------ */
  let lastFocusedEl = null;
  let activeBibtex = "";

  function openBibtexModal(pub) {
    const backdrop = document.getElementById("bibtex-modal");
    const paperTitle = document.getElementById("modal-paper-title");
    const pre = document.getElementById("bibtex-code");
    const copyBtn = document.getElementById("copy-bibtex-btn");
    if (!backdrop || !paperTitle || !pre) return;

    lastFocusedEl = document.activeElement;
    activeBibtex = pub.bibtex || "";
    paperTitle.textContent = pub.title;
    pre.textContent = activeBibtex;
    backdrop.hidden = false;
    requestAnimationFrame(() => {
      backdrop.classList.add("is-open");
      if (copyBtn) copyBtn.focus();
    });
    document.body.style.overflow = "hidden";
  }

  function closeBibtexModal() {
    const backdrop = document.getElementById("bibtex-modal");
    if (!backdrop || backdrop.hidden) return;
    backdrop.classList.remove("is-open");
    document.body.style.overflow = "";
    window.setTimeout(() => {
      if (!backdrop.classList.contains("is-open")) {
        backdrop.hidden = true;
      }
    }, 240);
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  function initModal() {
    const backdrop = document.getElementById("bibtex-modal");
    const closeBtn = document.getElementById("modal-close-btn");
    const dismissBtn = document.getElementById("modal-dismiss-btn");
    const copyBtn = document.getElementById("copy-bibtex-btn");

    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeBibtexModal();
      });
    }
    if (closeBtn) closeBtn.addEventListener("click", closeBibtexModal);
    if (dismissBtn) dismissBtn.addEventListener("click", closeBibtexModal);
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        copyToClipboard(activeBibtex, "BibTeX copied to clipboard");
      });
    }
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    const toggle = document.getElementById("menu-toggle");
    const drawer = document.getElementById("mobile-nav");
    if (!toggle || !drawer) return;

    function setOpen(open) {
      drawer.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      drawer.setAttribute("aria-hidden", String(!open));
    }

    toggle.addEventListener("click", () => {
      setOpen(!drawer.classList.contains("is-open"));
    });

    drawer.addEventListener("click", (e) => {
      if (e.target.closest("a")) setOpen(false);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        closeBibtexModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Scroll Reveal & Sticky Navbar Scroll-Spy
     ------------------------------------------------------------------------ */
  function initObservers() {
    const prefersReduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const reveals = document.querySelectorAll(".reveal");
    if (prefersReduced || !("IntersectionObserver" in window)) {
      reveals.forEach((el) => el.classList.add("is-visible"));
    } else {
      const revealObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -32px 0px" }
      );
      reveals.forEach((el) => revealObs.observe(el));
    }

    const navLinks = Array.from(document.querySelectorAll(".nav-links a[href^='#']"));
    const sections = navLinks
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    if (sections.length && "IntersectionObserver" in window) {
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = `#${entry.target.id}`;
              navLinks.forEach((a) => {
                a.classList.toggle("is-active", a.getAttribute("href") === id);
              });
            }
          });
        },
        { rootMargin: "-25% 0px -60% 0px", threshold: 0 }
      );
      sections.forEach((s) => spy.observe(s));
    }
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    renderMetaAndChrome();
    initThemeToggle();
    renderHero();
    renderNews();
    initPublicationControls();
    renderProjects();
    renderCvList("education-list", DATA.education);
    renderCvList("experience-list", DATA.experience);
    renderCvList("awards-list", DATA.awards);
    renderService();
    initModal();
    initMobileNav();
    initObservers();
  });
})();
