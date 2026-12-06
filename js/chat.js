const CHAT_API_URL = "https://script.google.com/macros/s/AKfycbw-OrX_eq_6_JDXZQt9JFETmpWNgeoEO2EwWakJ0hrfv7r9-RDV5BNHL0FatKjZCRfVrw/exec";

async function laddaMeddelanden() {
  const listaEl = document.getElementById("chatLista");
  if (!listaEl) return;

  const varldId = typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5";
  const arKamp = varldId === "kamp";
  const filter = arKamp ? "" : `varld_id=eq.${varldId}&`;

  try {
    const url = `${SUPABASE_URL}/rest/v1/chatt?${filter}select=*&order=skapad_tid.desc&limit=30`;
    const svar = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    if (!svar.ok) throw new Error();
    const meddelanden = await svar.json();

    if (meddelanden.length === 0) {
      listaEl.innerHTML = `<p style='color:#94a3b8;'>Inga meddelanden för ${arKamp ? "Sverige" : varldId.toUpperCase()} ännu. Bli först med att skriva!</p>`;
      return;
    }

    listaEl.innerHTML = meddelanden.map(m => {
      const tidStr = m.skapad_tid
        ? new Date(m.skapad_tid).toLocaleString("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
        : "";
      const tagg = arKamp && m.varld_id ? ` [${escapeHtml(m.varld_id.toUpperCase())}]` : "";
      return `
        <div class="chat-msg">
          <div class="chat-meta"><strong>${escapeHtml(m.namn)}${tagg}</strong> • <span>${escapeHtml(tidStr)}</span></div>
          <div class="chat-body">${escapeHtml(m.meddelande)}</div>
        </div>`;
    }).join("");
  } catch {
    listaEl.innerHTML = "<p style='color:#ef4444;'>Kunde inte ladda meddelanden just nu.</p>";
  }
}

async function skickaMeddelande() {
  const namnEl = document.getElementById("chatNamn");
  const textEl = document.getElementById("chatText");
  const btn = document.getElementById("chatBtn");

  const namn = namnEl.value.trim() || "Anonym";
  const meddelande = textEl.value.trim();
  if (!meddelande) return;

  const valt = typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5";
  const varldId = valt === "kamp" ? "se5" : valt;
  localStorage.setItem("foe_chat_namn", namn);

  btn.disabled = true;
  btn.textContent = "Skickar...";

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/chatt`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ varld_id: varldId, namn, meddelande })
    });

    if (!res.ok) throw new Error();
    textEl.value = "";
    await laddaMeddelanden();
  } catch {
    alert("Kunde inte skicka meddelandet just nu.");
  } finally {
    btn.disabled = false;
    btn.textContent = "📨 Skicka";
  }
}

async function skickaMeddelande() {
  const namnEl = document.getElementById("chatNamn");
  const textEl = document.getElementById("chatText");
  const btn = document.getElementById("chatBtn");

  const namn = namnEl.value.trim() || "Anonym";
  const text = textEl.value.trim();
  if (!text) return;

  localStorage.setItem("foe_chat_namn", namn);

  btn.disabled = true;
  btn.textContent = "Skickar...";

  try {
    await fetch(CHAT_API_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ namn, text })
    });

    textEl.value = "";
    setTimeout(() => {
      laddaMeddelanden();
      btn.disabled = false;
      btn.textContent = "📨 Skicka";
    }, 1000);
  } catch (e) {
    btn.disabled = false;
    btn.textContent = "📨 Skicka";
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

window.addEventListener("DOMContentLoaded", () => {
  const sparatNamn = localStorage.getItem("foe_chat_namn");
  if (sparatNamn && document.getElementById("chatNamn")) {
    document.getElementById("chatNamn").value = sparatNamn;
  }
  laddaMeddelanden();
});
