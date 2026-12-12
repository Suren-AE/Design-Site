(() => {
  const cfg = window.SRJ_CONFIG || {};
  const ready = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_URL.includes("YOUR_") && !cfg.SUPABASE_ANON_KEY.includes("YOUR_");
  const db = ready && window.supabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const form = document.getElementById("loginForm"), message = document.getElementById("loginMessage"), button = document.getElementById("loginButton");
  form.addEventListener("submit", async e => {
    e.preventDefault(); message.textContent = "";
    if (!db) { message.textContent = "Login is not configured yet."; return; }
    button.disabled = true; button.textContent = "PLEASE WAIT...";
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const { data, error } = await db.auth.signInWithPassword({ email, password });
    if (error) { message.textContent = "Unable to sign in. Check your details."; button.disabled = false; button.textContent = "LOGIN"; return; }
    const { data: profile, error: profileError } = await db.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    if (profileError || profile?.role !== "admin") {
      await db.auth.signOut();
      message.textContent = "Unable to sign in. Check your details.";
      button.disabled = false; button.textContent = "LOGIN"; return;
    }
    window.location.href = "dashboard.html";
  });
})();
