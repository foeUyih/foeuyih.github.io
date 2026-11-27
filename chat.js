const CHAT_API_URL = "https://script.google.com/macros/s/AKfycbxI31anjFM-qbaQZ5k0geof_yFzIKldXMIJ_J1_Zl6D48QDgQOyOJg6QwcNrEQvpFsd7Q/exec";

async function laddaMeddelanden() {
  const listaEl = document.getElementById("chatLista");
  if (!listaEl) return;

  if (CHAT_API_URL.includes("https://script.google.com/macros/s/AKfycbxI31anjFM-qbaQZ5k0geof_yFzIKldXMIJ_J1_Zl6D48QDgQOyOJg6QwcNrEQvpFsd7Q/exec")) {
    listaEl.innerHTML = "<p style='color:#94a3b8;'>Klistra in din Apps Script-länk i chat.js för att aktivera lagchatten.</p>";
    return;
  }

  try {
    const svar = await fetch(CHAT_API_URL);
    const meddelanden = await svar.json();

    if (meddelanden.length === 0) {
      listaEl.innerHTML = "<p style='color:#94a3b8;'>Inga meddelanden ännu. Bli först med att skriva!</p>";
      return;
    }

    listaEl.innerHTML = meddelanden.slice(0, 25).map(m => `
      <div class="chat-msg">
        <div class="chat-meta"><strong>${escapeHtml(m.namn)}</strong> • <span>${escapeHtml(m.tid)}</span></div>
        <div class="chat-body">${escapeHtml(m.text)}</div>
      </div>
    `).join("");
  } catch (e) {
    listaEl.innerHTML = "<p style='color:#ef4444;'>Kunde inte ladda meddelanden just nu.</p>";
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
