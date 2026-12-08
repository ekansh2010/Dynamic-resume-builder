"use strict";

/* ------------------------------------------------------------------ *
 * Résumé Builder
 * One state object drives both the editor and the A4 preview.
 * Everything the user types is escaped before it reaches the DOM.
 * ------------------------------------------------------------------ */

const STORAGE_KEY = "resumeBuilder:v2";
const LEGACY_KEY = "resumeData";
const PAGE_W = 794;   // A4 at 96 dpi
const PAGE_H = 1123;

const ACCENTS = [
  { name: "Ink", value: "#1f2937" },
  { name: "Navy", value: "#1e3a8a" },
  { name: "Teal", value: "#0f766e" },
  { name: "Forest", value: "#166534" },
  { name: "Wine", value: "#9f1239" },
  { name: "Rust", value: "#b45309" },
];

const LIST_SECTIONS = {
  experience: {
    title: "Experience",
    addLabel: "Add experience",
    blank: { role: "", company: "", location: "", start: "", end: "", current: false, bullets: "" },
    label: (it) => [it.role, it.company].filter(Boolean).join(" · ") || "New position",
    fields: [
      { key: "role", label: "Job title", placeholder: "Software Engineering Intern" },
      { key: "company", label: "Company", placeholder: "Acme Corp" },
      { key: "start", label: "Start", placeholder: "Jun 2025", half: true },
      { key: "end", label: "End", placeholder: "Aug 2025", half: true, disabledBy: "current" },
      { key: "current", label: "I currently work here", type: "checkbox" },
      { key: "location", label: "Location", placeholder: "City · Remote" },
      { key: "bullets", label: "What you did", type: "bullets",
        placeholder: "One achievement per line. Start with a verb and include a number where you can.\nCut report generation time from 2 hours to 10 minutes by…" },
    ],
  },
  education: {
    title: "Education",
    addLabel: "Add education",
    blank: { degree: "", school: "", start: "", end: "", score: "" },
    label: (it) => [it.degree, it.school].filter(Boolean).join(" · ") || "New entry",
    fields: [
      { key: "degree", label: "Degree / course", placeholder: "B.Tech, Computer Science" },
      { key: "school", label: "Institution", placeholder: "University name" },
      { key: "start", label: "Start", placeholder: "2023", half: true },
      { key: "end", label: "End", placeholder: "2027", half: true },
      { key: "score", label: "Grade", placeholder: "CGPA 8.6 / 10" },
    ],
  },
  projects: {
    title: "Projects",
    addLabel: "Add project",
    blank: { name: "", tech: "", link: "", bullets: "" },
    label: (it) => it.name || "New project",
    fields: [
      { key: "name", label: "Project name", placeholder: "Expense Tracker" },
      { key: "tech", label: "Built with", placeholder: "React, Node.js, PostgreSQL" },
      { key: "link", label: "Link", placeholder: "github.com/username/project", type: "url" },
      { key: "bullets", label: "Highlights", type: "bullets", placeholder: "One point per line." },
    ],
  },
  achievements: {
    title: "Achievements & certifications",
    addLabel: "Add achievement",
    blank: { title: "", issuer: "", date: "", detail: "" },
    label: (it) => it.title || "New achievement",
    fields: [
      { key: "title", label: "Title", placeholder: "Finalist, Smart India Hackathon 2025" },
      { key: "issuer", label: "Issued by", placeholder: "Ministry of Education", half: true },
      { key: "date", label: "Date", placeholder: "Dec 2025", half: true },
      { key: "detail", label: "Details (optional)", type: "bullets", rows: 2, placeholder: "One line of context, e.g. top 5 of 1,200 teams." },
    ],
  },
};

/** Résumé sections in their default order. The user can reorder them. */
const ORDER_KEYS = ["summary", "experience", "projects", "education", "achievements", "skills"];

const PERSONAL_FIELDS = [
  { key: "name", label: "Full name", placeholder: "Your full name", autocomplete: "name" },
  { key: "headline", label: "Headline", placeholder: "Full-stack developer" },
  { key: "email", label: "Email", placeholder: "you@example.com", type: "email", half: true, autocomplete: "email" },
  { key: "phone", label: "Phone", placeholder: "Your phone number", type: "tel", half: true, autocomplete: "tel" },
  { key: "location", label: "Location", placeholder: "City, Country", half: true },
  { key: "link", label: "Website / LinkedIn / GitHub", placeholder: "github.com/username", half: true },
];

