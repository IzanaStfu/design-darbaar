"use strict";
/* Design Darbaar — AI Poster & Menu Cover Studio
   Pollinations Pay (BYOP): OAuth authorization-code flow with PKCE (S256).
   Docs: https://github.com/pollinations/pollinations/blob/main/BRING_YOUR_OWN_POLLEN.md
   The user's scoped sk_ key is kept in sessionStorage only (per Pollinations
   guidance) and sent only to gen.pollinations.ai. No secret ships in this code. */

const CFG = window.DESIGN_DARBAAR_CONFIG || {};
const APP_KEY = (CFG.APP_KEY || "").trim();
const REDIRECT_URI = (CFG.REDIRECT_URI || "").trim() ||
  (location.origin + location.pathname);
const AUTH_URL = "https://enter.pollinations.ai/authorize";
const TOKEN_URL = "https://enter.pollinations.ai/api/oauth/token";
const GEN_BASE = "https://gen.pollinations.ai";
const TEXT_MODEL = "openai/gpt-5.4-nano"; // cheap text model for prompt enhancing

const PRESETS = [
  { id: "menu-cover", icon: "✦", name: "Menu Cover",
    desc: "Fine-dine menu front cover artwork",
    sizes: [[1024, 1448, "Portrait A4-ish"], [1024, 1024, "Square"], [1448, 1024, "Landscape"]],
    template: (s, st) => `Luxury restaurant menu cover artwork for ${s}. ${st}. Ornate central emblem, decorative border frame, elegant composition with clear empty space in the centre for a title, no text, no letters, print-ready cover design` },
  { id: "poster", icon: "▤", name: "Restaurant Poster",
    desc: "Promo poster for offers & launches",
    sizes: [[1024, 1448, "Portrait poster"], [1024, 1024, "Square"], [1448, 1024, "Landscape banner"]],
    template: (s, st) => `Eye-catching restaurant promotional poster artwork for ${s}. ${st}. Hero dish photography style centrepiece, dramatic composition, space at top for a headline, no text, no letters` },
  { id: "logo", icon: "◆", name: "Logo",
    desc: "Emblem / monogram style mark",
    sizes: [[1024, 1024, "Square"], [1448, 1024, "Landscape"]],
    template: (s, st) => `Premium logo emblem design for ${s}. ${st}. Single centred symbol, clean vector style, symmetrical, isolated on a plain dark background, no text, no letters, no mockup` },
  { id: "instagram", icon: "▣", name: "Instagram Post",
    desc: "Scroll-stopping social creative",
    sizes: [[1024, 1024, "Square 1:1"], [1024, 1280, "Portrait 4:5"], [1024, 1820, "Story/Reel 9:16"]],
    template: (s, st) => `Instagram post creative for ${s}. ${st}. Bold focal subject, appetising and scroll-stopping, professional social media design, no text, no watermark` },
  { id: "wedding", icon: "❧", name: "Wedding Invite Art",
    desc: "Invitation background artwork",
    sizes: [[1024, 1448, "Portrait invite"], [1024, 1024, "Square"], [1448, 1024, "Landscape"]],
    template: (s, st) => `Elegant wedding invitation background artwork, ${s}. ${st}. Floral arch frame, romantic palace garden scene, soft glow, generous empty centre space for invitation text, no text, no letters, no people` },
  { id: "product", icon: "✦", name: "Product Shot",
    desc: "Studio product hero image",
    sizes: [[1024, 1024, "Square"], [1024, 1280, "Portrait 4:5"], [1448, 1024, "Landscape"]],
    template: (s, st) => `Professional studio product photograph of ${s}. ${st}. Hero product centred on a styled set, soft directional light, premium advertising quality, no text, no watermark` },
];

const $ = (id) => document.getElementById(id);
let activePreset = PRESETS[0];
let currentBlobUrl = null;
let currentPrompt = "";

