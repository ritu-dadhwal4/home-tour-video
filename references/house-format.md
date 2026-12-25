# house.js format

`house.js` sets `window.HOUSE = { ... }`. All sizes are in feet. The plan is seen from above: **x goes right (east), z goes down (south)**. Pick any point as 0,0; negative numbers are fine.

## Contents
1. Top-level settings
2. Rooms
3. Doors and windows
4. Furniture
5. Common mistakes

## 1. Top-level settings

| Key | Meaning |
|---|---|
| `title`, `subtitle` | Opening words, like `'2BHK in Baner'` and `'Semi-furnished · 6th floor'` |
| `price`, `contact` | Last screen. `contact: ['Name', 'Phone']`. Leave out if not given |
| `style` | `'realistic'`, `'cartoon'`, `'game'` or `'clay'` |
| `format` | `'9:16'`, `'16:9'` or `'1:1'` |
| `time` | `'day'` or `'evening'` (`game` is always sunset) |
| `estimated` | `true` when sizes are guessed. Hides room sizes and says "approximate" |
| `note` | Replaces the small disclaimer line |
| `floorNumber` | Height of the flat. Sets how far below the ground looks |
| `height` | Ceiling height, default 9.5 |
| `duration` | Target seconds. Leave out for a natural pace, about 6 seconds a room |
| `tour` | Room ids in visiting order. Skip dull rooms such as passages |
| `entrance` | `'decorated'` adds plants, a mat and lights outside the front door. Default is plain |
| `decor` | `false` removes the small vases and books that come with tables, counters and shelves |
| `trim`, `windowFrame`, `exterior` | Colours of skirting and door frames, window frames, and the outside wall |

## 2. Rooms

```js
{ id: 'bed1', name: 'Master bedroom', type: 'bedroom', x: 16, z: 13, w: 12, d: 12,
  floor: 'wood', floorColor: '#b98a5c', wall: '#ece4d8',
  accentWall: { side: 'S', color: '#5f7480' }, curtain: '#d8cbb6', furniture: [ ... ] }
```

- `x`, `z` is the top-left corner. `w` is the size along x, `d` along z.
- Rooms that touch must share the same line exactly: living `x: 0, w: 20` and balcony `x: 20`. Rooms must not overlap.
- `type`: living, kitchen, bedroom, bathroom, passage, balcony, terrace, garden or other. Bathrooms get wall tiles; balconies and terraces get railings on open sides.
- `floor`: wood, tile, marble, carpet, terracotta, concrete, grass. `floorColor` changes its colour.
- `railing: ['E', 'S']` chooses the balcony sides with railings. `ceiling` sets a ceiling colour.
- `size: '12 × 11 ft'` shows this text under the room name. Use it for sizes the person gave you.
- `view` sets the camera when the automatic one is poor. All points are measured from the room's corner. `view: { x, z, from: [x, z], to: [x, z] }` stands at x, z and pans from one point to the other, so use this for full control. `view: { x, z, look: [x, z] }` only sets the middle of the pan.
- Add `pitch: -0.4` inside `view` to look lower, for example at a patterned bathroom floor.
- `trim` on a room changes that room's skirting colour.
- L-shaped room: use two rooms joined by an `open` side as wide as the join, and put only one in `tour`.
- Duplex: this makes one floor per video. Make a separate folder for each floor and tell the person.

## 3. Doors and windows

```js
{ type: 'door', room: 'bed1', side: 'W', at: 2, width: 2.9 }
```

`side` is N (top), S (bottom), W (left) or E (right). `at` is the distance from the wall's left end (N, S) or top end (W, E) to the **centre** of the opening. List each opening once; it is cut through both rooms.

| Type | Use | Default width |
|---|---|---|
| `main` | Front door on an outside wall. The tour starts here. Exactly one | 3.5 |
| `door` | Inside door. The leaf opens into `room` | 2.9 |
| `arch` | Doorway without a door | 4 |
| `open` | No wall, such as an open kitchen | 6 |
| `glassdoor` | Sliding door to a balcony | 6 |
| `window` | Also takes `sill` (default 2.9) and `height` (4.2) | 4 |

The hinge goes on the side nearer a corner of the room. Curtains reach the floor on glass doors and on windows 4 ft or wider. Kitchens and bathrooms get none. Optional: `color` and `frame` (frame colour) for doors, `capsules: true` for a door with rounded panels, and `curtain: false` or a colour. Every room in the tour needs a door, arch, open side or glass door that leads to it.