/* ----------------------------- state ----------------------------- */

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

function emptyState() {
  return {
    version: 2,
    template: "classic",
    accent: ACCENTS[1].value,
    personal: { name: "", headline: "", email: "", phone: "", location: "", link: "" },
    summary: "",
    experience: [],
    education: [],
    projects: [],
    achievements: [],
    skills: [],
    order: [...ORDER_KEYS],
  };
}

/** Coerce anything (saved data, imported files) into a valid state object. */
function normalize(raw) {
  const s = emptyState();
  if (!raw || typeof raw !== "object") return s;
  const str = (v) => (typeof v === "string" ? v : v == null ? "" : String(v));

  if (["classic", "modern", "compact"].includes(raw.template)) s.template = raw.template;
  if (ACCENTS.some((a) => a.value === raw.accent)) s.accent = raw.accent;
  for (const k of Object.keys(s.personal)) s.personal[k] = str(raw.personal?.[k]);
  s.summary = str(raw.summary);
  if (Array.isArray(raw.order)) {
    const known = [...new Set(raw.order.filter((k) => ORDER_KEYS.includes(k)))];
    s.order = [...known, ...ORDER_KEYS.filter((k) => !known.includes(k))];
  }
  s.skills = Array.isArray(raw.skills) ? raw.skills.map(str).map((x) => x.trim()).filter(Boolean).slice(0, 60) : [];

  for (const [key, cfg] of Object.entries(LIST_SECTIONS)) {
    const list = Array.isArray(raw[key]) ? raw[key] : [];
    s[key] = list.slice(0, 30).map((item) => {
      const out = { id: uid() };
      for (const [f, def] of Object.entries(cfg.blank)) {
        out[f] = typeof def === "boolean" ? Boolean(item?.[f]) : str(item?.[f]);
      }
      return out;
    });
  }
  return s;
}

/** The first version of this app stored a flat object under "resumeData". */
function migrateLegacy(old) {
  return normalize({
    personal: { name: old.name, email: old.email, phone: old.phone },
    summary: old.summary,
    skills: old.skills,
    experience: (old.experiences || []).map((e) => ({ role: e.role, company: e.company, start: e.duration })),
  });
}

function load() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return normalize(JSON.parse(saved));
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) return migrateLegacy(JSON.parse(legacy));
  } catch {
    /* corrupted or blocked storage: start fresh */
  }
  return emptyState();
}

let state = load();
let saveTimer = null;

function save() {
  clearTimeout(saveTimer);
  setSaveState("Saving…");
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setSaveState("Saved in this browser");
    } catch {
      setSaveState("Couldn't save: browser storage is blocked");
    }
  }, 350);
}

function isEmpty(s = state) {
  return !Object.values(s.personal).some(Boolean) && !s.summary && !s.skills.length &&
    !s.experience.length && !s.education.length && !s.projects.length && !s.achievements.length;
}

/* ---------------------------- helpers ---------------------------- */

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Strip a leading bullet character the user typed, but not the "**" of bold text.
const lines = (text) => String(text || "").split("\n").map((l) => l.replace(/^\s*(?:[-•–]|\*(?!\*))\s*/, "").trim()).filter(Boolean);
// Escape first, then allow **bold**. The markers can only wrap already-escaped text.
const rich = (text) => esc(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

function dateRange(it) {
  const end = it.current ? "Present" : it.end;
  return [it.start, end].filter(Boolean).join(" – ");
}

function href(link) {
  const l = link.trim();
  if (!l) return "";
  if (/^mailto:|^https?:\/\//i.test(l)) return l;
  return `https://${l}`;
}

function setSaveState(text) {
  $("#saveState").textContent = text;
}

let toastTimer;
/** Show a short message, optionally with one action button such as Undo. */
function toast(msg, action) {
  const t = $("#toast");
  t.replaceChildren(document.createTextNode(msg));
  if (action) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "toast__action";
    b.textContent = action.label;
    b.addEventListener("click", () => {
      t.hidden = true;
      action.run();
    });
    t.append(b);
  }
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), action ? 6000 : 2600);
}

/* ----------------------------- editor ---------------------------- */

