const SUPABASE_URL = "https://supabase.co";
const SUPABASE_ANON_KEY = "DIN_PUBLIKA_ANON_NYCKEL_HAR";

const supabaseClient = (typeof supabase !== "undefined" && !SUPABASE_URL.includes("DIN-PROJEKT-ID"))
  ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;