/* ---------- auth (BYOP OAuth + PKCE) ---------- */
function getKey() { return sessionStorage.getItem("dd_api_key"); }
function setKey(k) {
  if (k) sessionStorage.setItem("dd_api_key", k);
  else sessionStorage.removeItem("dd_api_key");
  renderAuth();
}
function b64url(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function randomToken(bytes = 32) {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)).buffer);
}
async function connect() {
  const verifier = randomToken(48);
  const challenge = b64url(await crypto.subtle.digest(
    "SHA-256", new TextEncoder().encode(verifier)));
  const state = randomToken(16);
  sessionStorage.setItem("dd_pkce_verifier", verifier);
  sessionStorage.setItem("dd_oauth_state", state);
  const params = new URLSearchParams({
    response_type: "code",
    redirect_uri: REDIRECT_URI,
    scope: "profile usage",
    models: "image,text",
    budget: "5",
    expiry: "7",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  if (APP_KEY) params.set("client_id", APP_KEY);
  location.href = `${AUTH_URL}?${params}`;
}
async function handleCallback() {
  const q = new URLSearchParams(location.search);
  const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
  // Legacy fragment flow fallback (#api_key=sk_...)
  if (hash.get("api_key")) {
    setKey(hash.get("api_key"));
    history.replaceState(null, "", location.pathname);
    return;
  }
  if (hash.get("error") || q.get("error")) {
    showError("Pollinations connection was declined. You can try again anytime.");
    history.replaceState(null, "", location.pathname);
    return;
  }
  const code = q.get("code");
  if (!code) return;
  const expectedState = sessionStorage.getItem("dd_oauth_state");
  const verifier = sessionStorage.getItem("dd_pkce_verifier");
  history.replaceState(null, "", location.pathname);
  if (!verifier || (expectedState && q.get("state") !== expectedState)) {
    showError("Sign-in could not be verified (state mismatch). Please connect again.");
    return;
  }
  try {
    const body = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: REDIRECT_URI,
      code_verifier: verifier,
    });
    if (APP_KEY) body.set("client_id", APP_KEY);
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) {
      throw new Error(data.error_description || data.error ||
        `Token exchange failed (HTTP ${res.status})`);
    }
    setKey(data.access_token);
  } catch (e) {
    showError(`Could not finish connecting: ${e.message}`);
  } finally {
    sessionStorage.removeItem("dd_pkce_verifier");
    sessionStorage.removeItem("dd_oauth_state");
  }
}
function renderAuth() {
  const on = !!getKey();
  $("auth-status").textContent = on
    ? "Connected — spending your Pollen"
    : "Not connected";
  $("auth-status").classList.toggle("on", on);
  $("connect-btn").classList.toggle("hidden", on);
  $("disconnect-btn").classList.toggle("hidden", !on);
  const note = $("setup-note");
  if (!APP_KEY) {
    note.textContent = "Developer note: no App Key set in config.js yet — sign-in still works " +
      "(consent screen shows this site's hostname). Add a pk_ App Key for app-name branding.";
    note.classList.remove("hidden");
  } else {
    note.classList.add("hidden");
  }
}

/* ---------- UI ---------- */
function showError(msg) {
  const el = $("error");
  el.textContent = msg;
  el.classList.remove("hidden");
}
function clearError() { $("error").classList.add("hidden"); }
function setLoading(on, text) {
  $("stage-loading").classList.toggle("hidden", !on);
  if (text) $("loading-text").textContent = text;
  if (on) { $("stage-empty").classList.add("hidden"); $("result-img").classList.add("hidden"); }
  $("generate-btn").disabled = on;
  $("enhance-btn").disabled = on;
}
function renderPresets() {
  const box = $("presets");
  box.innerHTML = "";
  for (const p of PRESETS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "preset" + (p === activePreset ? " active" : "");
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", p === activePreset ? "true" : "false");
    b.innerHTML = `<span class="p-icon">${p.icon}</span>` +
      `<span class="p-name">${p.name}</span><span class="p-desc">${p.desc}</span>`;
    b.onclick = () => { activePreset = p; renderPresets(); renderSizes(); buildPrompt(); };
    box.appendChild(b);
  }
}
function renderSizes() {
  const sel = $("size");
  sel.innerHTML = "";
  for (const [w, h, label] of activePreset.sizes) {
    const o = document.createElement("option");
    o.value = `${w}x${h}`;
    o.textContent = `${label} · ${w}×${h}`;
    sel.appendChild(o);
  }
}
function buildPrompt() {
  const subject = $("subject").value.trim() || "a premium Lucknowi restaurant";
  $("prompt").value = activePreset.template(subject, $("style").value);
}

