# EditForge — your all-in-one edit panel for After Effects 2026

142 one-click tools in one dockable panel: shakes, transitions, time warps / velocity, CC looks, text animations, watermarks, decorations, overlays, SFX, beat sync, a searchable browser for your 557 `.ffx` presets, and everyday tools.

## Install (any Windows PC)

Everything (code, fonts, sound effects and songs) is inside this one `EditForge` folder, so you can zip it and send it.

1. Put the `EditForge` folder somewhere permanent (for example `Documents\EditForge`).
2. Double-click **Install EditForge.bat**. It adds the panel to every After Effects 2023+ install and installs the fonts. No admin needed.
3. **Restart After Effects**.
4. **Edit ▸ Preferences ▸ Scripting & Expressions**, then tick **Allow Scripts to Write Files and Access Network**. This lets the panel save favourites and settings.
5. **Window ▸ EditForge.jsx**, then dock it wherever you like.

The panel loads straight from this folder. If you move the folder, run **Install EditForge.bat** again.

## The three controls at the top

| Control | What it does |
|---|---|
| **Length** | Length in frames of shakes, transitions and time effects (quick buttons 6 / 8 / 12 / 18 / 24). |
| **Strength** | Scales every effect from 25% to 300% (shake size, blur, zoom, RGB split, CC amount, etc.). |
| **Apply to** | *New adjustment layer* (default) creates a tagged adjustment layer at the playhead. *Selected layers* puts the effect directly on your selected layers. |
| **Pro plugins** | Uses your installed plugins when they look better: Sapphire **S_Shake**, **Deep Glow 2**, **Twixtor Pro**, **RSMB**. Turn it off to use stock AE effects only. |

Everything is one undo step (Ctrl+Z), and every effect is named `EF …` with live sliders, so you can tweak anything afterwards in Effect Controls.

## Sections

**♥ Favorites**: **Ctrl+click** any tool button in any section to pin it here (Ctrl+click again to unpin). Favourited buttons show a ★ everywhere. Presets you star in *My Presets* appear below as one-click buttons. You can also pin from *Search all* with the ★ Favorite button. Favourites are saved between sessions.

**★ Creator Packs**: recipes rebuilt from YouTube tutorials, each credited to its creator (the button says who, and the tooltip names the tutorial). With **Pro** on, they use the creator's exact plugins (Video Copilot Twitch, Sapphire S_Shake / S_BlurMoCurves / S_Flicker, BCC Directional Blur). With it off, you get a stock-AE twin.

| Creator | Presets | Where to put the playhead |
|---|---|---|
| **MJ7 Aep** | Hard Shake (Twitch 200→0 in 15f + S_Shake + BCC blur + S_Flicker) | start of the clip |
| **rdylt09** | Twitch Shake, Smooth Y Shake, X Shake (both with his "shake-out" at the clip end), Clip Zoom-In, Panning, Flicker, Fade Flow, Ghost Zoom, Blur Shake | start of the clip (select the clip so timing follows it) |
| **AfridiAE** | Smooth Shake (springy −300 → 50 → −30 → 0 drop + blur + brightness flash) | start of the clip |
| **theRichy** | Spike Shake, Skew Shake, Turbulent Shake | **on the cut** (peaks there) |
| **Ron_4K** | Soft Twitch, Hard Twitch (build up 10f before the cut) | **on the cut** |
| **Bart_VFX** | Snappy Zoom (fast hit + overlapping slow zoom), Camera Float (wiggle 1,8 / rot 1,0.3), Speed-Matched Slide | on the beat / cut |
| **jayd3nfx** | Mograph Depth Rig (select PNG/text layers: 3D depth + soft shadows + drifting null) | where the drift starts |
| **Marketing Demons** | Word Rise (also in the Text tab) | where the text starts |

When a clip is selected, these recipes time themselves from the playhead to that clip's end (capped at about 1s so the hit stays punchy), just like the tutorials' "start of clip → end of clip" keys.

**Shakes**: Smooth Handheld, Hard, Twitch (12fps + RGB), X, Y, Rotation, Earthquake, Chroma, Impact Hit, Flash Shake, Micro Hit X, RGB Hit, Zoom Pulse, Spin Punch, Bounce Drop.
Put the playhead on the beat. Wiggle shakes get **EF Amp / EF Freq / EF Rot / EF Zoom / EF Decay** sliders. Edges are mirror-filled, so you never get black borders.

**Transitions**: put the playhead **on the cut**; the transition is centred on it.
- Zoom In/Out, Spin L/R, Slide L/R/Up/Down, Stretch Slide, Whip Pan, Flash White, Dip to Black, Exposure Flash, Blur Dip, Glitch, Liquid Warp, Shake Transition, Chroma Zoom, Light Leak.
- Reveal wipes (Circle, Diamond Zoom, Star, Window Open, Soft Wipe, Clock, Blinds): select the **incoming** clip, which must sit above the outgoing one. The outgoing clip is extended automatically if it ends too early.

