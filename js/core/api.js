/**
 * MODUL: js/core/api.js
 * ANSVAR: Generell REST-klient mot Supabase (GET, UPSERT, PATCH, DELETE) med auth-stöd.
 * SUPABASE / DATA: Kommunicerar med samtliga tabeller och vyer via /rest/v1/.
 * BEROENDEN: SUPABASE_URL, SUPABASE_ANON_KEY (config.js), hamtaGiltigAccessToken() (auth.js).
 * ANVÄNDS AV: data.js, city-data.js, city-tools.js, city-import.js och chat.js.
 */

function hamtaApiToken() {
  try {
    const s1 = JSON.parse(localStorage.getItem("foe_supabase_session") || "null");
    if (s1?.access_token) return s1.access_token;
    const s2 = JSON.parse(localStorage.getItem("foe_supabase_admin_session") || "null");
    if (s2?.access_token) return s2.access_token;
  } catch {}
  return localStorage.getItem("foe_auth_token") || SUPABASE_ANON_KEY;
}

async function hamtaFarskApiToken() {
  if (typeof hamtaGiltigAccessToken === "function") {
    try {
      const t = await hamtaGiltigAccessToken();
      if (t) return t;
    } catch {}
  }
  return hamtaApiToken();
}

function byggApiHeaders(extra = {}, token = null) {
  const bearer = token || hamtaApiToken();
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${bearer}`,
    ...extra
  };
}

async function supabaseRequest(path, { method = "GET", body, headers = {} } = {}) {
  const token = await hamtaFarskApiToken();
  const byggReq = t => ({
    method,
    headers: byggApiHeaders(body !== undefined ? { "Content-Type": "application/json", ...headers } : headers, t),
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  let res = await fetch(`${SUPABASE_URL}${path}`, byggReq(token));

  // Om personlig token nyligen löpt ut (401) och funktion för förnyelse finns -> förnya & försök 1 gång till
  if (res.status === 401 && token !== SUPABASE_ANON_KEY && typeof hamtaGiltigAccessToken === "function") {
    try {
      const nyToken = await hamtaGiltigAccessToken(true);
      if (nyToken && nyToken !== token) {
        res = await fetch(`${SUPABASE_URL}${path}`, byggReq(nyToken));
      }
    } catch {}
  }

  const text = await res.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); } catch { data = text; }
  }
  if (!res.ok) {
    const msg = (data && (data.message || data.error_description || data.msg)) || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

function supabaseGet(tabellQuery) {
  return supabaseRequest(`/rest/v1/${tabellQuery}`);
}

function supabaseUpsert(tabell, onConflict, rader) {
  return supabaseRequest(`/rest/v1/${tabell}?on_conflict=${encodeURIComponent(onConflict)}`, {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=representation" },
    body: rader
  });
}

function supabaseDelete(tabellFilter) {
  return supabaseRequest(`/rest/v1/${tabellFilter}`, { method: "DELETE" });
}
