/**
 * MODUL: js/core/config.js
 * ANSVAR: Global konfiguration med Supabase-URL och publik anon-nyckel.
 * SUPABASE / DATA: Inga anrop (enbart anslutningskonstanter).
 * BEROENDEN: Laddas allra först i index.html och admin.html.
 * ANVÄNDS AV: api.js, auth.js, data.js, app.js och admin-core.js.
 */

const SUPABASE_URL = "https://xxvqvxzmxkyunswrqyxk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_BATAFPbp4ynSV0aLhkk9nA_9UMUQu3X";

const supabaseClient = typeof supabase !== "undefined"
  ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;



