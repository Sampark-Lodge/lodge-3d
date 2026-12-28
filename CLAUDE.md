# Samparka Lodge in 3D

A 3D model of the owner's lodge (সম্পর্ক লজ): look from above, lift the roof, open an area, walk inside. Vite + TypeScript + three.js, no React.
Made with the skill in `.claude/skills/3d-build-project`; its starter code is for flats on repeated floors, so only the method and some ideas were taken over.

- `src/layout.ts`: every size, in metres. x = in from the main road, n = towards the garden, h = up. World = (x, h, -n).
  **Estimated** from the marked satellite picture (0.137 m per pixel) and photos. When the owner gives real measures, change them here.
- `src/kit.ts`: building kit; merges everything into one mesh per material. `roof` holds what "Lift the roof" hides.
- `src/materials.ts`, `src/textures.ts`: painted in code, no picture files.
- `src/outside.ts`, `src/outside/`: gates, roofs, lodging building, garden, islands.
- The lodge floats as a torn-out island (owner's wish: grand like Asgard, but realistic, not a fairytale) before a plain white page with golden rays from behind (style.css; the 3D picture is see-through) in film-like light: `src/outside/islands.ts` builds both islands as ground ripped out of the earth (soil layers, rock, roots, broken pipes) and the neighbourhood at one tenth of real size, so the lodge towers over it. `src/road.ts`: broken road. The parking island and the road (`ROAD` in layout.ts) stay hidden until a visitor asks for the parking (`openRoad` in main.ts); `open` says where visitors may walk, `standAt` how high. The model turns until stopped; weak computers rest between pictures so that taps are answered.
- `src/outside/parking.ts`: parking ground on its own island. Outline from the owner's drawing on satellite pictures (`sat` turns pixels into metres).
- `src/inside.ts`, `src/inside/`: reception, fooding, kitchen, passage, marriage area, furniture.
- `src/inside/wedding.ts`: imagined wedding decoration (owner's wish): ceremony place in the marriage area, the couple's stage in the big reception hall; the stacked furniture of the photos is left out.
- `src/areas.ts`: area names, cameras, walk starts. Owner's wish: no name tags on the building, and the card of an area shows only name, short text and "Walk inside" (no pictures). The real photos are in `pictures/photos` (small copies without location data), not on the site.
- `src/reach.ts`: car minutes to the lodge for the ribbon at the top (from Google Maps, weekday 11:00; date in the file). The page of the repository Sampark-Lodge/Guests- (index.html) has the same list: change both.
- `scripts/turntable.mjs`: films one turn of the island as see-through frames; blurred and made into `assets/island.mp4` (48 s, white background, shown with multiply) for the Guests- page. Film again when the look from outside changes much.
- Garden pots stand along the walls, the middle of the lawn stays free (owner's wish).
- `src/render/`: photorealistic look for computers with a graphics chip. `sky.ts` computes the HDR sky (lights everything, seen while walking; from outside the page stays white, owner's wish). `surface.ts` adds relief, roughness, procedural grain, light through leaves and cloth, baked bounced light and mirror floors to every material. `pipeline.ts` is the film camera: depth, ambient occlusion, reflection, haze with sun shafts, dust, motion blur, glow, AgX grading; averages 48 pictures while nothing moves, and lowers the pixels by itself on slow chips. `src/outside/leaves.ts`: real leaves and grass, only there. `src/device.ts` decides (`weak`).
- `scripts/trace/`: own path tracer on the processor, no download. `export.mjs` (needs the dev server), then `render.mjs <view|all> [width] [rays]` (views in `views.mjs`, results in `.shots/film`; for looking only, the owner wants no pictures on the site) and `bake.mjs` (`public/light.bin`). Run export and bake again after changing walls, lamps, colours or the sun.
- `src/main.ts`: viewer, light, walking. `src/walk.ts`: bumping into walls.

Owner's PC has no usable graphics chip: 3D is drawn in software, so `device.ts` picks a light look there (Lambert paint, no relief, fewer pixels while moving). `?look=full` or `?look=light` forces one (`&small` = small buffers, needed for full look on this PC: about 1.5 GB of memory is free). `LOOK=full STILL=4 WIDE=640 node scripts/shot.mjs ...` makes averaged pictures; `,stand` = as while walking. Tried and slower: a depth-only first pass. Keep triangles low, draw only when something changes.

Not photographed, so guessed: inside of the lodging building (left closed), roof tops, the far walls.

Checks: `npm run dev`, then `node scripts/check.mjs` (`ONLY=desktop` and `ONLY=phone` can run side by side) and
`node scripts/shot.mjs <folder> name:x,n,h,tx,tn,th[,noroof][,fov=70]` for pictures. `npm run build` makes `dist`.

Online: https://sampark-lodge.github.io/lodge-3d/ (repository Sampark-Lodge/lodge-3d, public). `bash scripts/publish.sh` builds and publishes, `node scripts/live.mjs` visits the public site. Commit with the account's no-reply address.
