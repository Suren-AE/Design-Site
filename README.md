# SRJ VFX — Forza Livery Portfolio

A responsive HTML/CSS/JavaScript portfolio starter with:
- Cinematic black, white and electric-purple racing styling.
- SRJ VFX text mark fixed at the top-left (replace with your exact transparent logo asset when ready).
- Public Home / Cars / About navigation; no visible admin link.
- Four-image car viewer (front, rear, left, right).
- Background music player with play/pause and mute.
- Normal-looking login page at `login.html`.
- Admin-only dashboard at `dashboard.html`.
- Supabase authentication, database and storage integration.

## 1. Configure Supabase

1. Create a Supabase project.
2. Open **Project Settings → API** and copy the Project URL and public anon key.
3. Put those two values in `config.js`.
   - The anon key is intended for browser use.
   - NEVER put a `service_role` key in this website.
4. Open Supabase **SQL Editor** and run `setup.sql`.
5. In Supabase **Authentication → Users**, create your account.
6. Copy your account UUID, replace `YOUR_AUTH_USER_UUID` at the bottom of `setup.sql`, and run the promotion SQL comment as a real SQL statement:
   ```sql
   insert into public.profiles (id, role)
   values ('YOUR_AUTH_USER_UUID', 'admin')
   on conflict (id) do update set role = 'admin';
   ```
7. Disable public sign-ups in Supabase Authentication settings if you want only accounts you create to exist.

## 2. Run locally

Because the site loads Supabase and browser modules from CDNs, serve the folder with a local web server rather than opening `index.html` as a file.

For example, with Python installed:
```bash
python -m http.server 8000
```
Then open `http://localhost:8000`.

## 3. Deploy to GitHub Pages

Upload the contents of this folder to a new GitHub repository. In the repository, open **Settings → Pages**, choose deployment from the `main` branch and `/ (root)`, then save.

Use HTTPS for the published site. Add your deployed site URL to Supabase Authentication → URL Configuration if you later add password recovery or other email-based auth flows.

## 4. Admin workflow

- Visit `login.html` directly. The public navigation intentionally has no login/admin link.
- Sign in with your Supabase account.
- Only an account with `profiles.role = 'admin'` can reach the dashboard.
- Upload all four car images when creating a new design.
- Edit a design and choose only the image files you want to replace.
- Upload a soundtrack in the dashboard. The public site's player reads the active track from `site_settings`.

## 5. Important notes / current starter limitations

- The public website and admin panel are real frontend pages, but they need your own Supabase project configuration and SQL setup before login, uploads and dynamic content work.
- This starter uses public storage URLs for public portfolio images and audio. Do not upload private files to these buckets.
- Audio autoplay is restricted by browsers. Visitors must press Play once; the player then loops the uploaded track. Mute is available.
- The logo in this starter is a text placeholder. Replace it with your own clean transparent logo image file to reproduce your exact uploaded mark.
- Uploaded files are not automatically deleted from storage when a car record is deleted; remove unused assets from Supabase Storage when needed.
- For a production launch, consider adding image size limits, file type validation, password recovery, and more robust storage cleanup.
