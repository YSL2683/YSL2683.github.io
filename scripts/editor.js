/* ==========================================================================
   Visual Studio — Google Sites–style In-Browser Editor
   Inline contenteditable, image/video upload, section manager, Undo/Redo,
   Download profile.js, and atomic 1-click GitHub REST API publishing.
   ========================================================================== */

(function () {
  "use strict";

  const APP = window.SITE_APP;
  if (!APP) return;

  const DRAFT_KEY = "researcher-studio-draft";
  const GH_CONFIG_KEY = "researcher-gh-config";
  const GH_PAT_KEY = "researcher-gh-pat";
  const MAX_HISTORY = 40;

  const DEFAULT_GH_CONFIG = {
    owner: "YSL2683",
    repo: "YSL2683.github.io",
    branch: "main",
  };

  /* ------------------------------------------------------------------------
     Editor State
     ------------------------------------------------------------------------ */
  let isActive = false;
  let isPreview = false;
  let isDirty = false;
  let isPublishing = false;
  let sessionVerified = false;
  let history = [];
  let historyIndex = -1;
  // Map of repo-relative path -> { base64, mimeType, objectUrl }
  const pendingUploads = new Map();

  let barEl = null;
  let popoverEl = null;
  let modalEl = null;
  let rteEl = null;
  let activePopover = null;
  let activeRteTarget = null;

  /* ------------------------------------------------------------------------
     Utilities
     ------------------------------------------------------------------------ */
  const esc = APP.escapeHtml;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function sanitizePlain(str) {
    return String(str ?? "").replace(/\r/g, "").trim();
  }

  function sanitizeRichHtml(html) {
    const tmp = document.createElement("div");
    tmp.innerHTML = String(html ?? "");
    const allowedTags = new Set(["STRONG", "B", "EM", "I", "A", "BR"]);

    function walk(node) {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) return;
        if (child.nodeType !== Node.ELEMENT_NODE) {
          child.remove();
          return;
        }
        const tag = child.tagName;
        if (!allowedTags.has(tag)) {
          walk(child);
          const frag = document.createDocumentFragment();
          while (child.firstChild) frag.appendChild(child.firstChild);
          child.replaceWith(frag);
          return;
        }
        if (tag === "B") {
          const strong = document.createElement("strong");
          strong.innerHTML = child.innerHTML;
          walk(strong);
          child.replaceWith(strong);
          return;
        }
        if (tag === "I") {
          const em = document.createElement("em");
          em.innerHTML = child.innerHTML;
          walk(em);
          child.replaceWith(em);
          return;
        }
        if (tag === "A") {
          const href = child.getAttribute("href") || "";
          const safe = /^(https?:\/\/|mailto:|#)/i.test(href.trim())
            ? href.trim()
            : "#";
          Array.from(child.attributes).forEach((attr) =>
            child.removeAttribute(attr.name)
          );
          child.setAttribute("href", safe);
          if (/^https?:\/\//i.test(safe)) {
            child.setAttribute("target", "_blank");
            child.setAttribute("rel", "noopener noreferrer");
          }
        } else {
          Array.from(child.attributes).forEach((attr) =>
            child.removeAttribute(attr.name)
          );
        }
        walk(child);
      });
    }

    walk(tmp);
    return tmp.innerHTML.trim();
  }

  function slugify(str) {
    return (
      String(str || "section")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 28) || "section"
    );
  }

  function formatYearMonth(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    return `${y}.${m}`;
  }

  function formatDateTime(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return `${y}.${m}.${d} ${hh}:${mm}`;
  }

  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function arrayBufferToBase64(buf) {
    const bytes = new Uint8Array(buf);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function getGhConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(GH_CONFIG_KEY) || "{}");
      return { ...DEFAULT_GH_CONFIG, ...saved };
    } catch {
      return { ...DEFAULT_GH_CONFIG };
    }
  }

  function getGhPat() {
    try {
      return localStorage.getItem(GH_PAT_KEY) || "";
    } catch {
      return "";
    }
  }

  /* ------------------------------------------------------------------------
     History (Undo/Redo) & Draft Persistence
     ------------------------------------------------------------------------ */
  function saveDraft() {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(APP.getData()));
    } catch {
      /* ignore quota errors */
    }
  }

  function clearDraft() {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
  }

  function pushHistory(markDirty = true) {
    const snap = clone(APP.getData());
    if (historyIndex < history.length - 1) {
      history = history.slice(0, historyIndex + 1);
    }
    history.push(snap);
    if (history.length > MAX_HISTORY) history.shift();
    historyIndex = history.length - 1;
    if (markDirty) {
      isDirty = true;
      saveDraft();
    }
    updateStudioBarState();
  }

  function undo() {
    if (historyIndex <= 0) return;
    historyIndex -= 1;
    APP.setData(clone(history[historyIndex]));
    isDirty = historyIndex > 0;
    saveDraft();
    refreshEditableView();
    APP.showToast("Undid change");
  }

  function redo() {
    if (historyIndex >= history.length - 1) return;
    historyIndex += 1;
    APP.setData(clone(history[historyIndex]));
    isDirty = true;
    saveDraft();
    refreshEditableView();
    APP.showToast("Redid change");
  }

  function commitMutation(rerender = true) {
    pushHistory(true);
    if (rerender) {
      refreshEditableView();
    } else {
      updateStudioBarState();
    }
  }

  /* ------------------------------------------------------------------------
     File Upload & Client-Side Optimization
     ------------------------------------------------------------------------ */
  async function readAndStageFile(file, prefix = "media") {
    const extRaw = (file.name.split(".").pop() || "bin").toLowerCase();
    const ext = extRaw.replace(/[^a-z0-9]/g, "") || "bin";
    const safePrefix = slugify(prefix);
    const filename = `${safePrefix}-${Date.now()}.${ext}`;
    const isStaticImage =
      ["jpg", "jpeg", "webp"].includes(ext) && file.size > 350 * 1024;

    let finalBlob = file;
    let finalExt = ext;
    let finalMime = file.type || "application/octet-stream";

    if (isStaticImage) {
      try {
        finalBlob = await downscaleImage(file, 1400, 0.86);
        finalExt = "jpg";
        finalMime = "image/jpeg";
      } catch {
        finalBlob = file;
      }
    }

    if (finalBlob.size > 18 * 1024 * 1024) {
      throw new Error("File is too large for GitHub Pages (max ~18 MB).");
    }

    const repoPath = `assets/uploads/${safePrefix}-${Date.now()}.${finalExt}`;
    const buf = await finalBlob.arrayBuffer();
    const base64 = arrayBufferToBase64(buf);
    const objectUrl = URL.createObjectURL(finalBlob);

    pendingUploads.set(repoPath, { base64, mimeType: finalMime, objectUrl });
    isDirty = true;
    updateStudioBarState();
    return { repoPath, previewUrl: objectUrl, mimeType: finalMime };
  }

  function downscaleImage(file, maxSide, quality) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        let { width, height } = img;
        if (width <= maxSide && height <= maxSide) {
          resolve(file);
          return;
        }
        const ratio = Math.min(maxSide / width, maxSide / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error("Canvas failed"))),
          "image/jpeg",
          quality
        );
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Image decode failed"));
      };
      img.src = url;
    });
  }

  function resolvePreviewSrc(path) {
    if (!path) return "";
    const staged = pendingUploads.get(path);
    return staged ? staged.objectUrl : path;
  }

  function patchPendingMediaPreviews() {
    if (pendingUploads.size === 0) return;
    document.querySelectorAll("img[src], video[src]").forEach((el) => {
      const raw = el.getAttribute("src");
      const staged = pendingUploads.get(raw);
      if (staged) el.setAttribute("src", staged.objectUrl);
    });
  }

  /* ------------------------------------------------------------------------
     Serialize Clean `data/profile.js`
     ------------------------------------------------------------------------ */
  function serializeProfileJs(data) {
    const clean = clone(data);
    const header = `/* ==========================================================================\n   Researcher Page Data — Managed via Visual Studio or edited directly.\n   Loaded via window.SITE_DATA so it works on GitHub Pages and local file://.\n   ========================================================================== */\n\nwindow.SITE_DATA = `;
    return `${header}${JSON.stringify(clean, null, 2)};\n`;
  }

  function downloadProfileJs() {
    const data = clone(APP.getData());
    data.meta = data.meta || {};
    data.meta.lastUpdated = formatDateTime(new Date());
    const content = serializeProfileJs(data);
    const blob = new Blob([content], { type: "text/javascript;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "profile.js";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    APP.showToast("Downloaded profile.js");
  }

  function importProfileFile() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".js,.json";
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        let text = await file.text();
        text = text.trim();
        let parsed = null;
        if (text.startsWith("{")) {
          parsed = JSON.parse(text);
        } else {
          const idx = text.indexOf("window.SITE_DATA");
          if (idx === -1) throw new Error("window.SITE_DATA not found");
          const eq = text.indexOf("=", idx);
          let jsonPart = text.slice(eq + 1).trim();
          if (jsonPart.endsWith(";")) jsonPart = jsonPart.slice(0, -1);
          parsed = new Function(`return (${jsonPart});`)();
        }
        if (!parsed || !parsed.profile) {
          throw new Error("Invalid site data structure");
        }
        APP.setData(parsed);
        commitMutation(true);
        APP.showToast("Imported site data");
      } catch (err) {
        APP.showToast(`Import failed: ${err.message}`);
      }
    });
    input.click();
  }

  /* ------------------------------------------------------------------------
     GitHub Atomic Publish (Git Data REST API)
     ------------------------------------------------------------------------ */
  async function ghRequest(path, options, pat) {
    const res = await fetch(`https://api.github.com${path}`, {
      ...options,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${pat}`,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(options && options.headers ? options.headers : {}),
      },
    });
    const text = await res.text();
    let json = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = {};
    }
    if (!res.ok) {
      throw new Error(json.message || `GitHub API error (${res.status})`);
    }
    return json;
  }

  async function publishToGitHub() {
    const pat = getGhPat();
    if (!pat) {
      openGitHubModal(true);
      return;
    }
    if (isPublishing) return;

    const cfg = getGhConfig();
    const repoPath = `/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`;

    isPublishing = true;
    updateStudioBarState();

    try {
      const nextData = clone(APP.getData());
      nextData.meta = nextData.meta || {};
      nextData.meta.lastUpdated = formatDateTime(new Date());
      nextData.meta.revision = Date.now();
      const profileJs = serializeProfileJs(nextData);

      // 1. Get latest commit ref
      const ref = await ghRequest(
        `${repoPath}/git/ref/heads/${encodeURIComponent(cfg.branch)}`,
        { method: "GET" },
        pat
      );
      const latestCommitSha = ref.object.sha;

      const latestCommit = await ghRequest(
        `${repoPath}/git/commits/${latestCommitSha}`,
        { method: "GET" },
        pat
      );
      const baseTreeSha = latestCommit.tree.sha;

      // 2. Upload blobs (data/profile.js + any pending assets)
      const treeEntries = [];
      for (const [assetPath, asset] of pendingUploads.entries()) {
        const blob = await ghRequest(
          `${repoPath}/git/blobs`,
          {
            method: "POST",
            body: JSON.stringify({ content: asset.base64, encoding: "base64" }),
          },
          pat
        );
        treeEntries.push({
          path: assetPath,
          mode: "100644",
          type: "blob",
          sha: blob.sha,
        });
      }

      const dataBlob = await ghRequest(
        `${repoPath}/git/blobs`,
        {
          method: "POST",
          body: JSON.stringify({
            content: utf8ToBase64(profileJs),
            encoding: "base64",
          }),
        },
        pat
      );
      treeEntries.push({
        path: "data/profile.js",
        mode: "100644",
        type: "blob",
        sha: dataBlob.sha,
      });

      // 3. Create tree & commit atomically
      const newTree = await ghRequest(
        `${repoPath}/git/trees`,
        {
          method: "POST",
          body: JSON.stringify({ base_tree: baseTreeSha, tree: treeEntries }),
        },
        pat
      );

      const newCommit = await ghRequest(
        `${repoPath}/git/commits`,
        {
          method: "POST",
          body: JSON.stringify({
            message: `Update site via Visual Studio (${nextData.meta.lastUpdated})`,
            tree: newTree.sha,
            parents: [latestCommitSha],
          }),
        },
        pat
      );

      // 4. Advance branch ref
      await ghRequest(
        `${repoPath}/git/refs/heads/${encodeURIComponent(cfg.branch)}`,
        {
          method: "PATCH",
          body: JSON.stringify({ sha: newCommit.sha, force: false }),
        },
        pat
      );

      APP.setData(nextData);
      window.SITE_DATA = clone(nextData);
      try {
        localStorage.setItem(
          APP.PUBLISH_CACHE_KEY,
          JSON.stringify({ timestamp: Date.now(), data: nextData })
        );
      } catch {
        /* ignore */
      }
      pendingUploads.clear();
      clearDraft();
      isDirty = false;
      history = [clone(nextData)];
      historyIndex = 0;
      refreshEditableView();
      APP.showToast("Published to GitHub! Live in ~1 min.");
    } catch (err) {
      APP.showToast(`Publish failed: ${err.message}`);
    } finally {
      isPublishing = false;
      updateStudioBarState();
    }
  }

  /* ------------------------------------------------------------------------
     Studio Top Bar UI
     ------------------------------------------------------------------------ */
  const STUDIO_ICONS = {
    undo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>`,
    redo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>`,
    plus: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`,
    layers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></svg>`,
    eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
    settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>`,
    file: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z"/><path d="M14 2v5h5"/></svg>`,
    edit: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    trash: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>`,
    up: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 15-6-6-6 6"/></svg>`,
    down: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`,
    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
    camera: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3.5"/></svg>`,
    width: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg>`,
  };

  function isLocalhost() {
    const h = window.location.hostname;
    return h === "127.0.0.1" || h === "localhost";
  }

  function stripEditParamFromUrl() {
    const url = new URL(window.location.href);
    if (url.searchParams.has("edit") || url.hash === "#edit") {
      url.searchParams.delete("edit");
      if (url.hash === "#edit") url.hash = "";
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, "", url.toString());
      }
    }
  }

  async function verifyWriteAccess(pat, cfg) {
    const info = await ghRequest(
      `/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}`,
      { method: "GET" },
      pat
    );
    if (!info || !info.permissions || info.permissions.push !== true) {
      throw new Error(
        `이 저장소(${cfg.owner}/${cfg.repo})에 대한 쓰기(Contents: Read and write) 권한이 없는 토큰입니다.`
      );
    }
    return info;
  }

  function lockAndSignOut() {
    try {
      localStorage.removeItem(GH_PAT_KEY);
    } catch {
      /* ignore */
    }
    clearDraft();
    pendingUploads.clear();
    sessionVerified = false;
    isDirty = false;
    if (window.SITE_DATA) {
      APP.setData(clone(window.SITE_DATA));
    }
    exit();
    APP.showToast("Signed out and locked Visual Studio");
  }

  function ensureModalContainer() {
    if (modalEl) return;
    modalEl = document.createElement("div");
    modalEl.className = "studio-modal-backdrop";
    modalEl.hidden = true;
    document.body.appendChild(modalEl);
    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) {
        closeModal();
        if (!isActive) stripEditParamFromUrl();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !isActive && modalEl && !modalEl.hidden) {
        closeModal();
        stripEditParamFromUrl();
      }
    });
  }

  function ensureStudioChrome() {
    ensureModalContainer();
    if (barEl) return;

    barEl = document.createElement("div");
    barEl.className = "studio-bar";
    barEl.innerHTML = `
      <div class="studio-bar-group">
        <span class="studio-brand">
          <span class="studio-dot" aria-hidden="true"></span>
          <span class="studio-brand-text">Visual Studio</span>
        </span>
        <span class="studio-status" id="studio-status">Synced</span>
        <button type="button" class="studio-btn is-icon" id="studio-undo" title="Undo (Cmd/Ctrl+Z)" aria-label="Undo">${STUDIO_ICONS.undo}</button>
        <button type="button" class="studio-btn is-icon" id="studio-redo" title="Redo (Cmd/Ctrl+Shift+Z)" aria-label="Redo">${STUDIO_ICONS.redo}</button>
      </div>
      <div class="studio-bar-group">
        <button type="button" class="studio-btn" id="studio-add-section">${STUDIO_ICONS.plus}<span class="studio-label-hide-sm">Add Section</span></button>
        <button type="button" class="studio-btn" id="studio-sections-btn">${STUDIO_ICONS.layers}<span class="studio-label-hide-sm">Sections</span></button>
        <button type="button" class="studio-btn" id="studio-preview-btn">${STUDIO_ICONS.eye}<span class="studio-label-hide-sm">Preview</span></button>
        <button type="button" class="studio-btn" id="studio-file-btn">${STUDIO_ICONS.file}<span class="studio-label-hide-sm">File</span></button>
        <button type="button" class="studio-btn" id="studio-gh-btn">${STUDIO_ICONS.settings}<span class="studio-label-hide-sm">GitHub</span></button>
        <button type="button" class="studio-btn is-primary" id="studio-publish-btn">Publish</button>
        <button type="button" class="studio-btn is-icon" id="studio-exit-btn" title="Exit editor" aria-label="Exit editor">${STUDIO_ICONS.close}</button>
      </div>
    `;
    document.body.appendChild(barEl);

    popoverEl = document.createElement("div");
    popoverEl.className = "studio-popover";
    popoverEl.hidden = true;
    document.body.appendChild(popoverEl);

    rteEl = document.createElement("div");
    rteEl.className = "studio-rte-bar";
    rteEl.hidden = true;
    rteEl.innerHTML = `
      <button type="button" data-rte="bold" title="Bold"><strong>B</strong></button>
      <button type="button" data-rte="italic" title="Italic"><em>I</em></button>
      <button type="button" data-rte="link" title="Add Link">Link</button>
      <button type="button" data-rte="unlink" title="Remove Link">Unlink</button>
    `;
    document.body.appendChild(rteEl);

    barEl.querySelector("#studio-undo").addEventListener("click", undo);
    barEl.querySelector("#studio-redo").addEventListener("click", redo);
    barEl
      .querySelector("#studio-add-section")
      .addEventListener("click", openAddSectionModal);
    barEl
      .querySelector("#studio-sections-btn")
      .addEventListener("click", () => togglePopover("sections"));
    barEl.querySelector("#studio-preview-btn").addEventListener("click", () => {
      isPreview = !isPreview;
      document.documentElement.classList.toggle("is-studio-preview", isPreview);
      closePopover();
      hideRteBar();
      updateStudioBarState();
    });
    barEl
      .querySelector("#studio-file-btn")
      .addEventListener("click", () => togglePopover("file"));
    barEl
      .querySelector("#studio-gh-btn")
      .addEventListener("click", () => openGitHubModal(false));
    barEl
      .querySelector("#studio-publish-btn")
      .addEventListener("click", publishToGitHub);
    barEl.querySelector("#studio-exit-btn").addEventListener("click", exit);

    rteEl.addEventListener("mousedown", (e) => {
      e.preventDefault();
      const btn = e.target.closest("[data-rte]");
      if (!btn || !activeRteTarget) return;
      const cmd = btn.dataset.rte;
      if (cmd === "bold") document.execCommand("bold");
      else if (cmd === "italic") document.execCommand("italic");
      else if (cmd === "unlink") document.execCommand("unlink");
      else if (cmd === "link") {
        const url = window.prompt("Enter link URL (https://...):", "https://");
        if (url && /^https?:\/\/|^mailto:|^#/i.test(url.trim())) {
          document.execCommand("createLink", false, url.trim());
        }
      }
      activeRteTarget.dispatchEvent(new Event("input", { bubbles: true }));
    });

    document.addEventListener("mousedown", (e) => {
      if (
        popoverEl &&
        !popoverEl.hidden &&
        !popoverEl.contains(e.target) &&
        !e.target.closest("#studio-sections-btn") &&
        !e.target.closest("#studio-file-btn")
      ) {
        closePopover();
      }
    });

    document.addEventListener("selectionchange", handleSelectionChange);

    document.addEventListener("keydown", (e) => {
      if (!isActive) return;
      if (e.key === "Escape") {
        if (!modalEl.hidden) closeModal();
        else if (!popoverEl.hidden) closePopover();
        return;
      }
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "z" &&
        !e.target.isContentEditable &&
        !["INPUT", "TEXTAREA"].includes(e.target.tagName)
      ) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    });
  }

  function updateStudioBarState() {
    if (!barEl) return;
    const statusEl = barEl.querySelector("#studio-status");
    const undoBtn = barEl.querySelector("#studio-undo");
    const redoBtn = barEl.querySelector("#studio-redo");
    const prevBtn = barEl.querySelector("#studio-preview-btn");
    const pubBtn = barEl.querySelector("#studio-publish-btn");

    if (statusEl) {
      statusEl.classList.remove("is-dirty", "is-synced");
      if (isPublishing) {
        statusEl.textContent = "Publishing…";
      } else if (isDirty || pendingUploads.size > 0) {
        const upNote =
          pendingUploads.size > 0 ? ` (+${pendingUploads.size} files)` : "";
        statusEl.textContent = `Draft saved locally${upNote}`;
        statusEl.classList.add("is-dirty");
      } else {
        statusEl.textContent = "Synced";
        statusEl.classList.add("is-synced");
      }
    }
    if (undoBtn) undoBtn.disabled = historyIndex <= 0;
    if (redoBtn) redoBtn.disabled = historyIndex >= history.length - 1;
    if (prevBtn) prevBtn.classList.toggle("is-active", isPreview);
    if (pubBtn) {
      pubBtn.disabled = isPublishing;
      pubBtn.textContent = isPublishing ? "Publishing…" : "Publish";
    }
  }

  /* ------------------------------------------------------------------------
     Floating Rich Text Selection Toolbar
     ------------------------------------------------------------------------ */
  function hideRteBar() {
    if (rteEl) rteEl.hidden = true;
    activeRteTarget = null;
  }

  function handleSelectionChange() {
    if (!isActive || isPreview || !rteEl) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      hideRteBar();
      return;
    }
    const node = sel.anchorNode;
    const el = node && (node.nodeType === 1 ? node : node.parentElement);
    const rteHost = el && el.closest('[data-editable-type="rich"]');
    if (!rteHost) {
      hideRteBar();
      return;
    }
    activeRteTarget = rteHost;
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    rteEl.hidden = false;
    const top = Math.max(62, rect.top - 44);
    const left = Math.min(
      window.innerWidth - 190,
      Math.max(12, rect.left + rect.width / 2 - 88)
    );
    rteEl.style.top = `${top}px`;
    rteEl.style.left = `${left}px`;
  }

  /* ------------------------------------------------------------------------
     Popovers (Sections Manager & File Export/Import)
     ------------------------------------------------------------------------ */
  function closePopover() {
    if (popoverEl) popoverEl.hidden = true;
    activePopover = null;
  }

  function togglePopover(name) {
    if (!popoverEl) return;
    if (!popoverEl.hidden && activePopover === name) {
      closePopover();
      return;
    }
    activePopover = name;
    popoverEl.hidden = false;

    if (name === "file") {
      popoverEl.innerHTML = `
        <p class="studio-popover-title">File & Draft</p>
        <button type="button" class="studio-menu-item" id="st-download-js"><span>Download data/profile.js</span><span>↓</span></button>
        <button type="button" class="studio-menu-item" id="st-import-js"><span>Import profile.js / JSON</span><span>↑</span></button>
        <button type="button" class="studio-menu-item is-danger" id="st-discard-draft"><span>Discard Local Draft</span><span>↺</span></button>
        <button type="button" class="studio-menu-item is-danger" id="st-signout-lock"><span>Sign Out & Lock Editor</span><span>🔒</span></button>
      `;
      popoverEl
        .querySelector("#st-download-js")
        .addEventListener("click", () => {
          downloadProfileJs();
          closePopover();
        });
      popoverEl
        .querySelector("#st-import-js")
        .addEventListener("click", () => {
          importProfileFile();
          closePopover();
        });
      popoverEl
        .querySelector("#st-discard-draft")
        .addEventListener("click", () => {
          if (!window.confirm("Discard local draft and revert to live data?")) {
            return;
          }
          clearDraft();
          pendingUploads.clear();
          const live = window.SITE_DATA
            ? clone(window.SITE_DATA)
            : clone(APP.getData());
          APP.setData(live);
          isDirty = false;
          history = [clone(live)];
          historyIndex = 0;
          refreshEditableView();
          closePopover();
          APP.showToast("Reverted to live site data");
        });
      popoverEl
        .querySelector("#st-signout-lock")
        .addEventListener("click", () => {
          closePopover();
          lockAndSignOut();
        });
    } else if (name === "sections") {
      renderSectionsPopover();
    }
  }

  function renderSectionsPopover() {
    const sections = APP.getData().sections || [];
    const rows = sections
      .map((s, idx) => {
        const isCustom = String(s.type).startsWith("custom-");
        return `
          <div class="studio-sec-row">
            <div class="studio-sec-info">
              <div class="studio-sec-name">${esc(s.title || s.id)}</div>
              <div class="studio-sec-type">${esc(s.type)}${s.visible === false ? " · Hidden" : ""}</div>
            </div>
            <div class="studio-sec-controls">
              <button type="button" class="studio-mini-btn is-icon" data-sec-move="${idx}:-1" ${idx === 0 ? "disabled" : ""} title="Move up">${STUDIO_ICONS.up}</button>
              <button type="button" class="studio-mini-btn is-icon" data-sec-move="${idx}:1" ${idx === sections.length - 1 ? "disabled" : ""} title="Move down">${STUDIO_ICONS.down}</button>
              <button type="button" class="studio-mini-btn" data-sec-vis="${idx}" title="Show/Hide">${s.visible === false ? "Show" : "Hide"}</button>
              <button type="button" class="studio-mini-btn" data-sec-nav="${idx}" title="Toggle in top nav">${s.showInNav === false ? "+Nav" : "Nav"}</button>
              ${isCustom ? `<button type="button" class="studio-mini-btn is-icon is-danger" data-sec-del="${idx}" title="Delete section">${STUDIO_ICONS.trash}</button>` : ""}
            </div>
          </div>
        `;
      })
      .join("");

    popoverEl.innerHTML = `<p class="studio-popover-title">Sections Order & Visibility</p>${rows}`;

    popoverEl.querySelectorAll("[data-sec-move]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [iStr, dStr] = btn.dataset.secMove.split(":");
        const i = Number(iStr);
        const target = i + Number(dStr);
        const arr = APP.getData().sections;
        if (target < 0 || target >= arr.length) return;
        [arr[i], arr[target]] = [arr[target], arr[i]];
        commitMutation(true);
        renderSectionsPopover();
      });
    });
    popoverEl.querySelectorAll("[data-sec-vis]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = APP.getData().sections[Number(btn.dataset.secVis)];
        s.visible = s.visible === false;
        commitMutation(true);
        renderSectionsPopover();
      });
    });
    popoverEl.querySelectorAll("[data-sec-nav]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const s = APP.getData().sections[Number(btn.dataset.secNav)];
        s.showInNav = s.showInNav === false;
        commitMutation(true);
        renderSectionsPopover();
      });
    });
    popoverEl.querySelectorAll("[data-sec-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.dataset.secDel);
        if (!window.confirm("Delete this custom section?")) return;
        APP.getData().sections.splice(idx, 1);
        commitMutation(true);
        renderSectionsPopover();
      });
    });
  }

  /* ------------------------------------------------------------------------
     Modal Helper
     ------------------------------------------------------------------------ */
  function openModal(title, bodyHtml, footerHtml) {
    modalEl.innerHTML = `
      <div class="studio-modal" role="dialog" aria-modal="true">
        <div class="studio-modal-header">
          <h3>${esc(title)}</h3>
          <button type="button" class="studio-btn is-icon" id="st-modal-x" aria-label="Close">${STUDIO_ICONS.close}</button>
        </div>
        <div class="studio-modal-body">${bodyHtml}</div>
        <div class="studio-modal-footer">${footerHtml}</div>
      </div>
    `;
    modalEl.hidden = false;
    modalEl
      .querySelector("#st-modal-x")
      .addEventListener("click", closeModal);
  }

  function closeModal() {
    if (modalEl) modalEl.hidden = true;
  }

  /* ------------------------------------------------------------------------
     Add Section Modal
     ------------------------------------------------------------------------ */
  function openAddSectionModal() {
    closePopover();
    openModal(
      "Add Section",
      `
        <div class="studio-field">
          <label for="st-new-sec-title">Section Title</label>
          <input type="text" id="st-new-sec-title" placeholder="e.g. Experience, Honors & Awards, Talks" />
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-new-sec-eyebrow">Eyebrow Label (optional)</label>
            <input type="text" id="st-new-sec-eyebrow" placeholder="e.g. Activities" />
          </div>
          <div class="studio-field">
            <label for="st-new-sec-type">Layout Type</label>
            <select id="st-new-sec-type">
              <option value="custom-list">Timeline / List (like Education)</option>
              <option value="custom-cards">Card Grid (like Projects)</option>
              <option value="custom-text">Rich Text Block</option>
            </select>
          </div>
        </div>
      `,
      `
        <button type="button" class="studio-btn" id="st-sec-cancel">Cancel</button>
        <button type="button" class="studio-btn is-primary" id="st-sec-create">Add Section</button>
      `
    );
    modalEl.querySelector("#st-sec-cancel").addEventListener("click", closeModal);
    modalEl.querySelector("#st-sec-create").addEventListener("click", () => {
      const title =
        modalEl.querySelector("#st-new-sec-title").value.trim() || "New Section";
      const eyebrow = modalEl.querySelector("#st-new-sec-eyebrow").value.trim();
      const type = modalEl.querySelector("#st-new-sec-type").value;
      const baseId = slugify(title);
      const id = `${baseId}-${Date.now().toString(36).slice(-3)}`;

      const sec = {
        id,
        type,
        eyebrow,
        title,
        navLabel: title.slice(0, 18),
        visible: true,
        showInNav: true,
      };
      if (type === "custom-list") {
        sec.items = [
          { period: "2026", title: "New Entry", sub: "Organization", detail: "" },
        ];
      } else if (type === "custom-cards") {
        sec.items = [
          {
            eyebrow: "Highlight",
            title: "Card Title",
            description: "Describe this item here.",
            metric: "",
            url: "",
            linkLabel: "Open",
            featured: false,
          },
        ];
      } else {
        sec.body = "Click here to write your content.";
      }

      APP.getData().sections.push(sec);
      commitMutation(true);
      closeModal();
      const added = document.getElementById(id);
      if (added) added.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  /* ------------------------------------------------------------------------
     GitHub PAT Setup Modal
     ------------------------------------------------------------------------ */
  function openGitHubModal(publishAfterSave) {
    closePopover();
    const cfg = getGhConfig();
    const pat = getGhPat();

    openModal(
      "GitHub Direct Publish Setup",
      `
        <div class="studio-help-box">
          <strong>1회만 연결하면 Publish 버튼 한 번으로 사이트에 바로 반영됩니다.</strong>
          <ol>
            <li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">GitHub Fine-grained Token 생성 페이지</a>로 이동합니다.</li>
            <li>Repository access에서 <strong>Only select repositories</strong> → <code>${esc(cfg.owner)}/${esc(cfg.repo)}</code> 선택.</li>
            <li>Permissions → Repository permissions → <strong>Contents</strong>를 <strong>Read and write</strong>로 설정.</li>
            <li>생성된 토큰(<code>github_pat_...</code>)을 아래에 붙여넣으세요. 토큰은 이 브라우저의 <code>localStorage</code>에만 저장되며 코드/커밋에 포함되지 않습니다.</li>
          </ol>
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-gh-owner">Owner</label>
            <input type="text" id="st-gh-owner" value="${esc(cfg.owner)}" />
          </div>
          <div class="studio-field">
            <label for="st-gh-repo">Repository</label>
            <input type="text" id="st-gh-repo" value="${esc(cfg.repo)}" />
          </div>
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-gh-branch">Branch</label>
            <input type="text" id="st-gh-branch" value="${esc(cfg.branch)}" />
          </div>
          <div class="studio-field">
            <label for="st-gh-pat">Personal Access Token</label>
            <input type="password" id="st-gh-pat" value="${esc(pat)}" placeholder="github_pat_..." autocomplete="off" />
          </div>
        </div>
        <div id="st-gh-status" style="font-size:0.8rem;color:var(--text-secondary);"></div>
      `,
      `
        ${pat ? `<button type="button" class="studio-btn is-danger" id="st-gh-clear">Clear Token & Lock</button>` : ""}
        <button type="button" class="studio-btn" id="st-gh-test">Test Connection</button>
        <button type="button" class="studio-btn is-primary" id="st-gh-save">${publishAfterSave ? "Save & Publish" : "Save"}</button>
      `
    );

    const statusBox = modalEl.querySelector("#st-gh-status");
    const clearBtn = modalEl.querySelector("#st-gh-clear");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        closeModal();
        lockAndSignOut();
      });
    }

    modalEl.querySelector("#st-gh-test").addEventListener("click", async () => {
      const owner = modalEl.querySelector("#st-gh-owner").value.trim();
      const repo = modalEl.querySelector("#st-gh-repo").value.trim();
      const token = modalEl.querySelector("#st-gh-pat").value.trim();
      if (!token) {
        statusBox.textContent = "토큰을 먼저 입력해 주세요.";
        return;
      }
      statusBox.textContent = "연결 확인 중…";
      try {
        const info = await ghRequest(
          `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
          { method: "GET" },
          token
        );
        const canPush = info.permissions && info.permissions.push;
        statusBox.textContent = canPush
          ? `✅ Connected to ${info.full_name} (write access OK)`
          : `⚠️ Connected to ${info.full_name}, but Contents write permission missing.`;
      } catch (err) {
        statusBox.textContent = `❌ ${err.message}`;
      }
    });

    modalEl.querySelector("#st-gh-save").addEventListener("click", () => {
      const nextCfg = {
        owner: modalEl.querySelector("#st-gh-owner").value.trim(),
        repo: modalEl.querySelector("#st-gh-repo").value.trim(),
        branch: modalEl.querySelector("#st-gh-branch").value.trim() || "main",
      };
      const token = modalEl.querySelector("#st-gh-pat").value.trim();
      try {
        localStorage.setItem(GH_CONFIG_KEY, JSON.stringify(nextCfg));
        if (token) localStorage.setItem(GH_PAT_KEY, token);
      } catch {
        /* ignore */
      }
      closeModal();
      APP.showToast("GitHub settings saved");
      if (publishAfterSave && token) {
        publishToGitHub();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Email & Hero Link Editor Modals
     ------------------------------------------------------------------------ */
  function openEmailModal() {
    const profile = APP.getData().profile;
    openModal(
      "Edit Email Button",
      `
        <div class="studio-field">
          <label for="st-email-val">Email Address (copied when visitors click Copy Email)</label>
          <input type="email" id="st-email-val" value="${esc(profile.email || "")}" />
        </div>
      `,
      `
        <button type="button" class="studio-btn" id="st-email-cancel">Cancel</button>
        <button type="button" class="studio-btn is-primary" id="st-email-save">Save</button>
      `
    );
    modalEl
      .querySelector("#st-email-cancel")
      .addEventListener("click", closeModal);
    modalEl.querySelector("#st-email-save").addEventListener("click", () => {
      profile.email = modalEl.querySelector("#st-email-val").value.trim();
      commitMutation(true);
      closeModal();
    });
  }

  function openLinkModal(idx) {
    const links = APP.getData().profile.links || (APP.getData().profile.links = []);
    const isNew = idx === -1;
    const item = isNew
      ? { label: "New Link", url: "https://", icon: "globe" }
      : clone(links[idx]);
    let selectedIcon = item.iconImg ? "__custom__" : item.icon || "globe";
    let customIconImg = item.iconImg || "";

    const presetIcons = [
      "github",
      "linkedin",
      "scholar",
      "orcid",
      "cv",
      "globe",
      "mail",
    ];
    const iconChoices = presetIcons
      .map(
        (key) =>
          `<button type="button" class="studio-icon-choice${selectedIcon === key ? " is-selected" : ""}" data-icon-pick="${key}">${APP.ICONS[key] || ""}<span>${key}</span></button>`
      )
      .join("");
    const moaiChoice = `<button type="button" class="studio-icon-choice${customIconImg === "assets/moai-symbol.png" ? " is-selected" : ""}" data-icon-pick="__moai__"><img src="assets/moai-symbol.png" alt="" /><span>MoAI</span></button>`;

    openModal(
      isNew ? "Add Link Button" : "Edit Link Button",
      `
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-lnk-label">Label</label>
            <input type="text" id="st-lnk-label" value="${esc(item.label || "")}" />
          </div>
          <div class="studio-field">
            <label for="st-lnk-url">URL</label>
            <input type="url" id="st-lnk-url" value="${esc(item.url || "")}" placeholder="https://..." />
          </div>
        </div>
        <div class="studio-field">
          <label>Icon</label>
          <div class="studio-icon-grid" id="st-icon-grid">${iconChoices}${moaiChoice}</div>
          <div class="studio-upload-row" style="margin-top:6px;">
            <label class="studio-mini-btn" style="cursor:pointer;">
              ${STUDIO_ICONS.camera} Upload custom icon
              <input type="file" id="st-lnk-icon-file" accept="image/*" hidden />
            </label>
            <span id="st-lnk-icon-note" style="font-size:0.75rem;color:var(--text-tertiary);">${esc(customIconImg || "")}</span>
          </div>
        </div>
      `,
      `
        ${!isNew ? `<button type="button" class="studio-btn is-icon" id="st-lnk-left" ${idx === 0 ? "disabled" : ""} title="Move left">←</button>` : ""}
        ${!isNew ? `<button type="button" class="studio-btn is-icon" id="st-lnk-right" ${idx === links.length - 1 ? "disabled" : ""} title="Move right">→</button>` : ""}
        ${!isNew ? `<button type="button" class="studio-btn is-danger" id="st-lnk-del">Delete</button>` : ""}
        <button type="button" class="studio-btn" id="st-lnk-cancel">Cancel</button>
        <button type="button" class="studio-btn is-primary" id="st-lnk-save">Save</button>
      `
    );

    const grid = modalEl.querySelector("#st-icon-grid");
    grid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-icon-pick]");
      if (!btn) return;
      grid.querySelectorAll(".studio-icon-choice").forEach((b) =>
        b.classList.toggle("is-selected", b === btn)
      );
      const val = btn.dataset.iconPick;
      if (val === "__moai__") {
        selectedIcon = "__custom__";
        customIconImg = "assets/moai-symbol.png";
      } else {
        selectedIcon = val;
        customIconImg = "";
      }
      modalEl.querySelector("#st-lnk-icon-note").textContent = customIconImg;
    });

    modalEl
      .querySelector("#st-lnk-icon-file")
      .addEventListener("change", async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const uploaded = await readAndStageFile(f, "icon");
          selectedIcon = "__custom__";
          customIconImg = uploaded.repoPath;
          modalEl.querySelector("#st-lnk-icon-note").textContent =
            uploaded.repoPath;
          grid
            .querySelectorAll(".studio-icon-choice")
            .forEach((b) => b.classList.remove("is-selected"));
        } catch (err) {
          APP.showToast(err.message);
        }
      });

    if (!isNew) {
      modalEl.querySelector("#st-lnk-left").addEventListener("click", () => {
        [links[idx], links[idx - 1]] = [links[idx - 1], links[idx]];
        commitMutation(true);
        closeModal();
      });
      modalEl.querySelector("#st-lnk-right").addEventListener("click", () => {
        [links[idx], links[idx + 1]] = [links[idx + 1], links[idx]];
        commitMutation(true);
        closeModal();
      });
      modalEl.querySelector("#st-lnk-del").addEventListener("click", () => {
        links.splice(idx, 1);
        commitMutation(true);
        closeModal();
      });
    }
    modalEl.querySelector("#st-lnk-cancel").addEventListener("click", closeModal);
    modalEl.querySelector("#st-lnk-save").addEventListener("click", () => {
      const next = {
        label: modalEl.querySelector("#st-lnk-label").value.trim() || "Link",
        url: modalEl.querySelector("#st-lnk-url").value.trim() || "https://",
      };
      if (selectedIcon === "__custom__" && customIconImg) {
        next.iconImg = customIconImg;
      } else {
        next.icon = selectedIcon;
      }
      if (isNew) links.push(next);
      else links[idx] = next;
      commitMutation(true);
      closeModal();
    });
  }

  /* ------------------------------------------------------------------------
     Project Editor Modal (Rich Media, Highlights, Details, Repo Link)
     ------------------------------------------------------------------------ */
  function openProjectEditorModal(idx) {
    const list = APP.getData().projects || (APP.getData().projects = []);
    const isNew = idx === -1;
    const p = isNew
      ? {
          eyebrow: "Project",
          title: "",
          period: "",
          role: "",
          description: "",
          highlights: [],
          details: "",
          tags: [],
          featured: true,
          repoUrl: "",
          repoLabel: "GitHub",
          links: [],
        }
      : clone(list[idx]);

    const currentMedia = p.media || null;
    const mediaPreview = currentMedia && currentMedia.src
      ? currentMedia.type === "video"
        ? `<video src="${esc(resolvePreviewSrc(currentMedia.src))}" autoplay muted loop playsinline></video>`
        : `<img src="${esc(resolvePreviewSrc(currentMedia.src))}" alt="" />`
      : "";

    openModal(
      isNew ? "Add Project" : "Edit Project",
      `
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-pj-title">Title</label>
            <input type="text" id="st-pj-title" value="${esc(p.title || "")}" />
          </div>
          <div class="studio-field">
            <label for="st-pj-eyebrow">Category Label</label>
            <input type="text" id="st-pj-eyebrow" value="${esc(p.eyebrow || "")}" placeholder="Competition / Research Project" />
          </div>
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-pj-period">Period (optional)</label>
            <input type="text" id="st-pj-period" value="${esc(p.period || "")}" placeholder="2025.03 – 2025.10" />
          </div>
          <div class="studio-field">
            <label for="st-pj-role">Role (optional)</label>
            <input type="text" id="st-pj-role" value="${esc(p.role || "")}" placeholder="Perception & Control Lead" />
          </div>
        </div>
        <div class="studio-field">
          <label>Cover Media (Image / GIF / MP4 Video)</label>
          <div class="studio-upload-row">
            <label class="studio-mini-btn is-add" style="cursor:pointer;">
              ${STUDIO_ICONS.camera} Upload Media
              <input type="file" id="st-pj-media-file" accept="image/*,video/mp4,video/webm" hidden />
            </label>
            <button type="button" class="studio-mini-btn is-danger" id="st-pj-media-clear">Remove</button>
          </div>
          <input type="text" id="st-pj-media-src" value="${esc((currentMedia && currentMedia.src) || "")}" placeholder="Or paste image/video path or URL" />
          <div class="studio-media-preview" id="st-pj-media-preview" ${mediaPreview ? "" : "hidden"}>${mediaPreview}</div>
        </div>
        <div class="studio-field">
          <label for="st-pj-desc">Short Description (shown on card)</label>
          <textarea id="st-pj-desc">${esc(p.description || "")}</textarea>
        </div>
        <div class="studio-field">
          <label for="st-pj-highlights">Key Contributions (one bullet per line)</label>
          <textarea id="st-pj-highlights" placeholder="Designed real-time path planner in ROS 2&#10;Achieved 95% track completion">${esc((p.highlights || []).join("\n"))}</textarea>
        </div>
        <div class="studio-field">
          <label for="st-pj-details">Detailed Description (shown in Details modal, optional)</label>
          <textarea id="st-pj-details">${esc(p.details || "")}</textarea>
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-pj-repo-url">Top-Right GitHub URL (optional)</label>
            <input type="url" id="st-pj-repo-url" value="${esc(p.repoUrl || "")}" placeholder="https://github.com/..." />
          </div>
          <div class="studio-field">
            <label for="st-pj-repo-label">GitHub Button Label</label>
            <input type="text" id="st-pj-repo-label" value="${esc(p.repoLabel || "GitHub")}" />
          </div>
        </div>
        <div class="studio-field">
          <label for="st-pj-tags">Tags (comma-separated)</label>
          <input type="text" id="st-pj-tags" value="${esc((p.tags || []).join(", "))}" placeholder="Robotics, ROS 2, Perception" />
        </div>
        <label class="studio-check-row">
          <input type="checkbox" id="st-pj-featured" ${p.featured ? "checked" : ""} />
          <span>Full-width featured card</span>
        </label>
      `,
      `
        <button type="button" class="studio-btn" id="st-pj-cancel">Cancel</button>
        <button type="button" class="studio-btn is-primary" id="st-pj-save">${isNew ? "Add Project" : "Save Changes"}</button>
      `
    );

    let mediaType = (currentMedia && currentMedia.type) || "image";
    const previewEl = modalEl.querySelector("#st-pj-media-preview");
    const srcInput = modalEl.querySelector("#st-pj-media-src");

    function updateMediaPreview() {
      const src = srcInput.value.trim();
      if (!src) {
        previewEl.hidden = true;
        previewEl.innerHTML = "";
        return;
      }
      previewEl.hidden = false;
      const isVid =
        mediaType === "video" || /\.(mp4|webm)(\?|$)/i.test(src);
      previewEl.innerHTML = isVid
        ? `<video src="${esc(resolvePreviewSrc(src))}" autoplay muted loop playsinline></video>`
        : `<img src="${esc(resolvePreviewSrc(src))}" alt="" />`;
    }

    srcInput.addEventListener("input", () => {
      mediaType = /\.(mp4|webm)(\?|$)/i.test(srcInput.value) ? "video" : "image";
      updateMediaPreview();
    });

    modalEl
      .querySelector("#st-pj-media-clear")
      .addEventListener("click", () => {
        srcInput.value = "";
        updateMediaPreview();
      });

    modalEl
      .querySelector("#st-pj-media-file")
      .addEventListener("change", async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const uploaded = await readAndStageFile(f, "project");
          mediaType = f.type.startsWith("video/") ? "video" : "image";
          srcInput.value = uploaded.repoPath;
          updateMediaPreview();
          APP.showToast("Media attached (click Publish to upload)");
        } catch (err) {
          APP.showToast(err.message);
        }
      });

    modalEl.querySelector("#st-pj-cancel").addEventListener("click", closeModal);
    modalEl.querySelector("#st-pj-save").addEventListener("click", () => {
      const title =
        modalEl.querySelector("#st-pj-title").value.trim() || "Untitled Project";
      const src = srcInput.value.trim();
      const updated = {
        ...p,
        eyebrow: modalEl.querySelector("#st-pj-eyebrow").value.trim(),
        title,
        period: modalEl.querySelector("#st-pj-period").value.trim(),
        role: modalEl.querySelector("#st-pj-role").value.trim(),
        description: modalEl.querySelector("#st-pj-desc").value.trim(),
        highlights: modalEl
          .querySelector("#st-pj-highlights")
          .value.split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        details: modalEl.querySelector("#st-pj-details").value.trim(),
        repoUrl: modalEl.querySelector("#st-pj-repo-url").value.trim(),
        repoLabel:
          modalEl.querySelector("#st-pj-repo-label").value.trim() || "GitHub",
        tags: modalEl
          .querySelector("#st-pj-tags")
          .value.split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        featured: modalEl.querySelector("#st-pj-featured").checked,
      };
      if (src) {
        updated.media = {
          type: /\.(mp4|webm)(\?|$)/i.test(src) ? "video" : mediaType,
          src,
          alt: title,
        };
      } else {
        delete updated.media;
      }
      if (isNew) list.push(updated);
      else list[idx] = updated;
      commitMutation(true);
      closeModal();
    });
  }

  /* ------------------------------------------------------------------------
     Publication Editor Modal
     ------------------------------------------------------------------------ */
  function openPublicationEditorModal(idx) {
    const list =
      APP.getData().publications || (APP.getData().publications = []);
    const isNew = idx === -1;
    const pub = isNew
      ? {
          id: `pub-${Date.now().toString(36)}`,
          title: "",
          authors: [APP.getData().profile.name],
          venue: "",
          venueFull: "",
          year: new Date().getFullYear(),
          award: "",
          thumbnail: "assets/paper-1.svg",
          abstract: "",
          links: {},
          bibtex: "",
        }
      : clone(list[idx]);

    openModal(
      isNew ? "Add Publication" : "Edit Publication",
      `
        <div class="studio-field">
          <label for="st-pb-title">Paper Title</label>
          <input type="text" id="st-pb-title" value="${esc(pub.title || "")}" />
        </div>
        <div class="studio-field">
          <label for="st-pb-authors">Authors (comma-separated)</label>
          <input type="text" id="st-pb-authors" value="${esc((pub.authors || []).join(", "))}" />
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-pb-venue">Short Venue Badge</label>
            <input type="text" id="st-pb-venue" value="${esc(pub.venue || "")}" placeholder="ICRA 2027" />
          </div>
          <div class="studio-field">
            <label for="st-pb-year">Year</label>
            <input type="number" id="st-pb-year" value="${esc(pub.year || 2027)}" />
          </div>
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-pb-venue-full">Full Venue Name</label>
            <input type="text" id="st-pb-venue-full" value="${esc(pub.venueFull || "")}" />
          </div>
          <div class="studio-field">
            <label for="st-pb-award">Award Badge (optional)</label>
            <input type="text" id="st-pb-award" value="${esc(pub.award || "")}" placeholder="Oral / Spotlight" />
          </div>
        </div>
        <div class="studio-field">
          <label>Thumbnail</label>
          <div class="studio-upload-row">
            <label class="studio-mini-btn is-add" style="cursor:pointer;">
              ${STUDIO_ICONS.camera} Upload Image
              <input type="file" id="st-pb-thumb-file" accept="image/*" hidden />
            </label>
            <button type="button" class="studio-mini-btn" data-thumb-preset="assets/paper-1.svg">Preset 1</button>
            <button type="button" class="studio-mini-btn" data-thumb-preset="assets/paper-2.svg">Preset 2</button>
            <button type="button" class="studio-mini-btn" data-thumb-preset="assets/paper-3.svg">Preset 3</button>
          </div>
          <input type="text" id="st-pb-thumb" value="${esc(pub.thumbnail || "assets/paper-1.svg")}" />
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-pb-pdf">PDF / arXiv URL</label>
            <input type="url" id="st-pb-pdf" value="${esc((pub.links && pub.links.pdf) || "")}" />
          </div>
          <div class="studio-field">
            <label for="st-pb-code">Code URL</label>
            <input type="url" id="st-pb-code" value="${esc((pub.links && pub.links.code) || "")}" />
          </div>
        </div>
        <div class="studio-field">
          <label for="st-pb-project">Project Page URL (optional)</label>
          <input type="url" id="st-pb-project" value="${esc((pub.links && pub.links.project) || "")}" />
        </div>
        <div class="studio-field">
          <label for="st-pb-abs">Abstract</label>
          <textarea id="st-pb-abs">${esc(pub.abstract || "")}</textarea>
        </div>
        <div class="studio-field">
          <label for="st-pb-bib">BibTeX</label>
          <textarea id="st-pb-bib" class="is-mono">${esc(pub.bibtex || "")}</textarea>
        </div>
      `,
      `
        <button type="button" class="studio-btn" id="st-pb-cancel">Cancel</button>
        <button type="button" class="studio-btn is-primary" id="st-pb-save">${isNew ? "Add Publication" : "Save Changes"}</button>
      `
    );

    const thumbInput = modalEl.querySelector("#st-pb-thumb");
    modalEl.querySelectorAll("[data-thumb-preset]").forEach((b) => {
      b.addEventListener("click", () => {
        thumbInput.value = b.dataset.thumbPreset;
      });
    });
    modalEl
      .querySelector("#st-pb-thumb-file")
      .addEventListener("change", async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const uploaded = await readAndStageFile(f, "paper");
          thumbInput.value = uploaded.repoPath;
          APP.showToast("Thumbnail attached");
        } catch (err) {
          APP.showToast(err.message);
        }
      });

    modalEl.querySelector("#st-pb-cancel").addEventListener("click", closeModal);
    modalEl.querySelector("#st-pb-save").addEventListener("click", () => {
      const links = {};
      const pdf = modalEl.querySelector("#st-pb-pdf").value.trim();
      const code = modalEl.querySelector("#st-pb-code").value.trim();
      const project = modalEl.querySelector("#st-pb-project").value.trim();
      if (pdf) links.pdf = pdf;
      if (code) links.code = code;
      if (project) links.project = project;

      const updated = {
        ...pub,
        title:
          modalEl.querySelector("#st-pb-title").value.trim() || "Untitled Paper",
        authors: modalEl
          .querySelector("#st-pb-authors")
          .value.split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        venue: modalEl.querySelector("#st-pb-venue").value.trim(),
        venueFull: modalEl.querySelector("#st-pb-venue-full").value.trim(),
        year: Number(modalEl.querySelector("#st-pb-year").value) || 2026,
        award: modalEl.querySelector("#st-pb-award").value.trim(),
        thumbnail: thumbInput.value.trim() || "assets/paper-1.svg",
        abstract: modalEl.querySelector("#st-pb-abs").value.trim(),
        bibtex: modalEl.querySelector("#st-pb-bib").value.trim(),
        links,
      };
      if (isNew) list.unshift(updated);
      else list[idx] = updated;
      commitMutation(true);
      closeModal();
    });
  }

  /* ------------------------------------------------------------------------
     Inline Binding Helper
     ------------------------------------------------------------------------ */
  function makeEditable(el, options) {
    if (!el) return;
    const {
      rich = false,
      multiline = false,
      placeholder = "Click to edit…",
      onCommit,
    } = options;
    el.setAttribute("contenteditable", "true");
    el.setAttribute("data-editable", "1");
    el.setAttribute("data-editable-type", rich ? "rich" : "plain");
    el.setAttribute("data-placeholder", placeholder);
    el.setAttribute("spellcheck", "false");

    let startVal = rich ? el.innerHTML : el.innerText;

    el.addEventListener("paste", (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData(
        "text/plain"
      );
      document.execCommand("insertText", false, text);
    });

    if (!multiline && !rich) {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          el.blur();
        }
      });
    }

    el.addEventListener("focus", () => {
      startVal = rich ? el.innerHTML : el.innerText;
    });

    el.addEventListener("blur", () => {
      const nextVal = rich
        ? sanitizeRichHtml(el.innerHTML)
        : sanitizePlain(el.innerText);
      if (rich) el.innerHTML = nextVal;
      if (nextVal !== (rich ? sanitizeRichHtml(startVal) : sanitizePlain(startVal))) {
        onCommit(nextVal);
        pushHistory(true);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Decorate Live DOM with Inline Editors & Studio Controls
     ------------------------------------------------------------------------ */
  function decorateEditablePage() {
    const data = APP.getData();
    const p = data.profile;

    // 1. Hero Eyebrow (ensure editable placeholder even if empty)
    const heroCopy = document.querySelector(".hero-copy");
    if (heroCopy) {
      let eyebrowEl = heroCopy.querySelector("[data-hero-eyebrow]");
      if (!eyebrowEl) {
        eyebrowEl = document.createElement("p");
        eyebrowEl.className = "hero-eyebrow studio-only";
        eyebrowEl.setAttribute("data-hero-eyebrow", "");
        heroCopy.prepend(eyebrowEl);
      }
      makeEditable(eyebrowEl, {
        placeholder: "+ Add top badge",
        onCommit: (v) => {
          p.eyebrow = v;
        },
      });
    }

    // 2. Hero Name, Subtitle, Affiliation, Bio, Location
    makeEditable(document.querySelector(".hero-name-main"), {
      placeholder: "Your Name",
      onCommit: (v) => {
        p.name = v;
        const brand = document.getElementById("nav-brand");
        if (brand) brand.textContent = v;
      },
    });
    makeEditable(document.querySelector(".hero-name-sub"), {
      placeholder: "Subtitle / Korean Name",
      onCommit: (v) => {
        p.nameSub = v;
      },
    });
    makeEditable(document.querySelector(".hero-affiliation"), {
      multiline: true,
      placeholder: "University\nDepartment",
      onCommit: (v) => {
        p.affiliation = v
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
      },
    });
    makeEditable(document.querySelector(".hero-bio"), {
      rich: true,
      multiline: true,
      placeholder: "Write a short introduction…",
      onCommit: (v) => {
        p.bio = v;
      },
    });
    makeEditable(document.querySelector(".hero-location-text"), {
      placeholder: "City, Country",
      onCommit: (v) => {
        p.location = v;
      },
    });

    // 3. Avatar Upload & Vertical Position Slider
    const avatarFrame = document.querySelector(".hero-avatar-frame");
    const avatarImg = avatarFrame && avatarFrame.querySelector("img");
    if (avatarFrame && avatarImg) {
      const posMatch = String(p.avatarPosition || "center 56%").match(/(\d+)%/);
      const currentY = posMatch ? Number(posMatch[1]) : 56;
      const overlay = document.createElement("div");
      overlay.className = "studio-avatar-overlay studio-only";
      overlay.innerHTML = `
        <label class="studio-avatar-btn">
          ${STUDIO_ICONS.camera} Change Photo
          <input type="file" accept="image/*" hidden />
        </label>
        <div class="studio-avatar-slider">
          <span>↕</span>
          <input type="range" min="0" max="100" value="${currentY}" aria-label="Avatar vertical crop position" />
          <span class="st-pos-val">${currentY}%</span>
        </div>
      `;
      avatarFrame.appendChild(overlay);

      overlay.querySelector("input[type=file]").addEventListener("change", async (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          const uploaded = await readAndStageFile(f, "avatar");
          p.avatar = uploaded.repoPath;
          avatarImg.src = uploaded.previewUrl;
          pushHistory(true);
          APP.showToast("Photo updated (click Publish to save live)");
        } catch (err) {
          APP.showToast(err.message);
        }
      });

      const slider = overlay.querySelector("input[type=range]");
      const posVal = overlay.querySelector(".st-pos-val");
      slider.addEventListener("input", () => {
        const pos = `center ${slider.value}%`;
        p.avatarPosition = pos;
        avatarImg.style.objectPosition = pos;
        posVal.textContent = `${slider.value}%`;
      });
      slider.addEventListener("change", () => pushHistory(true));
    }

    // 4. Interest Chips
    const interestList = document.querySelector(".interest-list");
    if (interestList) {
      interestList.querySelectorAll(".interest-chip").forEach((chip) => {
        const idx = Number(chip.dataset.interestIdx);
        const textSpan = document.createElement("span");
        textSpan.textContent = chip.textContent;
        chip.textContent = "";
        chip.appendChild(textSpan);
        makeEditable(textSpan, {
          placeholder: "Interest",
          onCommit: (v) => {
            p.interests[idx] = v;
          },
        });
        const x = document.createElement("button");
        x.type = "button";
        x.className = "studio-chip-x studio-only";
        x.innerHTML = "×";
        x.title = "Remove interest";
        x.addEventListener("click", (e) => {
          e.stopPropagation();
          p.interests.splice(idx, 1);
          commitMutation(true);
        });
        chip.appendChild(x);
      });
      const addChip = document.createElement("button");
      addChip.type = "button";
      addChip.className = "studio-chip-add studio-only";
      addChip.textContent = "+ Add Interest";
      addChip.addEventListener("click", () => {
        p.interests.push("New Topic");
        commitMutation(true);
      });
      interestList.appendChild(addChip);
    }

    // 5. Hero Action Buttons (Email + Link Pills)
    const heroLinks = document.querySelector(".hero-links");
    if (heroLinks) {
      const emailBtn = heroLinks.querySelector("#copy-email-btn");
      if (emailBtn) {
        emailBtn.addEventListener("click", (e) => {
          if (isPreview) return;
          e.preventDefault();
          openEmailModal();
        });
      }
      heroLinks.querySelectorAll("[data-link-idx]").forEach((lnk) => {
        lnk.addEventListener("click", (e) => {
          if (isPreview) return;
          e.preventDefault();
          openLinkModal(Number(lnk.dataset.linkIdx));
        });
      });
      const addLink = document.createElement("button");
      addLink.type = "button";
      addLink.className = "studio-chip-add studio-only";
      addLink.textContent = "+ Add Button";
      addLink.addEventListener("click", () => openLinkModal(-1));
      heroLinks.appendChild(addLink);
    }

    // 6. Dynamic Sections
    const sections = data.sections || [];
    sections.forEach((sec, secIdx) => {
      const secEl = document.querySelector(`section[data-section-id="${sec.id}"]`);
      if (!secEl) return;

      const header = secEl.querySelector(".section-header");
      if (header) {
        makeEditable(header.querySelector(".section-eyebrow"), {
          placeholder: "Eyebrow",
          onCommit: (v) => {
            sec.eyebrow = v;
          },
        });
        makeEditable(header.querySelector(".section-title"), {
          placeholder: "Section Title",
          onCommit: (v) => {
            sec.title = v;
            sec.navLabel = v.slice(0, 18);
          },
        });

        const bar = document.createElement("div");
        bar.className = "studio-section-actions studio-only";

        const addMap = {
          news: ["+ Add News", () => {
            data.news.unshift({
              date: formatYearMonth(new Date()),
              tag: "News",
              tagType: "news",
              text: "New update text here.",
            });
            commitMutation(true);
          }],
          publications: ["+ Add Publication", () => openPublicationEditorModal(-1)],
          projects: ["+ Add Project", () => openProjectEditorModal(-1)],
          education: ["+ Add Education", () => {
            data.education.unshift({
              period: "2026 – Present",
              title: "Degree / Program",
              sub: "Seoul National University of Science and Technology (SeoulTech)",
              detail: "",
              logo: "assets/seoultech-logo.png",
              logoAlt: "SeoulTech emblem",
            });
            commitMutation(true);
          }],
          "custom-list": ["+ Add Item", () => {
            sec.items = sec.items || [];
            sec.items.push({ period: "2026", title: "New Item", sub: "", detail: "" });
            commitMutation(true);
          }],
          "custom-cards": ["+ Add Card", () => {
            sec.items = sec.items || [];
            sec.items.push({
              eyebrow: "Item",
              title: "Card Title",
              description: "Card description.",
              featured: false,
            });
            commitMutation(true);
          }],
        };

        if (addMap[sec.type]) {
          const [label, handler] = addMap[sec.type];
          const addBtn = document.createElement("button");
          addBtn.type = "button";
          addBtn.className = "studio-mini-btn is-add";
          addBtn.textContent = label;
          addBtn.addEventListener("click", handler);
          bar.appendChild(addBtn);
        }

        const upBtn = makeIconBtn(STUDIO_ICONS.up, "Move section up", secIdx === 0, () => {
          [sections[secIdx], sections[secIdx - 1]] = [sections[secIdx - 1], sections[secIdx]];
          commitMutation(true);
        });
        const downBtn = makeIconBtn(STUDIO_ICONS.down, "Move section down", secIdx === sections.length - 1, () => {
          [sections[secIdx], sections[secIdx + 1]] = [sections[secIdx + 1], sections[secIdx]];
          commitMutation(true);
        });
        const visBtn = document.createElement("button");
        visBtn.type = "button";
        visBtn.className = "studio-mini-btn";
        visBtn.textContent = sec.visible === false ? "Show" : "Hide";
        visBtn.addEventListener("click", () => {
          sec.visible = sec.visible === false;
          commitMutation(true);
        });
        bar.append(upBtn, downBtn, visBtn);

        if (String(sec.type).startsWith("custom-")) {
          const delBtn = makeIconBtn(STUDIO_ICONS.trash, "Delete section", false, () => {
            if (!window.confirm(`Delete section "${sec.title}"?`)) return;
            sections.splice(secIdx, 1);
            commitMutation(true);
          });
          delBtn.classList.add("is-danger");
          bar.appendChild(delBtn);
        }
        header.appendChild(bar);
      }

      // Per-section body editors
      if (sec.type === "news") decorateNews(secEl, data.news);
      else if (sec.type === "publications") decoratePublications(secEl, data.publications);
      else if (sec.type === "projects") decorateProjects(secEl, data.projects);
      else if (sec.type === "education") decorateEducationAndSkills(secEl, data, sec);
      else if (sec.type === "custom-list") decorateCustomList(secEl, sec);
      else if (sec.type === "custom-cards") decorateCustomCards(secEl, sec);
      else if (sec.type === "custom-text") {
        makeEditable(secEl.querySelector(".custom-text-body"), {
          rich: true,
          multiline: true,
          placeholder: "Click to write content…",
          onCommit: (v) => {
            sec.body = v;
          },
        });
      }
    });

    patchPendingMediaPreviews();
  }

  function makeIconBtn(svg, title, disabled, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "studio-mini-btn is-icon";
    btn.innerHTML = svg;
    btn.title = title;
    btn.disabled = disabled;
    btn.addEventListener("click", onClick);
    return btn;
  }

  function decorateNews(secEl, items) {
    secEl.querySelectorAll("[data-news-idx]").forEach((row) => {
      const idx = Number(row.dataset.newsIdx);
      const item = items[idx];
      if (!item) return;
      row.classList.add("studio-row-wrap");

      makeEditable(row.querySelector(".inset-date"), {
        placeholder: "YYYY.MM.DD",
        onCommit: (v) => {
          item.date = v;
        },
      });
      makeEditable(row.querySelector(".news-tag"), {
        placeholder: "Tag",
        onCommit: (v) => {
          item.tag = v;
        },
      });
      makeEditable(row.querySelector(".news-text"), {
        rich: true,
        multiline: true,
        placeholder: "Write news item…",
        onCommit: (v) => {
          item.text = v;
        },
      });

      const bar = document.createElement("div");
      bar.className = "studio-item-bar studio-only";
      const sel = document.createElement("select");
      sel.title = "Tag color";
      sel.innerHTML = ["news", "paper", "award", "release"]
        .map(
          (t) =>
            `<option value="${t}"${(item.tagType || "news") === t ? " selected" : ""}>${t}</option>`
        )
        .join("");
      sel.addEventListener("change", () => {
        item.tagType = sel.value;
        item.tag = sel.value.charAt(0).toUpperCase() + sel.value.slice(1);
        commitMutation(true);
      });
      bar.append(
        sel,
        makeIconBtn(STUDIO_ICONS.up, "Move up", idx === 0, () => {
          [items[idx], items[idx - 1]] = [items[idx - 1], items[idx]];
          commitMutation(true);
        }),
        makeIconBtn(STUDIO_ICONS.down, "Move down", idx === items.length - 1, () => {
          [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
          commitMutation(true);
        }),
        (() => {
          const del = makeIconBtn(STUDIO_ICONS.trash, "Delete news", false, () => {
            items.splice(idx, 1);
            commitMutation(true);
          });
          del.classList.add("is-danger");
          return del;
        })()
      );
      row.appendChild(bar);
    });
  }

  function decoratePublications(secEl, items) {
    secEl.querySelectorAll("[data-pub-idx]").forEach((card) => {
      const idx = Number(card.dataset.pubIdx);
      const bar = document.createElement("div");
      bar.className = "studio-card-bar studio-only";
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "studio-mini-btn";
      editBtn.innerHTML = `${STUDIO_ICONS.edit} Edit`;
      editBtn.addEventListener("click", () => openPublicationEditorModal(idx));
      const delBtn = makeIconBtn(STUDIO_ICONS.trash, "Delete publication", false, () => {
        if (!window.confirm("Delete this publication?")) return;
        items.splice(idx, 1);
        commitMutation(true);
      });
      delBtn.classList.add("is-danger");
      bar.append(
        editBtn,
        makeIconBtn(STUDIO_ICONS.up, "Move up", idx === 0, () => {
          [items[idx], items[idx - 1]] = [items[idx - 1], items[idx]];
          commitMutation(true);
        }),
        makeIconBtn(STUDIO_ICONS.down, "Move down", idx === items.length - 1, () => {
          [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
          commitMutation(true);
        }),
        delBtn
      );
      card.appendChild(bar);
    });
  }

  function decorateProjects(secEl, items) {
    secEl.querySelectorAll("[data-project-idx]").forEach((card) => {
      const idx = Number(card.dataset.projectIdx);
      const proj = items[idx];
      if (!proj) return;
      const bar = document.createElement("div");
      bar.className = "studio-card-bar studio-only";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "studio-mini-btn";
      editBtn.innerHTML = `${STUDIO_ICONS.edit} Edit`;
      editBtn.addEventListener("click", () => openProjectEditorModal(idx));

      const widthBtn = makeIconBtn(
        STUDIO_ICONS.width,
        proj.featured ? "Switch to half width" : "Switch to full width",
        false,
        () => {
          proj.featured = !proj.featured;
          commitMutation(true);
        }
      );

      const delBtn = makeIconBtn(STUDIO_ICONS.trash, "Delete project", false, () => {
        if (!window.confirm(`Delete "${proj.title}"?`)) return;
        items.splice(idx, 1);
        commitMutation(true);
      });
      delBtn.classList.add("is-danger");

      bar.append(
        editBtn,
        widthBtn,
        makeIconBtn(STUDIO_ICONS.up, "Move up", idx === 0, () => {
          [items[idx], items[idx - 1]] = [items[idx - 1], items[idx]];
          commitMutation(true);
        }),
        makeIconBtn(STUDIO_ICONS.down, "Move down", idx === items.length - 1, () => {
          [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
          commitMutation(true);
        }),
        delBtn
      );
      card.appendChild(bar);
    });
  }

  function decorateEducationAndSkills(secEl, data, sec) {
    const items = data.education;
    secEl.querySelectorAll("[data-edu-idx]").forEach((row) => {
      const idx = Number(row.dataset.eduIdx);
      const item = items[idx];
      if (!item) return;
      row.classList.add("studio-row-wrap");

      makeEditable(row.querySelector(".inset-date"), {
        placeholder: "Period",
        onCommit: (v) => {
          item.period = v;
        },
      });
      makeEditable(row.querySelector(".inset-content-title"), {
        placeholder: "Degree / Program",
        onCommit: (v) => {
          item.title = v;
        },
      });
      makeEditable(row.querySelector(".inset-content-sub"), {
        placeholder: "Institution",
        onCommit: (v) => {
          item.sub = v;
        },
      });
      makeEditable(row.querySelector(".inset-content-detail"), {
        placeholder: "Advisor / detail",
        onCommit: (v) => {
          item.detail = v;
        },
      });

      const logoBadge = row.querySelector("[data-edu-logo-idx]");
      if (logoBadge) {
        logoBadge.title = "Click to change logo";
        logoBadge.addEventListener("click", () => {
          if (isPreview) return;
          const inp = document.createElement("input");
          inp.type = "file";
          inp.accept = "image/*";
          inp.addEventListener("change", async () => {
            const f = inp.files && inp.files[0];
            if (!f) return;
            try {
              const uploaded = await readAndStageFile(f, "logo");
              item.logo = uploaded.repoPath;
              commitMutation(true);
            } catch (err) {
              APP.showToast(err.message);
            }
          });
          inp.click();
        });
      }

      const bar = document.createElement("div");
      bar.className = "studio-item-bar studio-only";
      const del = makeIconBtn(STUDIO_ICONS.trash, "Delete education", false, () => {
        items.splice(idx, 1);
        commitMutation(true);
      });
      del.classList.add("is-danger");
      bar.append(
        makeIconBtn(STUDIO_ICONS.up, "Move up", idx === 0, () => {
          [items[idx], items[idx - 1]] = [items[idx - 1], items[idx]];
          commitMutation(true);
        }),
        makeIconBtn(STUDIO_ICONS.down, "Move down", idx === items.length - 1, () => {
          [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
          commitMutation(true);
        }),
        del
      );
      row.appendChild(bar);
    });

    // Skills heading & flat chips
    makeEditable(secEl.querySelector("#skills-heading"), {
      placeholder: "Technical Skills",
      onCommit: (v) => {
        sec.skillsTitle = v;
      },
    });
    const skillsFlat = secEl.querySelector(".skills-flat");
    if (skillsFlat) {
      skillsFlat.querySelectorAll(".skill-chip").forEach((chip) => {
        const idx = Number(chip.dataset.skillIdx);
        const span = document.createElement("span");
        span.textContent = chip.textContent;
        chip.textContent = "";
        chip.appendChild(span);
        makeEditable(span, {
          placeholder: "Skill",
          onCommit: (v) => {
            data.skills[idx] = v;
          },
        });
        const x = document.createElement("button");
        x.type = "button";
        x.className = "studio-chip-x studio-only";
        x.innerHTML = "×";
        x.title = "Remove skill";
        x.addEventListener("click", (e) => {
          e.stopPropagation();
          data.skills.splice(idx, 1);
          commitMutation(true);
        });
        chip.appendChild(x);
      });
      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "studio-chip-add studio-only";
      addBtn.textContent = "+ Add Skill";
      addBtn.addEventListener("click", () => {
        data.skills.push("New Skill");
        commitMutation(true);
      });
      skillsFlat.appendChild(addBtn);
    }
  }

  function decorateCustomList(secEl, sec) {
    const items = sec.items || [];
    secEl.querySelectorAll("[data-custom-item-idx]").forEach((row) => {
      const idx = Number(row.dataset.customItemIdx);
      const item = items[idx];
      row.classList.add("studio-row-wrap");
      makeEditable(row.querySelector(".inset-date"), {
        placeholder: "Date",
        onCommit: (v) => (item.period = v),
      });
      makeEditable(row.querySelector(".inset-content-title"), {
        placeholder: "Title",
        onCommit: (v) => (item.title = v),
      });
      makeEditable(row.querySelector(".inset-content-sub"), {
        placeholder: "Subtitle",
        onCommit: (v) => (item.sub = v),
      });
      makeEditable(row.querySelector(".inset-content-detail"), {
        placeholder: "Detail",
        onCommit: (v) => (item.detail = v),
      });
      const bar = document.createElement("div");
      bar.className = "studio-item-bar studio-only";
      const del = makeIconBtn(STUDIO_ICONS.trash, "Delete item", false, () => {
        items.splice(idx, 1);
        commitMutation(true);
      });
      del.classList.add("is-danger");
      bar.append(
        makeIconBtn(STUDIO_ICONS.up, "Move up", idx === 0, () => {
          [items[idx], items[idx - 1]] = [items[idx - 1], items[idx]];
          commitMutation(true);
        }),
        makeIconBtn(STUDIO_ICONS.down, "Move down", idx === items.length - 1, () => {
          [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
          commitMutation(true);
        }),
        del
      );
      row.appendChild(bar);
    });
  }

  function decorateCustomCards(secEl, sec) {
    const items = sec.items || [];
    secEl.querySelectorAll("[data-custom-card-idx]").forEach((card) => {
      const idx = Number(card.dataset.customCardIdx);
      const item = items[idx];
      makeEditable(card.querySelector(".bento-eyebrow"), {
        placeholder: "Label",
        onCommit: (v) => (item.eyebrow = v),
      });
      makeEditable(card.querySelector(".bento-title"), {
        placeholder: "Card Title",
        onCommit: (v) => (item.title = v),
      });
      makeEditable(card.querySelector(".bento-desc"), {
        multiline: true,
        placeholder: "Description",
        onCommit: (v) => (item.description = v),
      });
      const bar = document.createElement("div");
      bar.className = "studio-card-bar studio-only";
      const widthBtn = makeIconBtn(STUDIO_ICONS.width, "Toggle full width", false, () => {
        item.featured = !item.featured;
        commitMutation(true);
      });
      const del = makeIconBtn(STUDIO_ICONS.trash, "Delete card", false, () => {
        items.splice(idx, 1);
        commitMutation(true);
      });
      del.classList.add("is-danger");
      bar.append(
        widthBtn,
        makeIconBtn(STUDIO_ICONS.up, "Move up", idx === 0, () => {
          [items[idx], items[idx - 1]] = [items[idx - 1], items[idx]];
          commitMutation(true);
        }),
        makeIconBtn(STUDIO_ICONS.down, "Move down", idx === items.length - 1, () => {
          [items[idx], items[idx + 1]] = [items[idx + 1], items[idx]];
          commitMutation(true);
        }),
        del
      );
      card.appendChild(bar);
    });
  }

  function refreshEditableView() {
    APP.renderAll({ skipReveal: true });
    if (isActive) {
      decorateEditablePage();
    }
    updateStudioBarState();
  }

  /* ------------------------------------------------------------------------
     Owner Authentication Gate (Blocks unauthenticated visitors from editing)
     ------------------------------------------------------------------------ */
  function openOwnerLockModal() {
    ensureModalContainer();
    const cfg = getGhConfig();
    const localBtn = isLocalhost()
      ? `<button type="button" class="studio-btn" id="st-auth-local">Local Preview (localhost only)</button>`
      : "";

    openModal(
      "Owner Authentication",
      `
        <div class="studio-help-box">
          <strong>소유자 전용 편집 모드입니다.</strong>
          <p style="margin:6px 0 0;">방문자는 편집 화면을 열 수 없으며, <code>${esc(cfg.owner)}/${esc(cfg.repo)}</code> 저장소 쓰기 권한이 있는 GitHub 토큰으로 인증한 소유자만 편집 모드가 열립니다.</p>
          <ol>
            <li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">GitHub Fine-grained Token 생성 페이지</a>에서 <strong>Only select repositories</strong> → <code>${esc(cfg.owner)}/${esc(cfg.repo)}</code> 선택.</li>
            <li><strong>Repository permissions → Contents</strong>를 <strong>Read and write</strong>로 설정 후 발급.</li>
            <li>토큰(<code>github_pat_...</code>)은 이 브라우저의 <code>localStorage</code>에만 저장됩니다.</li>
          </ol>
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-auth-owner">Owner</label>
            <input type="text" id="st-auth-owner" value="${esc(cfg.owner)}" />
          </div>
          <div class="studio-field">
            <label for="st-auth-repo">Repository</label>
            <input type="text" id="st-auth-repo" value="${esc(cfg.repo)}" />
          </div>
        </div>
        <div class="studio-row-2">
          <div class="studio-field">
            <label for="st-auth-branch">Branch</label>
            <input type="text" id="st-auth-branch" value="${esc(cfg.branch)}" />
          </div>
          <div class="studio-field">
            <label for="st-auth-pat">Personal Access Token</label>
            <input type="password" id="st-auth-pat" placeholder="github_pat_..." autocomplete="off" />
          </div>
        </div>
        <div id="st-auth-status" style="font-size:0.8rem;color:var(--studio-danger);"></div>
      `,
      `
        ${localBtn}
        <button type="button" class="studio-btn" id="st-auth-cancel">Cancel</button>
        <button type="button" class="studio-btn is-primary" id="st-auth-unlock">Unlock Editor</button>
      `
    );

    const statusEl = modalEl.querySelector("#st-auth-status");
    const patInput = modalEl.querySelector("#st-auth-pat");
    const unlockBtn = modalEl.querySelector("#st-auth-unlock");
    const cancelBtn = modalEl.querySelector("#st-auth-cancel");
    const localPreviewBtn = modalEl.querySelector("#st-auth-local");
    const xBtn = modalEl.querySelector("#st-modal-x");

    const cancelAndStrip = () => {
      closeModal();
      stripEditParamFromUrl();
    };
    if (cancelBtn) cancelBtn.addEventListener("click", cancelAndStrip);
    if (xBtn) xBtn.addEventListener("click", cancelAndStrip);

    if (localPreviewBtn) {
      localPreviewBtn.addEventListener("click", () => {
        closeModal();
        unlockStudio();
      });
    }

    const attemptUnlock = async () => {
      const nextCfg = {
        owner: modalEl.querySelector("#st-auth-owner").value.trim(),
        repo: modalEl.querySelector("#st-auth-repo").value.trim(),
        branch: modalEl.querySelector("#st-auth-branch").value.trim() || "main",
      };
      const token = patInput.value.trim();
      if (!token) {
        statusEl.textContent = "GitHub 토큰을 입력해 주세요.";
        return;
      }
      unlockBtn.disabled = true;
      unlockBtn.textContent = "Verifying…";
      statusEl.style.color = "var(--text-secondary)";
      statusEl.textContent = "저장소 쓰기 권한을 확인하는 중…";
      try {
        await verifyWriteAccess(token, nextCfg);
        try {
          localStorage.setItem(GH_CONFIG_KEY, JSON.stringify(nextCfg));
          localStorage.setItem(GH_PAT_KEY, token);
        } catch {
          /* ignore */
        }
        sessionVerified = true;
        closeModal();
        unlockStudio();
        APP.showToast("Owner authenticated — Visual Studio unlocked");
      } catch (err) {
        statusEl.style.color = "var(--studio-danger)";
        statusEl.textContent = `❌ ${err.message}`;
      } finally {
        unlockBtn.disabled = false;
        unlockBtn.textContent = "Unlock Editor";
      }
    };

    unlockBtn.addEventListener("click", attemptUnlock);
    patInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        attemptUnlock();
      }
    });
    window.setTimeout(() => patInput.focus(), 80);
  }

  /* ------------------------------------------------------------------------
     Enter / Unlock / Exit Visual Studio
     ------------------------------------------------------------------------ */
  function unlockStudio() {
    if (isActive) return;
    isActive = true;
    isPreview = false;
    document.documentElement.classList.add("is-editing");
    document.documentElement.classList.remove("is-studio-preview");

    ensureStudioChrome();
    barEl.hidden = false;

    try {
      const savedDraft = localStorage.getItem(DRAFT_KEY);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && parsed.profile) {
          APP.setData(parsed);
          isDirty = true;
          APP.showToast("Restored local draft");
        }
      }
    } catch {
      /* ignore */
    }

    history = [clone(APP.getData())];
    historyIndex = 0;
    refreshEditableView();
    window.setTimeout(() => APP.refreshNavLens(), 200);
  }

  async function enter() {
    if (isActive) return;
    ensureModalContainer();

    if (sessionVerified) {
      unlockStudio();
      return;
    }

    const pat = getGhPat();
    if (pat) {
      try {
        await verifyWriteAccess(pat, getGhConfig());
        sessionVerified = true;
        unlockStudio();
        return;
      } catch {
        try {
          localStorage.removeItem(GH_PAT_KEY);
        } catch {
          /* ignore */
        }
        APP.showToast("저장된 토큰 검증에 실패했습니다. 다시 인증해 주세요.");
      }
    }

    openOwnerLockModal();
  }

  function exit() {
    if (!isActive) return;
    isActive = false;
    isPreview = false;
    document.documentElement.classList.remove("is-editing", "is-studio-preview");
    if (barEl) barEl.hidden = true;
    closePopover();
    closeModal();
    hideRteBar();
    APP.renderAll({ skipReveal: true });
    window.setTimeout(() => APP.refreshNavLens(), 200);
    stripEditParamFromUrl();
  }

  window.VISUAL_STUDIO = { enter, exit };
})();
