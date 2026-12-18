# ĀCHĀRA 2.1.0 — Teacher Mode / Gyro Ball source module

This is an incremental React/TypeScript integration for the existing app, not a new app or standalone mockup. It uses the actual old source archive's route layout, original Copilot asset, laboratory component interfaces and original dark gradient values. Only a small Teacher button is added to the Student Home header, plus the teacher route and GlobalCopilot exclusion so the new board has one assistant.

## Install safely

1. Extract this ZIP in Downloads. Run the installer against the real local source directory (edit the path if it has moved):

```bash
cd "$HOME/Downloads/ACHARA_TEACHER_2_1_0"
python3 install_teacher.py "$HOME/Downloads/ACHARA_KEEP_SAFE/achara-v3.6.1-advanced" "$HOME/Downloads/ACHARA_2.1.0_TEACHER"
```

The destination must not exist. The installer validates known integration anchors before copying; if the latest source differs, it stops without altering the original. If it stops, share the error and the relevant source files (without secrets). Do not force the patch.

2. `cd "$HOME/Downloads/ACHARA_2.1.0_TEACHER"`. Create a local `.env` with the URL and publishable key of a separate, configured Supabase test project, following your existing app's environment template. A blank Supabase project alone will not supply the existing schema, authentication, functions, or LiveKit configuration. Do not connect the new copy to production data just to test the UI. No `.env` or Netlify site ID is copied. Review any inherited hard-coded service URLs and sitemap/canonical URL constants.
3. If your project has a lockfile, use `npm ci`; otherwise use `npm install`. Run `npm run dev -- --port 8081`. Sign in, then select Teacher on Home. The fullscreen request is made during the user click, with an in-board manual control if rejected.
4. After local testing, build with `npm run build`. Use a **new** Netlify project when you are ready. Do not link or deploy this to `achara-edu.netlify.app`. The original project, backend and website are not modified by this installer.

## Implemented source features

- Protected `/teacher` route, opens directly to a full-window blank/resumed board, no teacher dashboard on entry. Actual fullscreen requires browser permission.
- Responsive blackboard/whiteboard/green board, pointer-based ink, colour, pen width, eraser, undo/redo, clear; capped canvas resolution for low-end devices.
- IndexedDB autosave, named saved copies, open/delete saved boards, export ink PNG (transparent ink only, not entire composed board), JSON export (includes object references, not file bytes). File bytes remain local; import/download/delete PNG/JPEG/WebP/GIF/PDF/plain text, 30 MB per file. PDF preview depends on browser PDF support. Files and boards are scoped to authenticated user ID within this browser origin, **not encrypted or a security boundary**. Teachers using a shared account share that account's local files. Never store student records or confidential files on a public shared board. Browser storage can be evicted; download important resources separately.
- Collapsed draggable original mascot Gyro Ball, six radial branches, pinned tools, saved position, click/tap outside on writing canvas to collapse, menu via lower-left button. Keyboard Enter/Space toggles ball. Branches: Suggestions, 3D Models, Graphs, Simulations, Resources, Copilot. Suggestions rank available resources using typed lesson topic and inserted text. No automatic ink-to-text claim.
- Click or drag listed resources onto board; drag header, resize lower-right, remove. Local graph templates for sine/cosine, quadratic, linear with parameter controls. Ideal DC Ohm's law simulation. Lazy-load existing WebGL laboratory scene and chemistry lookup; reuse its orbit, inspect, zoom, labels/isolate features. Animated stages for supported models. Up to two simultaneously active 3D objects and 24 objects total to limit memory. Stage/parameters saved, camera orientation remains viewer-local. Existing anatomy and scientific accuracy depend on the actual installed lab source and asset availability.
- Copilot calls the existing `copilot-chat` function with explicit submitted text and typed topic; existing VoiceButton and speech functions loaded only when used. Nothing speaks automatically. Insert explanation or text labels on request. AI functions require a configured backend and internet; their correctness is not guaranteed. No new AI keys in source.
- Exit Board opens a compact workspace: Open Smartboard, existing online meetings route, local subject files, board settings, return to Student Mode. Existing meetings provide the current student/teacher link; no new authorization or cloud lesson-sharing protocol is introduced.

## Important outstanding items / limits

This is the first implementation increment, not the entire approved production feature set. The latest full app was not available in this environment. No full app build, touch hardware/browser interaction test, or live AI/meeting integration test was completed. The installer was checked against the earlier supplied source structure, and TypeScript syntax transpilation was checked. Test on the actual device before publishing.

Automatic handwriting recognition/context detection, teacher-approved cross-device lesson sharing, institutional classroom registration and role-based access, per-teacher private folders, native system-wide device storage, downloadable model asset packs, PDF annotations, full-composition export/import, arbitrary equation parser, broader subject-specific resources, semantic zoom beyond current library models, and automatic voice-based tool insertion are not implemented in this increment. These need explicit additional work and testing. Current suggestions are deterministic keyword matches, not handwriting AI. No changes to guest access, themes, original pages or backend are bundled beyond the minimal teacher entry/route integration. A local folder is not an authentication boundary; do not give students privileged backend access by adding a client-side role toggle.

## Acceptance checklist

- Home looks unchanged apart from Teacher entry. Original app routes continue to work.
- Teacher entry goes straight to board; fullscreen fallback works. Exit shows only teacher workspace controls.
- Mouse, pen and finger draw; eraser, undo/redo, resizing and reload preserve ink.
- Ball moves and stays closed by default; tap expands branches; favourites persist.
- Type 'heart' in Suggestions, insert existing anatomy scene; verify labels and model render on actual smartboard. Try graph parameters and virtual circuit.
- Import a local PDF/image; confirm file persists after refresh and is not uploaded. Export ink and JSON and download attachments.
- Test saved copies, account switch, low storage and offline scenarios. Network error should not stop local writing.
- Test existing Copilot and meetings on the isolated backend. No cloud calls needed for ordinary board writing/graphs/locally stored files.
