const SUPABASE_URL = "https://xxvqvxzmxkyunswrqyxk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_BATAFPbp4ynSV0aLhkk9nA_9UMUQu3X";

const supabaseClient = typeof supabase !== "undefined"
  ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;