/* ---------- Pollinations calls ---------- */
function requireKey() {
  const k = getKey();
  if (!k) {
    showError("Connect your Pollinations account first — generation spends your own Pollen, so the app needs your approval.");
    $("connect-btn").focus();
    return null;
  }
  return k;
}
async function apiError(res) {
  let detail = "";
  try {
    const d = await res.json();
    detail = d.error?.message || d.error || d.message || "";
  } catch { /* non-JSON error body */ }
  if (res.status === 401 || res.status === 403) {
    setKey(null);
    return "Your Pollinations key expired or was revoked. Please connect again.";
  }
  if (res.status === 402) return "Not enough Pollen balance for this request. Top up or claim quests at enter.pollinations.ai, then retry.";
  return `Pollinations request failed (HTTP ${res.status})${detail ? ": " + detail : ""}`;
}
async function enhancePrompt() {
  clearError();
  const key = requireKey(); if (!key) return;
  setLoading(true, "Enhancing your prompt with a text model…");
  try {
    const res = await fetch(`${GEN_BASE}/v1/chat/completions`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: TEXT_MODEL,
        messages: [
          { role: "system", content: "You rewrite image-generation prompts for a design studio. Return ONLY the improved prompt: rich visual detail, composition, lighting, materials, colour palette. Keep any 'no text' instruction. Max 90 words." },
          { role: "user", content: `Design type: ${activePreset.name}. Prompt: ${$("prompt").value}` },
        ],
      }),
    });
    if (!res.ok) throw new Error(await apiError(res));
    const data = await res.json();
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("The text model returned an empty prompt. Try again.");
    $("prompt").value = text;
    setLoading(false);
    if (!currentBlobUrl) $("stage-empty").classList.remove("hidden");
    else $("result-img").classList.remove("hidden");
  } catch (e) {
    setLoading(false);
    if (!currentBlobUrl) $("stage-empty").classList.remove("hidden");
    else $("result-img").classList.remove("hidden");
    showError(e.message);
  }
}
async function generate(seed) {
  clearError();
  const key = requireKey(); if (!key) return;
  const prompt = $("prompt").value.trim();
  if (!prompt) { showError("Write a prompt first, or describe your subject above."); return; }
  const [w, h] = $("size").value.split("x").map(Number);
  const model = $("model").value;
  setLoading(true, `Generating with ${model.split("/").pop()}… this can take a few seconds.`);
  try {
    const params = new URLSearchParams({
      model, width: String(w), height: String(h),
      seed: String(seed ?? Math.floor(Math.random() * 1e9)),
    });
    const res = await fetch(
      `${GEN_BASE}/image/${encodeURIComponent(prompt)}?${params}`,
      { headers: { "Authorization": `Bearer ${key}` } });
    if (!res.ok) throw new Error(await apiError(res));
    const blob = await res.blob();
    if (!blob.type.startsWith("image/")) throw new Error("Pollinations did not return an image. Try again.");
    showResult(blob, prompt);
  } catch (e) {
    setLoading(false);
    if (!currentBlobUrl) $("stage-empty").classList.remove("hidden");
    else $("result-img").classList.remove("hidden");
    showError(e.message);
  }
}
function showResult(blob, prompt) {
  if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
  currentBlobUrl = URL.createObjectURL(blob);
  currentPrompt = prompt;
  const img = $("result-img");
  img.src = currentBlobUrl;
  setLoading(false);
  img.classList.remove("hidden");
  $("download-btn").classList.remove("hidden");
  $("variation-btn").classList.remove("hidden");
  saveHistory(blob, prompt);
}

/* ---------- history (browser-local) ---------- */
function loadHistory() {
  try { return JSON.parse(localStorage.getItem("dd_history") || "[]"); }
  catch { return []; }
}
function saveHistory(blob, prompt) {
  const reader = new FileReader();
  reader.onload = () => {
    const items = loadHistory();
    items.unshift({ img: reader.result, prompt, preset: activePreset.name, at: Date.now() });
    // Keep the newest 12; drop oldest until it fits the storage quota.
    while (items.length > 12) items.pop();
    while (items.length) {
      try { localStorage.setItem("dd_history", JSON.stringify(items)); break; }
      catch { items.pop(); }
    }
    renderHistory();
  };
  reader.readAsDataURL(blob);
}
function renderHistory() {
  const items = loadHistory();
  const box = $("history");
  box.innerHTML = "";
  $("history-empty").classList.toggle("hidden", items.length > 0);
  for (const it of items) {
    const fig = document.createElement("figure");
    const img = document.createElement("img");
    img.src = it.img; img.alt = it.prompt; img.loading = "lazy";
    const cap = document.createElement("figcaption");
    cap.textContent = it.preset;
    fig.append(img, cap);
    fig.title = it.prompt;
    fig.onclick = async () => {
      const blob = await (await fetch(it.img)).blob();
      if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
      currentBlobUrl = URL.createObjectURL(blob);
      currentPrompt = it.prompt;
      $("prompt").value = it.prompt;
      $("stage-empty").classList.add("hidden");
      const r = $("result-img");
      r.src = currentBlobUrl; r.classList.remove("hidden");
      $("download-btn").classList.remove("hidden");
      $("variation-btn").classList.remove("hidden");
    };
    box.appendChild(fig);
  }
}

/* ---------- wiring ---------- */
$("connect-btn").onclick = () => connect().catch((e) => showError(e.message));
$("disconnect-btn").onclick = () => setKey(null);
$("enhance-btn").onclick = enhancePrompt;
$("generate-btn").onclick = () => generate();
$("variation-btn").onclick = () => generate(Math.floor(Math.random() * 1e9));
$("download-btn").onclick = () => {
  if (!currentBlobUrl) return;
  const a = document.createElement("a");
  a.href = currentBlobUrl;
  a.download = `design-darbaar-${activePreset.id}-${Date.now()}.png`;
  a.click();
};
$("subject").addEventListener("input", buildPrompt);
$("style").addEventListener("change", buildPrompt);

renderPresets();
renderSizes();
buildPrompt();
renderHistory();
renderAuth();
handleCallback();