**Twixtor**: smooth slow-mo recipes, each credited to its creator. Select your clip(s) and click one. Each recipe sets Twixtor exactly as in the creator's tutorial (input frame rate taken from your clip, Contrast/Edge Enhance, Motion Weighted Blend, etc.) and keys its Speed % curve across the clip. Your trims are respected: the clip still starts on the frame you trimmed to. Without Twixtor installed, the same curve runs through AE's Timewarp.

| Creator | Recipe | Speed curve |
|---|---|---|
| **rdylt09** | Fast-Slow-Fast (Twixtor Pro, precomposed) | 250% → 65% in 10f, hold, back to 250% |
| **rdylt09** | Deep Slow (plain Twixtor, sensitivity 100) | 100 → 135 → 6% (near freeze), hold, 110% |
| **Oracle Edits** | Velocity Slow | 200% eases to 30%, lingers, snaps back to 200% |
| **Tylix** | Smooth U (Inverse w/ Smart Blend, BG sensitivity 100) | 180% → 40% → 180%, U-shaped |
| **SpooFX** | Snap Slow (precomposed, linear) | 200% → 40% fast, hold, 180% |
| **Patrick AE** | Silky 140-30 (frame blending + motion blur) | 140% → 30% → 140%, eased |

Tools: **Prep Clips** (motion blur + pixel-motion frame blending), **Precompose Clips**, **Comp → 60 fps** (recommended by Oracle Edits and Patrick AE), **Remove Twixtor**.

**Time / Velocity**: select clip(s), then put the playhead where the effect should start.
- Velocity (S-curve), Velocity Hard, Ramp Into / Out Of Beat, Slow-Mo Section, Freeze, Reverse, Fast Rewind, Stutter: each plays the section and then continues at normal speed.
- Smooth 50% / 25%: Twixtor Pro (or Timewarp Pixel Motion), locked to the clip's current first frame.
- Motion Blur+ (RSMB), Frame Blend ON, Ghost Trails, Choppy 12fps, Reset Time.

**Color (CC)**: 18 looks plus Deep Glow Bloom: Clean Pop, HQ Sharp, Sports Contrast, Teal & Orange, Dark Moody, Warm Gold, Cold Blue, B&W Crush/Soft, Film Fade, Vintage, Neon Night, Bleach Bypass, Soft Pastel, Dreamy Glow, Red Pop, Blue Pop, Green Matrix.
Each look goes on a full-length adjustment layer, and that layer's **Opacity is the look's strength**. Built on Lumetri plus native effects, so every slider stays editable.

**Text**: type your text, pick a font (60 bundled), size, colour, CAPS / Stroke / Glow / Shadow.
- Animations: Pop In, Typewriter, Slide Up Words, Blur Reveal, Tracking Glow, Wave, Letter Wiggle, Flicker In, Glitch Text, Turbulence, Rotate In, Scale Punch, Bounce Drop.
- With text layers selected, the animation is applied to them instead of creating a new layer.
- **Captions From Text**: one line per caption (or separate with `|`). Captions are timed to the markers on the selected layer, or placed every *Length* frames if there are none.

