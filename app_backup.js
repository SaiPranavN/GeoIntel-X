// app.js (type="module")
// Uses Supabase JS client via ESM CDN, with robust fallback to REST to ensure exact payload format.

import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

/* ---------------------------- CONFIG ---------------------------- */
/* Provided by you earlier — these are the client (anon) values */
const SUPABASE_URL = "https://idzjveqskzyasqoldrqe.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlkemp2ZXFza3p5YXNxb2xkcnFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkxNDczMTAsImV4cCI6MjA3NDcyMzMxMH0.sFH7BGp5mWf5yth-3SweNBpoXLhMpR-3U2FUEiUGe8s";
/* ---------------------------------------------------------------- */

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const SIGNUP_ENDPOINT = `${SUPABASE_URL}/auth/v1/signup`;

/* DOM helpers */
const $ = id => document.getElementById(id);
const registerBtn = $("registerBtn");
// const quickBtn = $("quickBtn"); // <-- RECTIFIED: Removed, as it's commented out in HTML
const copyBtn = $("copyBtn");
const statusEl = $("status");
const genPwEl = $("generatedPassword");
const passwordArea = $("passwordArea");

/* Secure UUID generation */
function makeUUID(){
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    return Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2,'0')).join('');
  }
  return 'pw-' + Math.random().toString(36).slice(2);
}

/* UI helpers */
function showStatus(msg, color=""){
  statusEl.textContent = msg;
  statusEl.style.color = color;
  console.info(msg);
}

/* Primary signup function */
async function signup(){
  const nameInput = $("name").value.trim();
  const emailInput = $("email").value.trim();
  if (!emailInput) { showStatus("Please enter an email."); return; }
  if (!nameInput) { showStatus("Please enter your name."); return; }

  // generate password
  const password = makeUUID();
  genPwEl.value = password;
  passwordArea.hidden = false;

  const name = nameInput;

  // RECTIFIED: Point to the main page (index.html) to use the toast notification
  const redirectTo = window.location.origin;

  showStatus("Registering...");
  registerBtn.disabled = true;
  // quickBtn.disabled = true; // <-- RECTIFIED: Removed

  /* 1) Preferred: try supabase-js signUp call (v2 style) */
  try {
    // supabase.auth.signUp signature varies across versions; this shape works for many v2 builds:
    const { data, error } = await supabase.auth.signUp(
      { email: emailInput, password },
      { data: { name }, redirectTo }
    );

    console.log("supabase.auth.signUp result:", { data, error });
    if (!error) {
      // RECTIFIED: Updated success message
      showStatus("Registered! Check your email and click the confirmation link.", "#b8ffc9");
      registerBtn.disabled = false;
      // quickBtn.disabled = false; // <-- RECTIFIED: Removed
      return;
    }
    // if error exists, we will fallback below
    console.warn("supabase-js signUp error:", error);
  } catch (e) {
    console.warn("supabase.auth.signUp threw an exception:", e);
  }

  /* 2) Fallback: direct REST POST to /auth/v1/signup sending EXACT JSON shape required */
  try {
    const payload = {
      email: emailInput,
      password,
      data: { name },
      redirect_to: redirectTo
    };

    const res = await fetch(SIGNUP_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_ANON_KEY,
        "Authorization": `Bearer ${SUPABASE_ANON_KEY}`
      },
      body: JSON.stringify(payload)
    });

    const json = await res.json();
    console.log("REST signup response:", res.status, json);

    if (!res.ok) {
      const msg = json?.error_description || json?.error || JSON.stringify(json);
      showStatus("Signup failed: " + msg, "#ff8b8b");
      registerBtn.disabled = false;
      // quickBtn.disabled = false; // <-- RECTIFIED: Removed
      return;
    }

    // RECTIFIED: Updated success message
    showStatus("Registered! Check your email and click the confirmation link.", "#b8ffc9");
  } catch (err) {
    console.error("Direct signup failed:", err);
    showStatus("Network error: " + (err.message || err), "#ff8b8b");
  } finally {
    registerBtn.disabled = false;
    // quickBtn.disabled = false; // <-- RECTIFIED: Removed
  }
}

/* Wire buttons */
registerBtn.addEventListener("click", () => signup());
// quickBtn.addEventListener("click", () => signup("quick")); // <-- RECTIFIED: Removed

/* Copy password */
copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(genPwEl.value);
    copyBtn.textContent = "Copied!";
    setTimeout(()=> (copyBtn.textContent = "Copy"), 1400);
  } catch (e) {
    copyBtn.textContent = "Failed";
  }
});