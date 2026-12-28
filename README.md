# সম্পর্ক লজ – Samparka Lodge in 3D

A 3D model of the lodge for the web: look from above, lift the roof, open an area, walk inside, switch on the night lights, open the road to the parking.

**Open it: https://sampark-lodge.github.io/lodge-3d/**

![Wedding stage in the reception hall](pictures/reception-stage.jpg)

```
npm install
npm run dev        # http://localhost:5180
npm run build      # finished site in dist/
```

Built with Vite, TypeScript and three.js. Computers with a graphics chip get the photorealistic look (physical materials, computed HDR sky, baked bounced light, ambient occlusion, reflections, haze, motion blur, film grading); others get a lighter one by themselves.

The bounced light in `public/light.bin` is calculated from the same model with the tracer in `scripts/trace`.

Sizes are estimated from photos and satellite pictures. The floating land, the small town, the cars and the wedding decoration are imagined.