function fieldHTML(f, value, attrs) {
  const id = `f-${attrs.replace(/[^a-z0-9]+/gi, "-")}-${f.key}`;
  const data = `${attrs} data-field="${f.key}"`;

  if (f.type === "checkbox") {
    return `<label class="check full"><input type="checkbox" id="${id}" ${data} ${value ? "checked" : ""}> <span>${esc(f.label)}</span></label>`;
  }
  const common = `id="${id}" ${data} placeholder="${esc(f.placeholder || "")}" ${f.autocomplete ? `autocomplete="${f.autocomplete}"` : ""}`;
  const control = f.type === "bullets" || f.type === "textarea"
    ? `<textarea ${common} rows="${f.rows || (f.type === "bullets" ? 4 : 5)}">${esc(value)}</textarea>`
    : `<input type="${f.type || "text"}" ${common} value="${esc(value)}">`;
  const hint = f.type === "bullets" ? `<p class="hint hint--start">One point per line. Wrap words in **double asterisks** to bold them.</p>` : "";
  return `<div class="field ${f.half ? "" : "full"}"><label for="${id}">${esc(f.label)}</label>${control}${hint}</div>`;
}

function sectionShell(key, title, body, { count, open = true } = {}) {
  const pos = state.order.indexOf(key);
  const tools = pos === -1 ? "" : `
        <span class="item__tools section__tools">
          <button type="button" class="icon-btn" data-move-section="-1" data-key="${key}" aria-label="Move ${esc(title)} section up" title="Move section up" ${pos === 0 ? "disabled" : ""}>↑</button>
          <button type="button" class="icon-btn" data-move-section="1" data-key="${key}" aria-label="Move ${esc(title)} section down" title="Move section down" ${pos === state.order.length - 1 ? "disabled" : ""}>↓</button>
        </span>`;
  return `
    <details class="section" data-section="${key}" ${open ? "open" : ""}>
      <summary>
        <span class="section__title">${esc(title)}</span>
        ${count != null ? `<span class="badge">${count}</span>` : ""}
        ${tools}
        <span class="chev" aria-hidden="true"></span>
      </summary>
      <div class="section__body">${body}</div>
    </details>`;
}

function renderEditor() {
  const openState = {};
  document.querySelectorAll("#editor details[data-section]").forEach((d) => (openState[d.dataset.section] = d.open));
  const openItems = new Set([...document.querySelectorAll("#editor details.item[open]")].map((d) => d.dataset.id));
  const isOpen = (k, def = true) => (k in openState ? openState[k] : def);

  const personal = `<div class="grid">${PERSONAL_FIELDS.map((f) => fieldHTML(f, state.personal[f.key], `data-bind="personal"`)).join("")}</div>`;

  const summary = `
    <div class="field full">
      <label for="f-summary">Two or three sentences about who you are and what you're looking for</label>
      <textarea id="f-summary" data-bind="summary" rows="4" maxlength="600"
        placeholder="Final-year CS student who has shipped three full-stack apps…">${esc(state.summary)}</textarea>
      <p class="hint"><span id="summaryCount">${state.summary.length}</span>/600</p>
    </div>`;

  const sections = {};
  for (const [key, cfg] of Object.entries(LIST_SECTIONS)) {
    const items = state[key].map((it, i) => `
      <details class="item" data-id="${it.id}" ${openItems.has(it.id) ? "open" : ""}>
        <summary>
          <span class="item__label" data-label-for="${it.id}">${esc(cfg.label(it))}</span>
          <span class="item__tools">
            <button type="button" class="icon-btn" data-move="-1" data-list="${key}" data-index="${i}" aria-label="Move up" ${i === 0 ? "disabled" : ""}>↑</button>
            <button type="button" class="icon-btn" data-move="1" data-list="${key}" data-index="${i}" aria-label="Move down" ${i === state[key].length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" class="icon-btn danger" data-remove data-list="${key}" data-index="${i}" aria-label="Delete">✕</button>
          </span>
        </summary>
        <div class="grid">
          ${cfg.fields.map((f) => fieldHTML(f, it[f.key], `data-list="${key}" data-index="${i}"`)).join("")}
        </div>
      </details>`).join("");

    const body = `
      ${items || `<p class="empty">Nothing here yet.</p>`}
      <button type="button" class="btn btn--dashed" data-add="${key}">+ ${esc(cfg.addLabel)}</button>`;
    sections[key] = sectionShell(key, cfg.title, body, { count: state[key].length, open: isOpen(key, state[key].length > 0 || key === "experience") });
  }

  const skills = `
    <div class="chips" id="skillChips">
      ${state.skills.map((s, i) => `<span class="chip">${esc(s)}<button type="button" data-remove-skill="${i}" aria-label="Remove ${esc(s)}">✕</button></span>`).join("")}
    </div>
    <form class="skill-add" id="skillForm">
      <label class="sr-only" for="skillInput">Add a skill</label>
      <input id="skillInput" type="text" placeholder="Type a skill and press Enter. Commas add several." autocomplete="off">
      <button type="submit" class="btn btn--ghost">Add</button>
    </form>`;

  sections.summary = sectionShell("summary", "Summary", summary, { open: isOpen("summary") });
  sections.skills = sectionShell("skills", "Skills", skills, { count: state.skills.length, open: isOpen("skills") });

  // Editor sections follow the résumé's section order, so what you see on the left matches the page.
  $("#editor").innerHTML = sectionShell("personal", "Personal details", personal, { open: isOpen("personal") }) +
    state.order.map((k) => sections[k]).join("");

  syncDisabled();
}

