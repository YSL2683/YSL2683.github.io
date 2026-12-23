/* ==========================================================================
   Researcher Page Renderer & iOS 26 Liquid Glass Physics (Zero Dependencies)
   Reads window.SITE_DATA (or fresh publish cache), renders dynamic sections,
   drives optical speculars, elastic nav lens, and lazy-loads Visual Studio.
   ========================================================================== */

(function () {
  "use strict";

  const PUBLISH_CACHE_KEY = "researcher-published-cache";
  const PUBLISH_CACHE_TTL_MS = 4 * 60 * 1000;

  function cloneData(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function loadInitialData() {
    let base = window.SITE_DATA ? cloneData(window.SITE_DATA) : {};
    try {
      const raw = localStorage.getItem(PUBLISH_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        const age = Date.now() - (cached.timestamp || 0);
        const cachedRev = Number(cached.data?.meta?.revision || 0);
        const baseRev = Number(base?.meta?.revision || 0);
        if (age < PUBLISH_CACHE_TTL_MS && cachedRev > baseRev && cached.data) {
          base = cached.data;
        } else if (baseRev >= cachedRev || age >= PUBLISH_CACHE_TTL_MS) {
          localStorage.removeItem(PUBLISH_CACHE_KEY);
        }
      }
    } catch {
      /* ignore cache errors */
    }
    return base;
  }

  let DATA = loadInitialData();
  if (!DATA || !DATA.profile) return;

  const DEFAULT_SECTIONS = [
    {
      id: "news",
      type: "news",
      eyebrow: "Updates",
      title: "Recent News",
      navLabel: "News",
      visible: true,
      showInNav: true,
    },
    {
      id: "publications",
      type: "publications",
      eyebrow: "Research",
      title: "Publications",
      navLabel: "Publications",
      visible: true,
      showInNav: true,
    },
    {
      id: "projects",
      type: "projects",
      eyebrow: "Selected Work",
      title: "Projects",
      navLabel: "Projects",
      visible: true,
      showInNav: true,
    },
    {
      id: "education",
      type: "education",
      eyebrow: "Curriculum Vitae",
      title: "Education",
      skillsTitle: "Technical Skills",
      showSkills: true,
      navLabel: "Education",
      visible: true,
      showInNav: true,
    },
  ];

  function ensureSections(data) {
    if (!Array.isArray(data.sections) || data.sections.length === 0) {
      data.sections = cloneData(DEFAULT_SECTIONS);
    }
    if (!Array.isArray(data.news)) data.news = [];
    if (!Array.isArray(data.publications)) data.publications = [];
    if (!Array.isArray(data.projects)) data.projects = [];
    if (!Array.isArray(data.education)) data.education = [];
    if (!Array.isArray(data.skills)) data.skills = [];
    return data.sections;
  }

  ensureSections(DATA);

  const prefersReducedMotion = () =>
    Boolean(
      window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );

  const supportsFinePointer = () =>
    Boolean(window.matchMedia && window.matchMedia("(pointer: fine)").matches);

  /* ------------------------------------------------------------------------
     Minimal Monochrome SF-Symbols-Style SVG Icons (1.65px stroke)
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
      (DATA.highlightAuthors || [DATA.profile.name]).map((n) =>
        n.trim().toLowerCase()
      )
    );
    return authors
      .map((name) => {
        const safe = escapeHtml(name);
        return highlights.has(name.trim().toLowerCase())
          ? `<strong>${safe}</strong>`
          : safe;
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
    }, 2600);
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
     Render Meta, Navigation & Dynamic Sections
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
      brand.textContent = DATA.profile.name || "Researcher";
    }
    const footerCopy = document.getElementById("footer-copy");
    if (footerCopy) {
      const year = new Date().getFullYear();
      footerCopy.textContent = `© ${year} ${DATA.profile.name || "Researcher"}. All rights reserved.`;
    }
    const footerUpdated = document.getElementById("footer-updated");
    if (footerUpdated && DATA.meta && DATA.meta.lastUpdated) {
      footerUpdated.textContent = `Last updated ${DATA.meta.lastUpdated}`;
    }
  }

  function renderNav() {
    const navList = document.getElementById("nav-links");
    const mobileNav = document.getElementById("mobile-nav");
    const sections = ensureSections(DATA);
    const navSections = sections.filter(
      (s) => s.visible !== false && s.showInNav !== false
    );

    const items = [
      { href: "#about", label: "About", active: true },
      ...navSections.map((s) => ({
        href: `#${s.id}`,
        label: s.navLabel || s.title || s.id,
        active: false,
      })),
    ];

    if (navList) {
      navList.innerHTML = items
        .map(
          (item) =>
            `<li><a href="${escapeHtml(item.href)}"${item.active ? ' class="is-active"' : ""}>${escapeHtml(item.label)}</a></li>`
        )
        .join("");
    }
    if (mobileNav) {
      mobileNav.innerHTML = items
        .map(
          (item) =>
            `<a href="${escapeHtml(item.href)}"><span>${escapeHtml(item.label)}</span><span aria-hidden="true">›</span></a>`
        )
        .join("");
    }
  }

  function renderHero() {
    const el = document.getElementById("hero-container");
    if (!el) return;
    const p = DATA.profile;

    const interestItems = (p.interests || [])
      .map(
        (item, idx) =>
          `<li class="interest-chip" data-interest-idx="${idx}">${escapeHtml(item)}</li>`
      )
      .join("");

    const linkButtons = (p.links || [])
      .map((link, idx) => {
        const icon = link.iconImg
          ? `<img class="pill-icon-img" src="${escapeHtml(link.iconImg)}" alt="" aria-hidden="true">`
          : ICONS[link.icon] || ICONS.globe;
        const ext = isExternalUrl(link.url)
          ? ` target="_blank" rel="noopener noreferrer"`
          : "";
        const cls = link.primary ? "pill-btn is-primary" : "pill-btn";
        return `<a class="${cls}" data-link-idx="${idx}" href="${escapeHtml(link.url)}"${ext}>${icon}<span>${escapeHtml(link.label)}</span></a>`;
      })
      .join("");

    const affiliationHtml = Array.isArray(p.affiliation)
      ? p.affiliation.map(escapeHtml).join("<br>")
      : escapeHtml(p.affiliation || "");

    const emailBtn = p.email
      ? `<button type="button" class="pill-btn" id="copy-email-btn" data-email="${escapeHtml(p.email)}">${ICONS.mail}<span>Copy Email</span></button>`
      : "";

    const avatarPos = p.avatarPosition || "center 56%";

    el.innerHTML = `
      <div class="hero-grid">
        <div class="hero-copy">
          ${p.eyebrow ? `<p class="hero-eyebrow" data-hero-eyebrow>${escapeHtml(p.eyebrow)}</p>` : ""}
          <h1 class="hero-name">
            <span class="hero-name-main">${escapeHtml(p.name)}</span>
            ${p.nameSub ? `<span class="hero-name-sub">${escapeHtml(p.nameSub)}</span>` : ""}
          </h1>
          ${affiliationHtml ? `<p class="hero-affiliation">${affiliationHtml}</p>` : ""}
          ${p.bio ? `<p class="hero-bio">${p.bio}</p>` : ""}
          ${interestItems ? `<ul class="interest-list" aria-label="Research interests">${interestItems}</ul>` : `<ul class="interest-list" aria-label="Research interests"></ul>`}
          <div class="hero-links">
            ${emailBtn}
            ${linkButtons}
          </div>
        </div>
        <div class="hero-avatar-wrap">
          <div class="hero-avatar-frame glass-surface" data-tilt="3.2">
            <div class="hero-avatar-inner">
              <img src="${escapeHtml(p.avatar)}" alt="${escapeHtml(p.avatarAlt || p.name)}" width="224" height="224" style="object-position: ${escapeHtml(avatarPos)};">
            </div>
          </div>
          ${p.location ? `<span class="hero-location">${ICONS.pin}<span class="hero-location-text">${escapeHtml(p.location)}</span></span>` : ""}
        </div>
      </div>
    `;

    const copyBtn = document.getElementById("copy-email-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        if (
          document.documentElement.classList.contains("is-editing") &&
          !document.documentElement.classList.contains("is-studio-preview")
        ) {
          return;
        }
        copyToClipboard(copyBtn.dataset.email, `Copied ${copyBtn.dataset.email}`);
      });
    }
  }

  function renderNewsListHtml() {
    const items = DATA.news || [];
    if (items.length === 0) {
      return `<div class="inset-empty">No recent updates yet.</div>`;
    }
    return items
      .map((item, idx) => {
        const tagClass =
          item.tagType === "paper"
            ? "is-paper"
            : item.tagType === "award"
            ? "is-award"
            : item.tagType === "release"
            ? "is-release"
            : "";
        return `
          <div class="inset-row" data-news-idx="${idx}">
            <div class="inset-date">${escapeHtml(item.date)}</div>
            <div class="inset-content">
              ${item.tag ? `<span class="news-tag ${tagClass}">${escapeHtml(item.tag)}</span>` : ""}
              <span class="news-text">${item.text}</span>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function renderPublicationsListHtml() {
    const all = DATA.publications || [];
    if (all.length === 0) {
      return `<div class="empty-state">Publications coming soon.</div>`;
    }
    return all
      .map((pub, idx) => {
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
            `<button type="button" class="mini-btn" data-toggle-abstract="${escapeHtml(pub.id || `pub-${idx}`)}" aria-expanded="false" aria-controls="abs-${escapeHtml(pub.id || `pub-${idx}`)}"><span>Abstract</span>${ICONS.chevron}</button>`
          );
        }
        if (pub.bibtex) {
          actionBtns.push(
            `<button type="button" class="mini-btn" data-open-bibtex="${escapeHtml(pub.id || `pub-${idx}`)}">${ICONS.quote}<span>BibTeX</span></button>`
          );
        }
        const safeId = escapeHtml(pub.id || `pub-${idx}`);
        return `
          <article class="pub-card" data-pub-idx="${idx}">
            <div class="pub-card-main">
              <div class="pub-thumb">
                <img src="${escapeHtml(pub.thumbnail || "assets/paper-1.svg")}" alt="${escapeHtml(pub.title)} diagram" loading="lazy">
              </div>
              <div class="pub-body">
                <div class="pub-badges">
                  ${pub.venue ? `<span class="badge badge-conference">${escapeHtml(pub.venue)}</span>` : ""}
                  ${pub.award ? `<span class="badge badge-award">${escapeHtml(pub.award)}</span>` : ""}
                  ${pub.year ? `<span class="pub-year">${escapeHtml(pub.year)}</span>` : ""}
                </div>
                <h3 class="pub-title">${escapeHtml(pub.title)}</h3>
                <p class="pub-authors">${formatAuthors(pub.authors || [])}</p>
                ${pub.venueFull ? `<p class="pub-venue-line">${escapeHtml(pub.venueFull)}</p>` : ""}
                ${actionBtns.length ? `<div class="pub-actions">${actionBtns.join("")}</div>` : ""}
              </div>
            </div>
            ${
              pub.abstract
                ? `
              <div class="pub-abstract" id="abs-${safeId}" hidden>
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

  function renderProjectMedia(media, title, className) {
    if (!media || !media.src) return "";
    if (media.type === "video") {
      const posterAttr = media.poster
        ? ` poster="${escapeHtml(media.poster)}"`
        : "";
      return `
        <div class="${className}">
          <video src="${escapeHtml(media.src)}"${posterAttr} autoplay muted loop playsinline aria-label="${escapeHtml(media.alt || title)}"></video>
        </div>
      `;
    }
    return `
      <div class="${className}">
        <img src="${escapeHtml(media.src)}" alt="${escapeHtml(media.alt || title)}" loading="lazy" />
      </div>
    `;
  }

  function renderProjectsGridHtml() {
    const projects = DATA.projects || [];
    if (projects.length === 0) {
      return `<div class="empty-state">Projects coming soon.</div>`;
    }
    return projects
      .map((proj, index) => {
        const mediaHtml = renderProjectMedia(proj.media, proj.title, "bento-media");
        const metaParts = [];
        if (proj.period) metaParts.push(escapeHtml(proj.period));
        if (proj.role) metaParts.push(escapeHtml(proj.role));
        const metaHtml = metaParts.length
          ? `<p class="bento-meta">${metaParts.join(" · ")}</p>`
          : "";
        const highlights = Array.isArray(proj.highlights) ? proj.highlights : [];
        const highlightsHtml = highlights.length
          ? `<ul class="bento-highlights">${highlights
              .map((h) => `<li>${escapeHtml(h)}</li>`)
              .join("")}</ul>`
          : "";
        const tags = (proj.tags || [])
          .map((t) => `<span class="bento-tag">${escapeHtml(t)}</span>`)
          .join("");
        const hasModalDetails = Boolean(
          proj.details || (proj.media && proj.media.src) || highlights.length
        );
        const detailBtn = hasModalDetails
          ? `<button type="button" class="bento-detail-btn" data-open-project="${index}"><span>Details</span>${ICONS.arrowUpRight}</button>`
          : "";
        const links = (proj.links || [])
          .map((l) => {
            const ext = isExternalUrl(l.url)
              ? ` target="_blank" rel="noopener noreferrer"`
              : "";
            return `<a class="bento-link" href="${escapeHtml(l.url)}"${ext}><span>${escapeHtml(l.label)}</span>${ICONS.arrowUpRight}</a>`;
          })
          .join("");
        const footerItems = `${detailBtn}${links}`;
        const repoBtn = proj.repoUrl
          ? `<a class="bento-repo-btn" href="${escapeHtml(proj.repoUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(proj.title)} GitHub repository (opens in new tab)">${ICONS.github}<span>${escapeHtml(proj.repoLabel || "GitHub")}</span><span class="ext-arrow">${ICONS.arrowUpRight}</span></a>`
          : "";
        return `
          <article class="bento-card${proj.featured ? " is-featured" : ""}" data-project-idx="${index}">
            <div>
              <div class="bento-top">
                <span class="bento-eyebrow">${escapeHtml(proj.eyebrow || "Project")}</span>
                ${repoBtn || (proj.metric ? `<span class="bento-metric">${escapeHtml(proj.metric)}</span>` : "")}
              </div>
              ${mediaHtml}
              <h3 class="bento-title">${escapeHtml(proj.title)}</h3>
              ${metaHtml}
              <p class="bento-desc">${escapeHtml(proj.description)}</p>
              ${highlightsHtml}
              ${tags ? `<div class="bento-tags">${tags}</div>` : ""}
            </div>
            ${footerItems ? `<div class="bento-footer">${footerItems}</div>` : ""}
          </article>
        `;
      })
      .join("");
  }

  function renderEducationListHtml() {
    const items = DATA.education || [];
    if (items.length === 0) {
      return `<div class="inset-empty">No education entries yet.</div>`;
    }
    return items
      .map((item, idx) => {
        const textHtml = `
          <div class="edu-text">
            <div class="inset-content-title">${escapeHtml(item.title)}</div>
            ${item.sub ? `<div class="inset-content-sub">${escapeHtml(item.sub)}</div>` : ""}
            ${item.detail ? `<div class="inset-content-detail">${escapeHtml(item.detail)}</div>` : ""}
          </div>
        `;
        const contentHtml = item.logo
          ? `<div class="edu-item-main">
              <div class="edu-logo-badge" data-edu-logo-idx="${idx}">
                <img src="${escapeHtml(item.logo)}" alt="${escapeHtml(item.logoAlt || "Institution logo")}" width="42" height="42">
              </div>
              ${textHtml}
            </div>`
          : textHtml;
        return `
          <div class="inset-row" data-edu-idx="${idx}">
            <div class="inset-date">${escapeHtml(item.period)}</div>
            <div class="inset-content">${contentHtml}</div>
          </div>
        `;
      })
      .join("");
  }

  function renderSkillsHtml() {
    const skills = DATA.skills || [];
    const chips = skills
      .map(
        (item, idx) =>
          `<span class="skill-chip" data-skill-idx="${idx}">${escapeHtml(item)}</span>`
      )
      .join("");
    return `<div class="skills-flat">${chips}</div>`;
  }

  function renderCustomListHtml(sec) {
    const items = Array.isArray(sec.items) ? sec.items : [];
    if (items.length === 0) {
      return `<div class="inset-empty">No items yet.</div>`;
    }
    return items
      .map(
        (item, idx) => `
          <div class="inset-row" data-custom-item-idx="${idx}">
            <div class="inset-date">${escapeHtml(item.period || "")}</div>
            <div class="inset-content">
              <div class="inset-content-title">${escapeHtml(item.title || "")}</div>
              ${item.sub ? `<div class="inset-content-sub">${escapeHtml(item.sub)}</div>` : ""}
              ${item.detail ? `<div class="inset-content-detail">${escapeHtml(item.detail)}</div>` : ""}
            </div>
          </div>
        `
      )
      .join("");
  }

  function renderCustomCardsHtml(sec) {
    const items = Array.isArray(sec.items) ? sec.items : [];
    if (items.length === 0) {
      return `<div class="empty-state">No cards yet.</div>`;
    }
    return items
      .map((item, idx) => {
        const linkHtml = item.url
          ? `<div class="bento-footer"><a class="bento-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer"><span>${escapeHtml(item.linkLabel || "Open")}</span>${ICONS.arrowUpRight}</a></div>`
          : "";
        return `
          <article class="bento-card${item.featured ? " is-featured" : ""}" data-custom-card-idx="${idx}">
            <div>
              <div class="bento-top">
                <span class="bento-eyebrow">${escapeHtml(item.eyebrow || "")}</span>
                ${item.metric ? `<span class="bento-metric">${escapeHtml(item.metric)}</span>` : ""}
              </div>
              <h3 class="bento-title">${escapeHtml(item.title || "")}</h3>
              ${item.description ? `<p class="bento-desc">${escapeHtml(item.description)}</p>` : ""}
            </div>
            ${linkHtml}
          </article>
        `;
      })
      .join("");
  }

  function renderSections() {
    const container = document.getElementById("sections-container");
    if (!container) return;
    const isEditing = document.documentElement.classList.contains("is-editing");
    const sections = ensureSections(DATA);

    container.innerHTML = sections
      .map((sec) => {
        if (sec.visible === false && !isEditing) return "";
        const hiddenClass = sec.visible === false ? " is-section-hidden" : "";
        const eyebrowHtml = sec.eyebrow
          ? `<p class="section-eyebrow">${escapeHtml(sec.eyebrow)}</p>`
          : "";
        const headingId = `${escapeHtml(sec.id)}-heading`;
        let metaHtml = "";
        let bodyHtml = "";

        if (sec.type === "news") {
          bodyHtml = `<div class="inset-group" id="news-list">${renderNewsListHtml()}</div>`;
        } else if (sec.type === "publications") {
          const pubCount = (DATA.publications || []).length;
          metaHtml = `<span class="section-meta" id="pub-count">${pubCount > 0 ? `${pubCount} publications` : ""}</span>`;
          bodyHtml = `<div class="pub-list" id="pub-list">${renderPublicationsListHtml()}</div>`;
        } else if (sec.type === "projects") {
          bodyHtml = `<div class="bento-grid" id="projects-grid">${renderProjectsGridHtml()}</div>`;
        } else if (sec.type === "education") {
          const showSkills = sec.showSkills !== false;
          const skillsHtml = showSkills || isEditing
            ? `<div class="edu-skills-block${showSkills ? "" : " is-skills-hidden"}">
                <h3 class="edu-sub-title" id="skills-heading">${escapeHtml(sec.skillsTitle || "Technical Skills")}</h3>
                <div class="inset-group" id="skills-list">${renderSkillsHtml()}</div>
              </div>`
            : "";
          bodyHtml = `<div class="inset-group" id="education-list">${renderEducationListHtml()}</div>${skillsHtml}`;
        } else if (sec.type === "custom-list") {
          bodyHtml = `<div class="inset-group">${renderCustomListHtml(sec)}</div>`;
        } else if (sec.type === "custom-cards") {
          bodyHtml = `<div class="bento-grid">${renderCustomCardsHtml(sec)}</div>`;
        } else if (sec.type === "custom-text") {
          bodyHtml = `<div class="inset-group"><div class="custom-text-body">${sec.body || ""}</div></div>`;
        }

        return `
          <section class="section reveal is-visible${hiddenClass}" id="${escapeHtml(sec.id)}" data-section-id="${escapeHtml(sec.id)}" data-section-type="${escapeHtml(sec.type)}" aria-labelledby="${headingId}">
            <div class="container">
              <div class="section-header">
                <div>
                  ${eyebrowHtml}
                  <h2 class="section-title" id="${headingId}">${escapeHtml(sec.title || "")}</h2>
                </div>
                ${metaHtml}
              </div>
              ${bodyHtml}
            </div>
          </section>
        `;
      })
      .join("");
  }

  /* ------------------------------------------------------------------------
     Delegated Section Interactions (Abstract, BibTeX, Project Details)
     ------------------------------------------------------------------------ */
  function initDelegatedInteractions() {
    const container = document.getElementById("sections-container");
    if (!container) return;

    container.addEventListener("click", (e) => {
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
        const key = bibBtn.dataset.openBibtex;
        const pub = (DATA.publications || []).find(
          (item, i) => (item.id || `pub-${i}`) === key
        );
        if (pub) openBibtexModal(pub);
        return;
      }

      const projBtn = e.target.closest("[data-open-project]");
      if (projBtn) {
        const idx = Number(projBtn.dataset.openProject);
        const proj = (DATA.projects || [])[idx];
        if (proj) openProjectModal(proj);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Liquid Glass Project Detail Modal
     ------------------------------------------------------------------------ */
  let lastProjectFocusedEl = null;

  function openProjectModal(proj) {
    const backdrop = document.getElementById("project-modal");
    const titleEl = document.getElementById("project-modal-title");
    const bodyEl = document.getElementById("project-modal-body");
    const footerEl = document.getElementById("project-modal-footer");
    const closeBtn = document.getElementById("project-modal-close");
    if (!backdrop || !titleEl || !bodyEl || !footerEl) return;

    lastProjectFocusedEl = document.activeElement;
    titleEl.textContent = proj.title || "Project Details";

    const mediaHtml = renderProjectMedia(
      proj.media,
      proj.title,
      "project-modal-media"
    );
    const metaParts = [];
    if (proj.period) metaParts.push(escapeHtml(proj.period));
    if (proj.role) metaParts.push(escapeHtml(proj.role));
    const metaHtml = metaParts.length
      ? `<p class="project-modal-meta">${metaParts.join(" · ")}</p>`
      : "";
    const descHtml = proj.details || proj.description
      ? `<p class="project-modal-desc">${escapeHtml(proj.details || proj.description)}</p>`
      : "";
    const highlights = Array.isArray(proj.highlights) ? proj.highlights : [];
    const highlightsHtml = highlights.length
      ? `<ul class="project-modal-highlights">${highlights
          .map((h) => `<li>${escapeHtml(h)}</li>`)
          .join("")}</ul>`
      : "";
    const tagsHtml = (proj.tags || []).length
      ? `<div class="bento-tags">${proj.tags
          .map((t) => `<span class="bento-tag">${escapeHtml(t)}</span>`)
          .join("")}</div>`
      : "";

    bodyEl.innerHTML = `${mediaHtml}${metaHtml}${descHtml}${highlightsHtml}${tagsHtml}`;

    const actionLinks = [];
    if (proj.repoUrl) {
      actionLinks.push(
        `<a class="pill-btn is-primary" href="${escapeHtml(proj.repoUrl)}" target="_blank" rel="noopener noreferrer">${ICONS.github}<span>${escapeHtml(proj.repoLabel || "GitHub")}</span></a>`
      );
    }
    (proj.links || []).forEach((l) => {
      const ext = isExternalUrl(l.url)
        ? ` target="_blank" rel="noopener noreferrer"`
        : "";
      actionLinks.push(
        `<a class="pill-btn" href="${escapeHtml(l.url)}"${ext}><span>${escapeHtml(l.label)}</span>${ICONS.arrowUpRight}</a>`
      );
    });
    footerEl.innerHTML = `<button type="button" class="pill-btn" id="project-modal-dismiss">Close</button>${actionLinks.join("")}`;

    const dismissBtn = document.getElementById("project-modal-dismiss");
    if (dismissBtn) dismissBtn.addEventListener("click", closeProjectModal);

    backdrop.hidden = false;
    requestAnimationFrame(() => {
      backdrop.classList.add("is-open");
      if (closeBtn) closeBtn.focus();
    });
    document.body.style.overflow = "hidden";
  }

  function closeProjectModal() {
    const backdrop = document.getElementById("project-modal");
    if (!backdrop || backdrop.hidden) return;
    backdrop.classList.remove("is-open");
    document.body.style.overflow = "";
    window.setTimeout(() => {
      if (!backdrop.classList.contains("is-open")) {
        backdrop.hidden = true;
      }
    }, 240);
    if (
      lastProjectFocusedEl &&
      typeof lastProjectFocusedEl.focus === "function"
    ) {
      lastProjectFocusedEl.focus();
    }
  }

  function initProjectModal() {
    const backdrop = document.getElementById("project-modal");
    const closeBtn = document.getElementById("project-modal-close");
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeProjectModal();
      });
    }
    if (closeBtn) closeBtn.addEventListener("click", closeProjectModal);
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
        closeProjectModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Interactive iOS 26 Liquid Glass Physics
     ------------------------------------------------------------------------ */
  let moveNavLensTo = () => {};

  function bindNavLensLinks() {
    const list = document.getElementById("nav-links");
    const lens = document.getElementById("nav-lens");
    if (!list || !lens) return;
    const links = Array.from(list.querySelectorAll("a"));
    const getActive = () => list.querySelector("a.is-active") || links[0];

    links.forEach((link) => {
      link.addEventListener("pointerenter", () => moveNavLensTo(link));
      link.addEventListener("focus", () => moveNavLensTo(link));
    });
    requestAnimationFrame(() => moveNavLensTo(getActive()));
    window.setTimeout(() => moveNavLensTo(getActive()), 180);
  }

  function initLiquidNavLens() {
    const list = document.getElementById("nav-links");
    const lens = document.getElementById("nav-lens");
    if (!list || !lens) return;

    moveNavLensTo = (target) => {
      if (!target) return;
      const track = lens.parentElement;
      if (!track) return;
      const trackRect = track.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      if (targetRect.width === 0) return;
      const x = targetRect.left - trackRect.left;
      lens.style.width = `${targetRect.width}px`;
      lens.style.transform = `translateX(${x}px)`;
      lens.classList.add("is-ready");
    };

    list.addEventListener("pointerleave", () => {
      const active =
        list.querySelector("a.is-active") || list.querySelector("a");
      moveNavLensTo(active);
    });
    window.addEventListener("resize", () => {
      const active =
        list.querySelector("a.is-active") || list.querySelector("a");
      moveNavLensTo(active);
    });

    bindNavLensLinks();
  }

  function bindGlassSurface(el) {
    if (!el || el.dataset.glassBound === "1") return;
    el.dataset.glassBound = "1";
    const tiltMax = parseFloat(el.dataset.tilt || "0");
    let rafId = 0;

    el.addEventListener("pointermove", (e) => {
      if (document.documentElement.classList.contains("is-editing")) return;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        el.style.setProperty("--mx", `${(px * 100).toFixed(2)}%`);
        el.style.setProperty("--my", `${(py * 100).toFixed(2)}%`);
        el.style.setProperty("--glow-opacity", "1");

        if (tiltMax > 0) {
          const rx = (0.5 - py) * tiltMax * 2;
          const ry = (px - 0.5) * tiltMax * 2;
          el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
        }
      });
    });

    el.addEventListener("pointerleave", () => {
      if (rafId) cancelAnimationFrame(rafId);
      el.style.setProperty("--glow-opacity", "0");
      if (tiltMax > 0) el.style.transform = "";
    });
  }

  function initLiquidGlassInteractions() {
    const reduced = prefersReducedMotion();
    const fine = supportsFinePointer();

    if (!reduced && fine) {
      document.querySelectorAll(".glass-surface").forEach(bindGlassSurface);
      document.querySelectorAll(".icon-btn").forEach((btn) => {
        btn.addEventListener("pointermove", (e) => {
          const rect = btn.getBoundingClientRect();
          const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.14;
          const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
          btn.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
        });
        btn.addEventListener("pointerleave", () => {
          btn.style.transform = "";
        });
      });
    }

    if (!reduced) {
      document.addEventListener("pointerdown", (e) => {
        const target = e.target.closest(
          ".pill-btn, .icon-btn, .mini-btn, .interest-chip"
        );
        if (!target) return;
        const rect = target.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height) * 1.15;
        const ripple = document.createElement("span");
        ripple.className = "liquid-ripple";
        ripple.style.width = `${size}px`;
        ripple.style.height = `${size}px`;
        ripple.style.left = `${e.clientX - rect.left}px`;
        ripple.style.top = `${e.clientY - rect.top}px`;
        target.appendChild(ripple);
        window.setTimeout(() => ripple.remove(), 660);
      });
    }
  }

  function initScrollChrome() {
    const header = document.getElementById("site-header");
    const topBtn = document.getElementById("scroll-top-btn");
    const ring = document.getElementById("scroll-ring-fill");
    const circumference = 2 * Math.PI * 20;

    const update = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;

      if (header) header.classList.toggle("is-scrolled", y > 24);
      if (topBtn) topBtn.classList.toggle("is-visible", y > 220);
      if (ring) {
        ring.style.strokeDashoffset = String(
          (circumference * (1 - progress)).toFixed(2)
        );
      }
    };

    if (topBtn) {
      topBtn.addEventListener("click", () => {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion() ? "auto" : "smooth",
        });
      });
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ------------------------------------------------------------------------
     Scroll Reveal & Sticky Navbar Scroll-Spy
     ------------------------------------------------------------------------ */
  let spyObserver = null;

  function initObservers(skipRevealAnimation) {
    const reveals = document.querySelectorAll(".reveal");
    if (
      skipRevealAnimation ||
      prefersReducedMotion() ||
      !("IntersectionObserver" in window)
    ) {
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

    if (spyObserver) {
      spyObserver.disconnect();
      spyObserver = null;
    }

    const navLinks = Array.from(
      document.querySelectorAll(".nav-links a[href^='#']")
    );
    const sections = navLinks
      .map((a) => document.querySelector(a.getAttribute("href")))
      .filter(Boolean);

    if (sections.length && "IntersectionObserver" in window) {
      spyObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = `#${entry.target.id}`;
              navLinks.forEach((a) => {
                const active = a.getAttribute("href") === id;
                a.classList.toggle("is-active", active);
                if (active) moveNavLensTo(a);
              });
            }
          });
        },
        { rootMargin: "-22% 0px -58% 0px", threshold: 0 }
      );
      sections.forEach((s) => spyObserver.observe(s));
    }
  }

  /* ------------------------------------------------------------------------
     Full Re-render & Public API for Visual Studio Editor
     ------------------------------------------------------------------------ */
  function renderAll(options) {
    const skipReveal = Boolean(options && options.skipReveal);
    ensureSections(DATA);
    renderMetaAndChrome();
    renderNav();
    renderHero();
    renderSections();
    bindNavLensLinks();
    if (!prefersReducedMotion() && supportsFinePointer()) {
      document.querySelectorAll(".glass-surface").forEach(bindGlassSurface);
    }
    initObservers(skipReveal);
  }

  window.SITE_APP = {
    getData: () => DATA,
    setData: (next) => {
      DATA = next;
      ensureSections(DATA);
    },
    getDefaultSections: () => cloneData(DEFAULT_SECTIONS),
    renderAll,
    refreshNavLens: () => {
      const list = document.getElementById("nav-links");
      if (!list) return;
      const active =
        list.querySelector("a.is-active") || list.querySelector("a");
      moveNavLensTo(active);
    },
    showToast,
    escapeHtml,
    ICONS,
    PUBLISH_CACHE_KEY,
    openStudio: () => loadVisualStudio(),
  };

  /* ------------------------------------------------------------------------
     Lazy-Loader for Google Sites–Style Visual Studio Editor
     ------------------------------------------------------------------------ */
  let studioLoading = false;

  function loadVisualStudio() {
    if (window.VISUAL_STUDIO) {
      window.VISUAL_STUDIO.enter();
      return;
    }
    if (studioLoading) return;
    studioLoading = true;

    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "styles/editor.css";
    document.head.appendChild(css);

    const script = document.createElement("script");
    script.src = "scripts/editor.js";
    script.onload = () => {
      studioLoading = false;
      if (window.VISUAL_STUDIO) window.VISUAL_STUDIO.enter();
    };
    script.onerror = () => {
      studioLoading = false;
      showToast("Failed to load visual editor.");
    };
    document.body.appendChild(script);
  }

  function initStudioTriggers() {
    const btn = document.getElementById("enter-studio-btn");
    if (btn) btn.addEventListener("click", loadVisualStudio);

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "e") {
        e.preventDefault();
        loadVisualStudio();
      }
    });

    const params = new URLSearchParams(window.location.search);
    if (params.has("edit") || window.location.hash === "#edit") {
      loadVisualStudio();
    }
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    renderMetaAndChrome();
    initThemeToggle();
    renderNav();
    renderHero();
    renderSections();
    initDelegatedInteractions();
    initProjectModal();
    initModal();
    initMobileNav();
    initLiquidNavLens();
    initLiquidGlassInteractions();
    initScrollChrome();
    initObservers(false);
    initStudioTriggers();
  });
})();
