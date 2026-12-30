# home-tour-video

Step-by-step guide: [Make 3D Home Tour Videos From Room Photos](https://aboveyellow.com/ai-projects/make-3d-home-tour-videos-room-photos) on AboveYellow

**Turn room photos into a 3D home tour video.** A Claude skill by **Ritu Dadhwal**.

Send photos of a flat, pick a style, and get an animated 3D walkthrough for Reels, WhatsApp or YouTube. Made for real estate brokers, and for anyone making videos for them. No floor plan needed.

![The same living room in four styles: realistic, cartoon, open-world game and clay miniature](docs/styles.jpg)

## Install

In the Claude desktop app, open the **Code** tab and paste:

```
Install this skill: https://github.com/ritu-dadhwal4/home-tour-video
```

Or in a terminal:

```bash
git clone https://github.com/ritu-dadhwal4/home-tour-video ~/.claude/skills/home-tour-video
```

**On claude.ai:** download `home-tour-video.skill` from [Releases](https://github.com/ritu-dadhwal4/home-tour-video/releases/latest) and upload it where you manage your skills.

## Use

Attach 1 or 2 photos of each room and type:

```
create video
```

Claude asks which style you want, whether you have a floor plan, and where you'll post it. Then it builds the home and makes the video.

| Style | Look |
|---|---|
| Realistic | Natural materials and light. Best for listings |
| Cartoon | Bright colours with ink outlines |
| Open-world game | Sunset light, mini-map and room counter |
| Clay miniature | Soft pastel model house |

Afterwards, ask for changes in plain words: "sofa on the other side", "make the bedroom blue", "same home in cartoon style".

## What you get

- **Claude Code on a computer:** a finished MP4. It needs Chrome, Node 22 or newer, and ffmpeg.
- **claude.ai chat, or if any of those are missing:** one web page. Open it in Chrome on a computer and press **Save video** to get the MP4.

## Good to know

- The video is a 3D recreation, not real footage. Furniture and colours are matched to the photos, not copied exactly.
- Without a floor plan, the layout and sizes are estimates. Every video carries a small "3D artist's impression" line so buyers know.
- One floor per video. There is no music, so add a song when you post.

## Licence

MIT. Includes [three.js](https://threejs.org) (MIT).
