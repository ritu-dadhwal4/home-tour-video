---
name: home-tour-video
description: Turns room photos of a flat or house into a 3D animated home tour video (MP4) for property listings, Instagram Reels and WhatsApp. A floor plan helps but is optional. Asks which style to use (realistic, cartoon, open-world game, clay miniature), rebuilds the rooms in 3D, walks a camera through them and exports the video. Use this whenever someone says "create video", "home tour", "house tour", "property video", "flat ka video", "3D walkthrough", or shares room photos or a floor plan and wants a video from them, including real estate agents and brokers who only have photos and no room sizes.
---

# Home tour video

Room photos in, 3D home tour video out. The person is usually a broker, or a student making videos for brokers. They want a finished video, so keep file names, code and settings out of the conversation. Reply in the language they write in, Hinglish included.

The 3D engine, furniture, camera and export are already built. Your job is to look carefully at the photos and describe the home in one file, `house.js`.

## 1. Ask before building

**Photos first.** If none are attached, ask for them: "Send me the room photos: 1 or 2 per room, taken from a corner or the door. Tell me which room is which if it isn't obvious." Wait for them.

**Then ask these together**, using the question tool if you have one (otherwise as a short numbered list):

1. **Which style do you want?**
   - Realistic: natural materials and light. The safest choice for a listing.
   - Cartoon: bright colours with ink outlines.
   - Open-world game: sunset light, mini-map and room counter.
   - Clay miniature: soft pastel model-house look.
2. **Do you have a floor plan?** Yes, I'll share it / No, use the photos only.
3. **Where will you post it?** Reels or WhatsApp status (vertical) / YouTube or website (wide).

Skip anything they already told you. In the same message, say they can also send a title (like "2BHK in Baner"), price, and the name and phone number for the last screen. These are optional: leave out what they don't give, and never make up a price, phone number or location.

If they have a floor plan, wait for it.

## 2. Study the photos

For each room, note: wall colours and any accent wall, floor type and colour, windows, doors and balcony, every large piece of furniture with its wall and colour, and lights, fan and AC.

- **With a floor plan:** take room positions, sizes, doors and windows from it, and colours and furniture from the photos. Set `estimated: false` only if the plan gives sizes.
- **Without one:** estimate sizes from things of known size. A door is about 3 × 7 ft, a double bed 5–6 × 6.5 ft, a kitchen counter 2 ft deep, large floor tiles 2 × 2 ft. Use views through doors and matching floors to work out which rooms connect. If nothing shows it, use a normal layout: main door into the living room, kitchen off the living room, bedrooms and bathroom off a short passage. Keep `estimated: true`.

Buyers make decisions from this video, so show the home as it is. Don't add a room, balcony, window, view or expensive finish that isn't in the photos or plan. If a room must exist but has no photo, such as the bathroom of a 1BHK, leave it out and tell them, so they can send one. If something is only half visible, use your best match and list it as a guess at the end. If a room is empty in the photos, keep it empty, or ask whether they want it furnished as an idea (then set `note: '3D artist’s impression · furniture shown as an idea'`). Leave out family photos, name plates and other personal details.

## 3. Build the home

Make a folder for this home in the working directory, for example `home-tour-baner/`. Copy `tour.html`, `tour.js`, `furniture.js` and `three.min.js` from this skill's `assets/` into it. Read `references/house-format.md`, then write `house.js` in that folder. `assets/house.example.js` is a complete 2BHK to copy the structure from.

## 4. Check it

```bash
node <skill>/scripts/render.mjs <folder> --preview
```

This writes `plan.png` (top view with the camera path) and `preview-<style>.jpg` (stills from every room). Fix every `WARNING` line, then open both images and compare each room with its photo:

- Is the main furniture on the correct wall, in the right colour?
- Do wall, floor and curtain colours match?
- Does the camera see each room properly, not a cupboard or a blank wall? If not, move the furniture, or set `view` for that room. Small kitchens and bathrooms need this most often.

Two or three rounds is normal. Everything you fix here is a mistake the broker's client won't see.

## 5. Make the video

```bash
node <skill>/scripts/render.mjs <folder>
```

It takes from under a minute to a few minutes, depending on the computer. Tell them it's being made. When it's done, look at a few frames of the finished video (one per second if you have ffmpeg), because the preview only shows a few moments per room. Options: `--style`, `--format 16:9`, `--time evening`, `--duration 40`, `--audio song.mp3`, `--out name.mp4`. For a second style, run it again with another `--style`. The home doesn't need rebuilding.

**If it can't run** (`NO_GPU`, `NO_NODE22`, `NO_CHROME` or `NO_FFMPEG`), don't make them install tools. This is always the case in a claude.ai chat, whose computer has no graphics card. Pack everything into one page instead:

```bash
node <skill>/scripts/bundle.mjs <folder> <output-folder>/home-tour.html
```

Give them that file and say: "Download this, open it in Chrome on a computer and press **Save video**. Keep the tab in front until it finishes." The MP4 lands in Downloads in about the time it takes to play. The page also has a style menu. Don't call it a finished video: they still have that one step.

The preview works without a graphics card but takes a minute or so. If you couldn't make a preview either, open the page in a browser tool to check the rooms, or say plainly that you haven't seen the result.

## 6. Hand it over

Send the MP4 and say in a few lines:
- the style, length and rooms shown
- any room left out because there was no photo
- without a floor plan: that layout and sizes are estimates from the photos, and which connections you guessed, so they can correct them
- that they can ask for another style, or changes such as "sofa on the other side" or "make the bedroom blue"
- that the video has no music, so they can add a trending song in Instagram

The small "3D artist's impression" line stays in the video. It tells buyers this isn't real footage, which protects the broker. If they ask to remove it, explain that, and suggest they write it in the caption too.