## 4. Furniture

Against a wall, facing into the room (use this most of the time):
```js
{ item: 'sofa', wall: 'N', at: 13, w: 7, color: '#c9bca8', accent: '#c9775a' }
```
`at` is the distance along the wall to the item's centre, measured the same way as for doors.

Free-standing: `{ item: 'coffee_table', x: 13, z: 5.6, rot: 90 }`. `x`, `z` is its centre from the room's top-left corner. With `rot: 0` the front faces S, `90` faces E, `180` faces N, `-90` faces W.

Any item can take `w`, `h`, `d`, `color`, and `flip: true` to mirror it left to right. Left and right below mean as you stand facing the item. Default w × d in feet:

- **Living:** sofa 6.8×3 (`accent` = cushions), l_sofa 8×5.4 (long seat on the right; `flip` puts it on the left), armchair 2.8×2.8, pouf, coffee_table 3.6×2, side_table, tv_unit 6×1.4 (includes the TV; `panel: false` removes the back panel), dining_set 5×3 (`seats`, `accent` = chairs; chairs need 1.3 ft more in front and behind), shoe_rack 3×1.1, bookshelf 3×1.1, mandir 2.4×1.4, jhoola 4.6×2.2
- **Bedroom:** bed 5.8×6.8 (`color` = frame and headboard, `accent` = blanket and small pillows, `wood: true` = wooden headboard), single_bed 3.4×6.6, nightstand 1.6×1.4 (includes a lamp), wardrobe 6×2 (`mirror: true` mirrors the leftmost door), dresser 3.4×1.5, desk 4×2 (`chair: false`), crib 4.4×2.4
- **Kitchen:** kitchen_counter 8×2 (stove on the left, sink on the right; `flip` swaps them; `color` = cabinets, `top`, `splash`; `uppers`, `stove`, `sink` can be `false`), kitchen_island 5×2.4, fridge 2.7×2.4, washing_machine 2×2
- **Bathroom:** toilet 1.5×2.3, basin 2.6×1.7 (includes a mirror), shower 3×3, bathtub 5×2.6, towel_rail
- **Balcony:** outdoor_chair 2×2.1, planter 3×.9, plant 1.7×1.7
- **Walls** (use `wall` and `at`, optional `y` for height): picture 2.4 wide, mirror, ac, wall_shelf
- **Ceiling** (use `x`, `z`): ceiling_fan, pendant, chandelier
- **Floor and other:** rug 8×5.5, door_mat, floor_lamp, table_lamp

If something in the photo isn't listed, use the closest item with a changed size and colour. L-shaped kitchen: one kitchen_counter on each wall, with `stove: false` or `sink: false` on one.

- **Special fittings** (use only when the photo shows them): crystal 2.4 (crystal chandelier), cove 9×9 (lit false-ceiling border; `r` rounds the corners), mandir_niche 3.4×1.3 (carved wall mandir with lotus and bells), wall_panel 3.6 and oval_moulding 1.4 (wall mouldings), flute_wall 12 (fluted wall), black_glass 0.75 (tall glass strip), tv_wall 4.9×1.4 (moulded TV wall with cabinet), drapes 6 (full-height curtain; `pelmet` = pelmet width, `shift` moves the pelmet; add `curtain: false` to that window)
- **Special kitchen and bath:** counter_white 6×2 (`hob: 0` and `oven: 0` place them that far from the counter's centre, `splash` = backsplash height), arch_uppers 4.6 (cabinets with arched black glass), chimney 2.6, vanity 3.2×1.8 (stone basin and lit mirror), wall_toilet 1.5×2.2, shower_set 1.6, pattern_floor (black-and-white tiles; put it at the room's centre with `w` and `d` just under the room size)

## 5. Common mistakes

- Furniture in front of a door. Leave about 3 ft clear on both sides.
- Tall items (wardrobe, fridge, bookshelf) right beside the entrance hide the room. If they really are there, set `view` deeper in the room.
- Colours that are too dark. Photos taken indoors look darker than the real wall, so choose the colour you would name, slightly lighter. Cartoon makes reds, oranges and woods look stronger, so choose duller values if you're building only for that style.
- `at` measured to the edge instead of the centre.
