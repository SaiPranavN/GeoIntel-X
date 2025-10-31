
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

const SUPABASE_URL = "https://idzjveqskzyasqoldrqe.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imlkemp2ZXFza3p5YXNxb2xkcnFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkxNDczMTAsImV4cCI6MjA3NDcyMzMxMH0.sFH7BGp5mWf5yth-3SweNBpoXLhMpR-3U2FUEiUGe8s";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const SIGNUP_ENDPOINT = `${SUPABASE_URL}/auth/v1/signup`;

const $ = id => document.getElementById(id);
const registerBtn = $("registerBtn");
const copyBtn = $("copyBtn");
const statusEl = $("status");
const genPwEl = $("generatedPassword");
const passwordArea = $("passwordArea");

function makeUUID(){
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    return Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2,'0')).join('');
  }
  return 'pw-' + Math.random().toString(36).slice(2);
}

function showStatus(msg, color=""){
  statusEl.textContent = msg;
  statusEl.style.color = color;
  console.info(msg);
}

async function signup(){
  const nameInput = $("name").value.trim();
  const emailInput = $("email").value.trim();
  if (!emailInput) { showStatus("Please enter an email."); return; }
  if (!nameInput) { showStatus("Please enter your name."); return; }

  const password = makeUUID();
  genPwEl.value = password;
  passwordArea.hidden = false;

  const name = nameInput;

  const redirectTo = window.location.origin;

  showStatus("Registering...");
  registerBtn.disabled = true;

  try {
    const { data, error } = await supabase.auth.signUp({
      email: emailInput,
      password: password,
      options: {
        data: {
          name: name
        },
        emailRedirectTo: redirectTo
      }
    });

    console.log("supabase.auth.signUp result:", { data, error });
    if (!error) {
      showStatus("Registered! Check your email and click the confirmation link.", "#b8ffc9");
      registerBtn.disabled = false;
      return;
    }
    console.warn("supabase-js signUp error:", error);
  } catch (e) {
    console.warn("supabase.auth.signUp threw an exception:", e);
  }

  
  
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
      return;
    }

    showStatus("Registered! Check your email and click the confirmation link.", "#b8ffc9");
  } catch (err) {
    console.error("Direct signup failed:", err);
    showStatus("Network error: " + (err.message || err), "#ff8b8b");
  } finally {
    registerBtn.disabled = false;
  }
}

registerBtn.addEventListener("click", () => signup());

copyBtn.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(genPwEl.value);
    copyBtn.textContent = "Copied!";
    setTimeout(()=> (copyBtn.textContent = "Copy"), 1400);
  } catch (e) {
    copyBtn.textContent = "Failed";
  }
});