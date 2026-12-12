(() => {
  const config = window.SRJ_CONFIG || {};
  const configured = config.SUPABASE_URL && config.SUPABASE_ANON_KEY &&
    !config.SUPABASE_URL.includes("YOUR_") && !config.SUPABASE_ANON_KEY.includes("YOUR_");
  const client = configured && window.supabase
    ? window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY)
    : null;

  const $ = (id) => document.getElementById(id);
  $("year").textContent = new Date().getFullYear();

  const nav = document.querySelector(".main-nav");
  $("mobileMenu").addEventListener("click", () => nav.classList.toggle("open"));
  nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));

  const audio = $("siteAudio");
  let isMuted = false;
  $("playPause").addEventListener("click", async () => {
    if (!audio.src) {
      $("trackStatus").textContent = "Add your soundtrack in the dashboard";
      return;
    }
    if (audio.paused) {
      try { await audio.play(); $("playPause").textContent = "Ⅱ"; $("trackStatus").textContent = "Now playing"; }
      catch { $("trackStatus").textContent = "Tap play to start"; }
    } else {
      audio.pause(); $("playPause").textContent = "▶"; $("trackStatus").textContent = "Paused";
    }
  });
  $("muteBtn").addEventListener("click", () => {
    isMuted = !isMuted; audio.muted = isMuted;
    $("muteBtn").textContent = isMuted ? "🔇" : "🔊";
    $("muteBtn").setAttribute("aria-label", isMuted ? "Unmute music" : "Mute music");
  });

  const view = $("imageViewer");
  let currentImages = [], currentIndex = 0, currentName = "";
  function openViewer(car) {
    currentImages = [
      ["Front", car.front_image], ["Rear", car.rear_image],
      ["Left", car.left_image], ["Right", car.right_image]
    ].filter(item => item[1]);
    currentIndex = 0; currentName = car.name || "CAR DESIGN";
    if (!currentImages.length) return;
    $("viewerCarName").textContent = currentName.toUpperCase();
    view.classList.add("open"); view.setAttribute("aria-hidden", "false");
    renderViewer();
  }
  function renderViewer() {
    const [label, src] = currentImages[currentIndex];
    $("viewerImage").src = src; $("viewerImage").alt = `${currentName} ${label} view`;
    $("viewerViewName").textContent = `${label.toUpperCase()} VIEW`;
    $("viewerCounter").textContent = `${String(currentIndex + 1).padStart(2,"0")} / ${String(currentImages.length).padStart(2,"0")}`;
    $("viewerDots").innerHTML = currentImages.map((_, i) => `<button class="viewer-dot ${i===currentIndex?"active":""}" aria-label="View ${i+1}" data-index="${i}"></button>`).join("");
    $("viewerDots").querySelectorAll("button").forEach(b => b.addEventListener("click", () => { currentIndex = Number(b.dataset.index); renderViewer(); }));
  }
  function closeViewer() { view.classList.remove("open"); view.setAttribute("aria-hidden", "true"); $("viewerImage").src = ""; }
  $("viewerClose").addEventListener("click", closeViewer);
  view.querySelector("[data-close-viewer]").addEventListener("click", closeViewer);
  $("viewerPrev").addEventListener("click", () => { currentIndex = (currentIndex - 1 + currentImages.length) % currentImages.length; renderViewer(); });
  $("viewerNext").addEventListener("click", () => { currentIndex = (currentIndex + 1) % currentImages.length; renderViewer(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeViewer(); });

  function renderCars(cars) {
    const grid = $("carGrid");
    $("designCount").textContent = `${cars.length} DESIGN${cars.length === 1 ? "" : "S"} IN THE GARAGE`;
    if (!cars.length) {
      grid.innerHTML = `<article class="empty-state"><div class="empty-icon">✦</div><h3>THE GARAGE IS WAITING</h3><p>Published livery designs will appear here.</p></article>`;
      return;
    }
    grid.innerHTML = "";
    cars.forEach(car => {
      const image = car.front_image || car.left_image || car.rear_image || car.right_image;
      const card = document.createElement("article");
      card.className = "car-card"; card.tabIndex = 0; card.setAttribute("role","button");
      card.innerHTML = `<div class="car-card-image">${image ? `<img src="${escapeAttr(image)}" alt="${escapeAttr(car.name)} livery" loading="lazy">` : ""}</div><div class="car-card-body"><small>${escapeHtml(car.category || "FORZA LIVERY")}</small><h3>${escapeHtml(car.name || "Untitled design")}</h3><p>${escapeHtml([car.year, car.manufacturer, car.model].filter(Boolean).join(" · "))}</p></div>`;
      card.addEventListener("click", () => openViewer(car));
      card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openViewer(car); }});
      grid.appendChild(card);
    });
  }
  function escapeHtml(v) { return String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function escapeAttr(v) { return escapeHtml(v); }

  async function loadPublicContent() {
    if (!client) {
      renderCars([]);
      $("trackStatus").textContent = "Connect Supabase to load your music";
      return;
    }
    const { data: cars, error } = await client.from("cars")
      .select("*").eq("published", true).order("created_at", { ascending: false });
    if (error) console.error("Could not load cars:", error.message);
    renderCars(cars || []);

    const { data: settings, error: settingsError } = await client.from("site_settings")
      .select("music_path,music_title").eq("id", 1).maybeSingle();
    if (!settingsError && settings?.music_path) {
      const { data: audioUrl } = client.storage.from("site-audio").getPublicUrl(settings.music_path);
      audio.src = audioUrl.publicUrl;
      $("trackTitle").textContent = settings.music_title || "SRJ VFX SOUNDTRACK";
      $("trackStatus").textContent = "Ready — press play";
    }
  }
  loadPublicContent();
})();