function syncDisabled() {
  document.querySelectorAll('#editor input[data-field="current"]').forEach((cb) => {
    const end = $(`#editor input[data-list="${cb.dataset.list}"][data-index="${cb.dataset.index}"][data-field="end"]`);
    if (end) {
      end.disabled = cb.checked;
      end.placeholder = cb.checked ? "Present" : "Aug 2025";
    }
  });
}

function onEditorInput(e) {
  const el = e.target;
  const value = el.type === "checkbox" ? el.checked : el.value;

  if (el.dataset.bind === "summary") {
    state.summary = value;
    $("#summaryCount").textContent = value.length;
  } else if (el.dataset.bind === "personal") {
    state.personal[el.dataset.field] = value;
  } else if (el.dataset.list) {
    const item = state[el.dataset.list][Number(el.dataset.index)];
    item[el.dataset.field] = value;
    const label = $(`[data-label-for="${item.id}"]`);
    if (label) label.textContent = LIST_SECTIONS[el.dataset.list].label(item);
    if (el.dataset.field === "current") syncDisabled();
  } else {
    return;
  }
  schedulePreview();
  save();
}

function onEditorClick(e) {
  const btn = e.target.closest("button");
  if (!btn) return;

  if (btn.dataset.add) {
    const key = btn.dataset.add;
    const item = { id: uid(), ...structuredClone(LIST_SECTIONS[key].blank) };
    state[key].push(item);
    commit();
    const details = $(`details.item[data-id="${item.id}"]`);
    details.open = true;
    details.querySelector("input, textarea")?.focus();
    return;
  }

  if (btn.dataset.moveSection) {
    e.preventDefault(); // keep <summary> from toggling
    const { key, moveSection } = btn.dataset;
    const i = state.order.indexOf(key);
    const j = i + Number(moveSection);
    if (j < 0 || j >= state.order.length) return;
    [state.order[i], state.order[j]] = [state.order[j], state.order[i]];
    commit();
    const again = $(`[data-move-section="${moveSection}"][data-key="${key}"]`);
    (again && !again.disabled ? again : $(`[data-move-section="${-moveSection}"][data-key="${key}"]`))?.focus();
    return;
  }

  if (btn.dataset.move || btn.hasAttribute("data-remove")) {
    e.preventDefault(); // keep <summary> from toggling
    const list = state[btn.dataset.list];
    const i = Number(btn.dataset.index);
    if (btn.dataset.move) {
      const j = i + Number(btn.dataset.move);
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
    } else {
      const key = btn.dataset.list;
      const removed = list.splice(i, 1)[0];
      toast(`Deleted “${LIST_SECTIONS[key].label(removed)}”`, {
        label: "Undo",
        run: () => {
          state[key].splice(Math.min(i, state[key].length), 0, removed);
          commit();
        },
      });
    }
    commit();
    return;
  }

  if (btn.dataset.removeSkill != null) {
    state.skills.splice(Number(btn.dataset.removeSkill), 1);
    commit();
    $("#skillInput")?.focus();
  }
}

