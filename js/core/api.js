/**
 * MODUL: js/core/api.js
 * ANSVAR: Generell REST-klient mot Supabase (GET, UPSERT, PATCH, DELETE) med auth-stöd.
 * SUPABASE / DATA: Kommunicerar med samtliga tabeller och vyer via /rest/v1/.
 * BEROENDEN: SUPABASE_URL, SUPABASE_ANON_KEY (config.js), hamtaGiltigAccessToken() (auth.js).
 * ANVÄNDS AV: data.js, city-data.js, city-tools.js, city-import.js och chat.js.
 */

function hamtaApiToken() {
  return localStorage.getItem("foe_auth_token") || SUPABASE_ANON_KEY;
}

function byggApiHeaders(extra = {}) {
  return {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${hamtaApiToken()}`,
    ...extra
  };
}

async function supabaseRequest(path, { method = "GET", body, headers = {} } = {}) {
  const reqHeaders = byggApiHeaders(
    body !== undefined ? { "Content-Type": "application/json", ...headers } : headers
  );
  const res = await fetch(`${SUPABASE_URL}${path}`, {
    method,
    headers: reqHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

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

