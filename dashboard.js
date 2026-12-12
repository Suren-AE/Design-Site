(() => {
  const cfg = window.SRJ_CONFIG || {};
  const ready = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_URL.includes("YOUR_") && !cfg.SUPABASE_ANON_KEY.includes("YOUR_");
  const db = ready && window.supabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  const $ = id => document.getElementById(id);
  let currentUser = null;
  const status = (id, text) => $(id).textContent = text;

  async function requireAdmin() {
    if (!db) { alert("Connect Supabase first. See README.md."); location.href = "login.html"; return false; }
    const { data: sessionData } = await db.auth.getSession();
    const user = sessionData.session?.user;
    if (!user) { location.href = "login.html"; return false; }
    const { data: profile } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role !== "admin") { await db.auth.signOut(); location.href = "login.html"; return false; }
    currentUser = user; return true;
  }
  async function uploadImage(file, folder) {
    if (!file) return null;
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g,"");
    const path = `${currentUser.id}/${folder}/${crypto.randomUUID()}.${ext}`;
    const { error } = await db.storage.from("car-images").upload(path, file, { upsert:false, contentType:file.type });
    if (error) throw error;
    return db.storage.from("car-images").getPublicUrl(path).data.publicUrl;
  }
  async function loadDesigns() {
    const { data, error } = await db.from("cars").select("*").order("created_at",{ascending:false});
    if (error) { $("designList").textContent = error.message; return; }
    $("designList").innerHTML = "";
    if (!data.length) { $("designList").textContent = "No designs yet."; return; }
    data.forEach(car => {
      const row = document.createElement("div"); row.className = "design-row";
      const info = document.createElement("div"); info.innerHTML = `<strong></strong><small></small>`;
      info.querySelector("strong").textContent = car.name;
      info.querySelector("small").textContent = `${car.published ? "Published" : "Draft"} · ${car.manufacturer || ""} ${car.model || ""}`;
      const actions = document.createElement("div");
      const edit = document.createElement("button"); edit.className="delete-btn"; edit.textContent="EDIT"; edit.style.marginRight="6px";
      edit.addEventListener("click", () => fillForm(car));
      const del = document.createElement("button"); del.className="delete-btn"; del.textContent="DELETE";
      del.addEventListener("click", async () => { if (!confirm(`Delete "${car.name}"?`)) return; const {error}=await db.from("cars").delete().eq("id",car.id); if(error) alert(error.message); else loadDesigns(); });
      actions.append(edit,del); row.append(info,actions); $("designList").append(row);
    });
  }
  function fillForm(car) {
    $("carId").value=car.id; $("carName").value=car.name||""; $("manufacturer").value=car.manufacturer||"";
    $("model").value=car.model||""; $("carYear").value=car.year||""; $("category").value=car.category||"";
    $("description").value=car.description||""; $("featured").checked=!!car.featured; $("published").checked=!!car.published;
    status("carStatus","Editing existing design. Choose only the images you want to replace.");
    window.scrollTo({top:0,behavior:"smooth"});
  }
  $("carForm").addEventListener("submit", async e => {
    e.preventDefault(); status("carStatus","Uploading images and saving...");
    try {
      const id = $("carId").value;
      const payload = { name:$("carName").value.trim(), manufacturer:$("manufacturer").value.trim(), model:$("model").value.trim(),
        year:$("carYear").value.trim(), category:$("category").value.trim(), description:$("description").value.trim(),
        featured:$("featured").checked, published:$("published").checked };
      for (const [field,input,folder] of [["front_image","frontImage","front"],["rear_image","rearImage","rear"],["left_image","leftImage","left"],["right_image","rightImage","right"]]) {
        const file=$(input).files[0];
        if (file) payload[field]=await uploadImage(file,folder);
      }
      if (id) { const {error}=await db.from("cars").update(payload).eq("id",id); if(error) throw error; }
      else {
        for (const field of ["front_image","rear_image","left_image","right_image"]) if (!payload[field]) throw new Error("Please choose all four car view images for a new design.");
        const {error}=await db.from("cars").insert(payload); if(error) throw error;
      }
      $("carForm").reset(); $("carId").value=""; status("carStatus","Design saved successfully."); await loadDesigns();
    } catch(err) { status("carStatus",err.message || "Could not save design."); }
  });
  $("musicForm").addEventListener("submit", async e => {
    e.preventDefault(); status("musicStatus","Updating soundtrack...");
    try {
      const file=$("musicFile").files[0]; let musicPath;
      if (file) {
        const ext=(file.name.split(".").pop()||"mp3").toLowerCase().replace(/[^a-z0-9]/g,"");
        musicPath=`${currentUser.id}/${crypto.randomUUID()}.${ext}`;
        const {error}=await db.storage.from("site-audio").upload(musicPath,file,{upsert:false,contentType:file.type});
        if(error) throw error;
      } else {
        const {data:existing}=await db.from("site_settings").select("music_path").eq("id",1).maybeSingle();
        musicPath=existing?.music_path;
        if(!musicPath) throw new Error("Choose an audio file to upload.");
      }
      const {error}=await db.from("site_settings").upsert({id:1,music_path:musicPath,music_title:$("musicTitle").value.trim()||"SRJ VFX Soundtrack"});
      if(error) throw error;
      status("musicStatus","Soundtrack updated. It will be available on the public website.");
    } catch(err) { status("musicStatus",err.message || "Could not update soundtrack."); }
  });
  $("logout").addEventListener("click", async()=>{if(db) await db.auth.signOut();location.href="index.html";});
  (async()=>{if(await requireAdmin()) await loadDesigns();})();
})();