function onSkillSubmit(e) {
  if (e.target.id !== "skillForm") return;
  e.preventDefault();
  const input = $("#skillInput");
  const incoming = input.value.split(",").map((s) => s.trim()).filter(Boolean);
  if (!incoming.length) return;
  const have = new Set(state.skills.map((s) => s.toLowerCase()));
  const fresh = incoming.filter((s) => !have.has(s.toLowerCase()) && have.add(s.toLowerCase()));
  if (!fresh.length) {
    toast("That skill is already on the list");
    return;
  }
  state.skills.push(...fresh);
  commit();
  $("#skillInput").focus();
}

/** Structural change: re-render editor + preview and save. */
function commit() {
  renderEditor();
  renderPreview();
  save();
}

/* ----------------------------- preview --------------------------- */

const SECTION_TITLES = { summary: "Profile", experience: "Experience", education: "Education", projects: "Projects", achievements: "Achievements", skills: "Skills" };

function contactItems(p) {
  return [
    p.email && `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`,
    p.phone && `<span>${esc(p.phone)}</span>`,
    p.location && `<span>${esc(p.location)}</span>`,
    p.link && `<a href="${esc(href(p.link))}">${esc(p.link.replace(/^https?:\/\//, ""))}</a>`,
  ].filter(Boolean);
}

function entryHTML(head, sub, dates, bullets) {
  const items = lines(bullets);
  return `
    <div class="r-entry">
      <div class="r-entry__head">
        <h3>${head}</h3>
        ${dates ? `<span class="r-dates">${esc(dates)}</span>` : ""}
      </div>
      ${sub ? `<p class="r-sub">${sub}</p>` : ""}
      ${items.length ? `<ul>${items.map((b) => `<li>${rich(b)}</li>`).join("")}</ul>` : ""}
    </div>`;
}