**Watermark**: set your @username once (it's remembered).
- Styles: Classic, Signature (writes on), Gothic, Lightning Glow, Melt Drip, Flicker, Outline, Big Faded (hard to crop), Corner Hop (jumps corners every 3s).
- Decorations: **Search Bar** ending (types your name), **User + Song** card with progress bar and timestamps, **Time Slider**, **Audio Spectrum** (select the music layer), **VHS HUD**.

**Logo reveals from tutorials** (Watermark tab): no plugins needed. Select your logo layer (image, shape or text), or select nothing to animate your **User @** name.
- **Glowing Lines Reveal · sheikh sohel**: a glowing line races around the letters as the logo shrinks 200% → 100%, then a warm gradient copy and the clean logo reveal through soft circles (5 s).
- **Glow Outline Reveal · Motion Nations**: white, pink and orange edge-lights orbit and converge, stacked glows bloom, then the logo fades in and settles (5 s). It looks best on bigger logos.
- **3D Letters Assemble · FURREAL PRODUCTIONS**: 3D letters fly in from scattered positions, spin into place with a glow, and the frame hits on landing (4.5 s). Pro adds Deep Glow and RSMB.

**Watermark templates** (bottom of the Watermark tab): real `.aep` watermarks made by creators.
- One click imports a fresh copy, fills in your **Tag** (short name, e.g. *ZAG*) and **@User**, and drops it at the playhead, scaled to your comp. ▶ plays the template's preview.
- **Bounce Pop · RXTR** (by RXTR, @rxtronyt): your tag flies in letter by letter, then *EDITED BY @USERNAME* bounces on with a purple-blue gradient and outline, and scales away (about 2.9 s). It uses the **Provicali** font (free for personal use from Chequered Ink, not included in this folder because its license forbids passing it on). Without it, Poppins Black is used automatically. To get the real font, click the **Aa** button next to the template (it only shows when the font is missing), or open *Get the Provicali font (free).url* in the template's folder ([FontSpace page](https://www.fontspace.com/provicali-font-f41949)). Install it, then restart After Effects. The shake part needs Sapphire.
- **Star Explode · OMBRITH**: letters assemble, colourful stars burst around YOUR NAME / *edited by*, then it shrinks away (2.7 s). It uses the **Punkboy** font (free for personal use; the **Aa** button opens its download page) and falls back to Bangers. Trapcode Shine is switched off automatically because it shows a "not licensed" banner on PCs without Red Giant.
- **Copyright Outro · OMBRITH**: white flash into a glowing *© YEAR YOURNAME COPYRIGHT RESERVED.* line (1.3 s), filling the whole frame. Put it at the very end of an edit.
- **Logo Glow · LOFIX18**: a glowing liquid TikTok logo morphs in with your name beside it (2 s). To use a different logo, replace the imported *your logo* footage (Instagram, Star and Warrior PNGs are in the template folder). It uses Lucida Handwriting if you have it (it comes with Microsoft Office), otherwise Meow Script.
- **Saber Signature · jayd3nfx**: your name in script, traced by a glowing blue Saber beam (3 s). **Needs Video Copilot Saber (free).** Without a working Saber it simply stays invisible rather than covering your clip. It uses Snell Roundhand if installed (an Apple font), otherwise Great Vibes.
- **Add your own:** make a folder in `assets\Watermark Templates\<Name>` containing `template.aep`, an optional `preview.mp4`, and a `template.json`. Copy the RXTR one and change `mainComp`, `textComp`, `tagLayers`, `userLayers`, `font`, `length` and `credit`. It appears as a button on the next panel open.

**Overlays**: Film Grain, Light Leak, VHS, Vignette, Letterbox, RGB Split, Dust & Scratches, Grunge, Flash Frame, Turbulence Wobble, Light Rays, Lens Flare, Lightning Bolt, Sparkles, Rain, Snow, Soft Edges, Pixel Sort (Pro), Glitchify (Pro).
Click **Choose folder…** to browse your own overlay videos/PNGs; double-click one to add it at the playhead (Screen / Add / Overlay / Normal).

**Audio & Beats**
- Songs live in `assets\Edit Audios` inside this folder and show up as **Songs: Trending Songs** (10 named song clips) and **Songs: Full Videos** (24 files named by song, e.g. *MONTAGEM MORRIGAN (Super Slowed) [F1 edit]*). Drop more audio into those folders and it appears too.
- 51 original SFX (whooshes, impacts, risers, glitch, transition hits, UI/typing, ambience). ▶ Preview plays a sound in your media player. Double-click adds it at the playhead. **+ My folder** adds your own sound library.
- **Detect Beats**: select the music layer. It adds `beat` markers (lower Sensitivity = more beats; Min gap = frames between beats).
- **Apply On Every Marker**: runs any shake, transition or overlay on every marker. One click shakes the whole edit to the beat.
- **Cut Clip On Beats**: select the clip and the music; the clip is split at every marker.
- **Sync Clips To Beats**: select your clips and the music; the clips are laid out one per beat.

**My Presets**: all your `.ffx` packs, auto-sorted into Shakes, Zooms, Slides, Transitions, Time/Twixtor, CC, Text, Glitch and Glow.
- Search, ★ favourites, double-click to apply. Presets go on an adjustment layer at the playhead (CC presets cover the whole comp), or on the selected layers if *Apply to* is set that way.
- **Folders…** changes the scanned folders; **Rescan** after adding packs.

**Tools**: Adjustment @ Playhead, Comp → 9:16 / 1:1, Fill Frame, Mirror-Fill Edges, Precompose, Motion Blur ON, Split / Freeze @ Playhead, Sequence Layers, Comp → Work Area, **Remove EF Layers** (deletes everything EditForge made in the comp), Queue Render.

**Search all**: type any word to find a tool; double-click to run it.

## Good to know

- **GPU renderer**: RGB split (VR Chromatic Aberrations) and Deep Glow 2 need the GPU. If a project is set to *Mercury Software Only*, EditForge switches it to your GPU (CUDA) once and says so in the status line.
- **Fonts**: already installed for your Windows user. The **Fonts** button reinstalls them; restart AE if a font is missing. All fonts are free (SIL Open Font License / Apache).
- **SFX**: generated from scratch for this pack, so they're yours to use anywhere.
- Settings, favourites and the preset index are stored in `%APPDATA%\EditForge`.

## Files

```
EditForge/
  Install EditForge.bat   double-click to install on any PC
  EditForge.jsx           panel UI (loads lib/*)
  lib/                    core, shakes, transitions, time, color, text, mark, overlays, audio, library, tools, creators
  assets/fonts/           60 fonts + fonts.json
  assets/sfx/             51 original sound effects in 7 folders
  assets/Edit Audios/     Trending Songs (10) + Full Videos (24)
  assets/Watermark Templates/  creator .aep watermarks (RXTR, OMBRITH ×2, LOFIX18, jayd3nfx)
  tools/install.ps1, tools/install-fonts.ps1
```
