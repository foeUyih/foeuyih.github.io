async function laddaMeddelanden() {
  const listaEl = document.getElementById("chatLista");
  if (!listaEl) return;

  const varldId = typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5";

  try {
    const url = `${SUPABASE_URL}/rest/v1/chatt?varld_id=eq.${varldId}&select=*&order=skapad_tid.desc&limit=30`;
    const svar = await fetch(url, {
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`
      }
    });
    if (!svar.ok) throw new Error();
    const meddelanden = await svar.json();

    if (meddelanden.length === 0) {
      listaEl.innerHTML = `<p style='color:#94a3b8;'>Inga meddelanden för ${varldId.toUpperCase()} ännu. Bli först med att skriva!</p>`;
      return;
    }

    listaEl.innerHTML = meddelanden.map(m => {
      const tidStr = m.skapad_tid
        ? new Date(m.skapad_tid).toLocaleString("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
        : "";
      return `
        <div class="chat-msg">
          <div class="chat-meta"><strong>${escapeHtml(m.namn)}</strong> • <span>${escapeHtml(tidStr)}</span></div>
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

  const varldId = typeof hamtaValdVarld === "function" ? hamtaValdVarld() : "se5";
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
  const sparadVarld = localStorage.getItem("foe_vald_varld");
  if (sparadVarld && document.getElementById("varldVal")) {
    document.getElementById("varldVal").value = sparadVarld;
  }
  laddaMeddelanden();
});