const blocks = {
  summary: (s) => (s.summary.trim() ? `<p class="r-summary">${rich(s.summary.trim())}</p>` : ""),
  experience: (s) => s.experience
    .filter((e) => e.role || e.company)
    .map((e) => entryHTML(esc(e.role || e.company), e.role ? [esc(e.company), esc(e.location)].filter(Boolean).join(" · ") : esc(e.location), dateRange(e), e.bullets))
    .join(""),
  education: (s) => s.education
    .filter((e) => e.degree || e.school)
    .map((e) => entryHTML(esc(e.degree || e.school), [e.degree ? esc(e.school) : "", esc(e.score)].filter(Boolean).join(" · "), dateRange(e), ""))
    .join(""),
  projects: (s) => s.projects
    .filter((p) => p.name)
    .map((p) => entryHTML(
      `${esc(p.name)}${p.link ? ` <a class="r-link" href="${esc(href(p.link))}">${esc(p.link.replace(/^https?:\/\//, ""))}</a>` : ""}`,
      esc(p.tech), "", p.bullets))
    .join(""),
  achievements: (s) => s.achievements
    .filter((a) => a.title)
    .map((a) => entryHTML(esc(a.title), esc(a.issuer), a.date, a.detail))
    .join(""),
  skills: (s, style = "inline") => {
    if (!s.skills.length) return "";
    return style === "tags"
      ? `<ul class="r-tags">${s.skills.map((k) => `<li>${esc(k)}</li>`).join("")}</ul>`
      : `<p class="r-skills">${s.skills.map(esc).join("<span class=\"dot\"> · </span>")}</p>`;
  },
};

function section(key, html) {
  return html ? `<section class="r-section r-${key}"><h2>${SECTION_TITLES[key]}</h2>${html}</section>` : "";
}

function headerHTML(p, placeholder) {
  return `
    <header class="r-header">
      <h1 class="${placeholder ? "is-placeholder" : ""}">${esc(p.name || "Your Name")}</h1>
      ${p.headline ? `<p class="r-headline">${esc(p.headline)}</p>` : ""}
      ${contactItems(p).length ? `<p class="r-contact">${contactItems(p).join("")}</p>` : ""}
    </header>`;
}

function renderResume(s) {
  const placeholder = !s.personal.name;
  if (isEmpty(s)) {
    return `${headerHTML(s.personal, true)}
      <div class="r-empty">
        <p>Your résumé will appear here as you type.</p>
        <p>Start with your name on the left, or use <strong>More → Load example résumé</strong> to see a finished one.</p>
      </div>`;
  }

  if (s.template === "modern") {
    // Short sections go in the side column; both columns keep the user's order.
    const SIDE = ["skills", "education"];
    const side = s.order.filter((k) => SIDE.includes(k)).map((k) => section(k, blocks[k](s, "tags"))).join("");
    const main = s.order.filter((k) => !SIDE.includes(k)).map((k) => section(k, blocks[k](s))).join("");
    return `${headerHTML(s.personal, placeholder)}
      <div class="r-columns"><div class="r-main">${main}</div><aside class="r-side">${side}</aside></div>`;
  }

  return headerHTML(s.personal, placeholder) + s.order.map((k) => section(k, blocks[k](s))).join("");
}

let previewFrame = 0;
function schedulePreview() {
  cancelAnimationFrame(previewFrame);
  previewFrame = requestAnimationFrame(renderPreview);
}

function renderPreview() {
  const page = $("#page");
  page.className = `page t-${state.template}`;
  page.style.setProperty("--accent", state.accent);
  page.innerHTML = renderResume(state);

  document.querySelectorAll("#templatePicker [data-template]").forEach((b) => {
    const on = b.dataset.template === state.template;
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-checked", on);
  });
  document.querySelectorAll("#accentPicker [data-accent]").forEach((b) => {
    const on = b.dataset.accent === state.accent;
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-checked", on);
  });
  fitPage();
}

function fitPage() {
  const page = $("#page");
  const frame = $("#pageFrame");
  const scroll = $("#stageScroll");
  const available = scroll.clientWidth - 48;
  const scale = Math.min(1, Math.max(0.3, available / PAGE_W));
  const height = Math.max(PAGE_H, page.scrollHeight);
  page.style.transform = `scale(${scale})`;
  frame.style.width = `${PAGE_W * scale}px`;
  frame.style.height = `${height * scale}px`;

  const pages = Math.ceil((page.scrollHeight - 4) / PAGE_H);
  page.classList.toggle("is-multipage", pages > 1);
  const note = $("#pageNote");
  note.hidden = pages <= 1;
  note.textContent = `This runs to ${pages} pages when printed. Most early-career résumés fit on one: try the Compact template, or trim older entries.`;
}

/* ----------------------------- actions --------------------------- */

const SAMPLE = {
  template: "classic",
  accent: "#1e3a8a",
  personal: {
    name: "Your Name",
    headline: "Full-stack developer · Final-year B.Tech CSE",
    email: "name@example.com",
    phone: "+00 00000 00000",
    location: "City, Country",
    link: "github.com/username",
  },
  summary: "Final-year computer science student who has shipped three full-stack web apps used by real people. Comfortable across React, Node.js and PostgreSQL, and happiest turning a slow manual process into a tool. Looking for a graduate software engineering role from June 2027.",
  experience: [
    {
      role: "Software Engineering Intern", company: "Example Fintech Co.", location: "City", start: "May 2026", end: "Jul 2026",
      bullets: "Built a CSV import flow in React that let finance teams upload 5,000-row bank statements, replacing manual entry.\nAdded server-side validation in Node.js that caught 14% of malformed rows before they reached the ledger.\nWrote Playwright tests for the reconciliation screens, raising coverage on the module from 31% to 78%.",
    },
    {
      role: "Web Development Intern", company: "Example EdTech Co.", location: "Remote", start: "Dec 2025", end: "Feb 2026",
      bullets: "Rebuilt the class-booking page, cutting load time from **4.2s to 1.3s** on mid-range Android phones.\nShipped an attendance dashboard used by 40 teachers across three cities.",
    },
  ],
  projects: [
    {
      name: "SpendWise", tech: "Next.js, PostgreSQL, Prisma", link: "github.com/username/spendwise",
      bullets: "Expense tracker with budgets, charts and CSV export; 120 monthly active users from my college.\nJWT auth with HTTP-only cookies and per-user row ownership checks on every API route.",
    },
    {
      name: "Campus Lost & Found", tech: "React Native, Firebase", link: "",
      bullets: "Mobile app for reporting lost items on campus; returned 60+ items in its first semester.",
    },
  ],
  education: [
    { degree: "B.Tech, Computer Science and Engineering", school: "Example Institute of Technology", start: "2023", end: "2027", score: "CGPA 8.7 / 10" },
    { degree: "Class XII (CBSE)", school: "Example Senior Secondary School", start: "", end: "2023", score: "92.4%" },
  ],
  achievements: [
    { title: "Finalist, Smart India Hackathon 2025", issuer: "Ministry of Education", date: "Dec 2025", detail: "Top 5 of 1,200 teams in the fintech track." },
    { title: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services", date: "Mar 2026", detail: "" },
  ],
  skills: ["JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Express", "PostgreSQL", "MongoDB", "Git", "Docker", "REST APIs", "Playwright"],
};

/** Replace the whole résumé, keeping the old one so the toast can offer Undo. */
function setState(next, message, undoable = false) {
  const previous = structuredClone(state);
  state = normalize(next);
  commit();
  if (!message) return;
  toast(message, undoable ? { label: "Undo", run: () => setState(previous, "Restored") } : undefined);
}

function exportJSON() {
  const name = (state.personal.name || "resume").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: `${name}-resume.json` });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast("Exported. Import this file later to pick up where you left off.");
}

function importJSON(file) {
  if (!file) return;
  if (file.size > 1_000_000) return toast("That file is too large to be a résumé export.");
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || typeof data !== "object" || !("personal" in data || "name" in data)) throw new Error();
      setState("personal" in data ? data : migrateLegacy(data), "Résumé imported", !isEmpty());
    } catch {
      toast("Couldn't read that file. Choose a .json file exported from this app.");
    }
  };
  reader.readAsText(file);
}

