# PlayGrid – Community Sports Ground / Facility Booking App

Societal project: local youth check availability and book shared sports grounds and courts.
Pure front end (HTML, CSS, JavaScript, Three.js from CDN). No install or build step.

## Run in VS Code
1. Install VS Code and open this folder (File > Open Folder).
2. Install the "Live Server" extension (VS Code will suggest it).
3. Right-click `index.html` > "Open with Live Server".
(Double-clicking `index.html` also works. You need internet for the 3D library and fonts.)

## Deploy on GitHub Pages
1. Create an empty public repository on github.com named `playgrid` (no README).
2. In the VS Code terminal (Terminal > New Terminal) run:
   git init
   git add .
   git commit -m "PlayGrid sports booking app"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/playgrid.git
   git push -u origin main
3. On GitHub: Settings > Pages > Source: "Deploy from a branch" > Branch: main, folder: / (root) > Save.
4. After 1-2 minutes the site is live at https://YOUR-USERNAME.github.io/playgrid/

## Notes
- Bookings are saved in the visitor's browser (localStorage). Different people do not see each other's bookings.
  For shared live bookings, connect a backend (Supabase, Firebase, or Node.js + Express + MySQL).
- Use the "Demo: switch admin view" button in the footer to try block mode and the admin desk.
- Sample facilities are in `js/app.js` (the `FAC` array). Government links are in the `GOV` array.