function downloadPDF() {
  if (isEmpty()) return toast("Add some details first. There's nothing to export yet.");
  const previous = document.title;
  document.title = `${state.personal.name || "Resume"} - Resume`;   // becomes the default PDF file name
  const restore = () => {
    document.title = previous;
    fitPage();
    window.removeEventListener("afterprint", restore);
  };
  window.addEventListener("afterprint", restore);
  $("#page").style.transform = "none";
  window.print();
}

function runAction(action) {
  closeMenu();
  switch (action) {
    case "pdf": return downloadPDF();
    case "export": return exportJSON();
    case "import": return $("#importFile").click();
    case "sample":
      return setState(SAMPLE, "Example loaded. Edit anything on the left.", !isEmpty());
    case "reset":
      if (isEmpty()) return toast("It's already empty.");
      return setState(emptyState(), "Résumé cleared", true);
  }
}

/* -------------------------- menu + tabs -------------------------- */

function closeMenu() {
  $("#moreMenu").hidden = true;
  $("#moreBtn").setAttribute("aria-expanded", "false");
}

function setView(view) {
  $("#workspace").dataset.view = view;
  document.querySelectorAll(".tab").forEach((t) => {
    const on = t.dataset.view === view;
    t.classList.toggle("is-active", on);
    t.setAttribute("aria-selected", on);
  });
  if (view === "preview") fitPage();
}

/* ------------------------------ init ----------------------------- */

function init() {
  $("#accentPicker").innerHTML = ACCENTS.map((a) =>
    `<button type="button" role="radio" class="swatch" data-accent="${a.value}" style="--c:${a.value}" aria-label="${a.name}" title="${a.name}"></button>`
  ).join("");

  const editor = $("#editor");
  editor.addEventListener("input", onEditorInput);
  editor.addEventListener("change", (e) => e.target.type === "checkbox" && onEditorInput(e));
  editor.addEventListener("click", onEditorClick);
  editor.addEventListener("submit", onSkillSubmit);

  $("#templatePicker").addEventListener("click", (e) => {
    const b = e.target.closest("[data-template]");
    if (b) { state.template = b.dataset.template; renderPreview(); save(); }
  });
  $("#accentPicker").addEventListener("click", (e) => {
    const b = e.target.closest("[data-accent]");
    if (b) { state.accent = b.dataset.accent; renderPreview(); save(); }
  });

  document.addEventListener("click", (e) => {
    const actionEl = e.target.closest("[data-action]");
    if (actionEl) return runAction(actionEl.dataset.action);
    if (e.target.closest("#moreBtn")) {
      const menu = $("#moreMenu");
      menu.hidden = !menu.hidden;
      $("#moreBtn").setAttribute("aria-expanded", String(!menu.hidden));
      return;
    }
    if (!e.target.closest(".menu")) closeMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMenu();
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") { e.preventDefault(); downloadPDF(); }
  });

  $("#importFile").addEventListener("change", (e) => {
    importJSON(e.target.files[0]);
    e.target.value = "";
  });

  document.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => setView(t.dataset.view)));
  new ResizeObserver(() => fitPage()).observe($("#stageScroll"));
  document.fonts?.ready.then(fitPage);

  renderEditor();
  renderPreview();
  setSaveState(isEmpty() ? "" : "Saved in this browser");
}

init();
