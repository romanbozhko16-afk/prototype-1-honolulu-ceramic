# Honolulu Ceramic Pro

Static website for Honolulu Ceramic Pro (mobile paint polishing, headlight restoration, and ceramic coating on Oʻahu, HI).

## Stack

- Vanilla HTML, CSS, and ES modules (no build step)
- Three.js (local vendor bundle) with Draco-compressed GLTF (`models/lexus-rx.glb`)
- Leaflet + Esri World Imagery for the Oʻahu service map
- FormSubmit / Netlify Forms support for quote requests with photo uploads

## Structure

- `index.html` - page markup and structured data
- `css/styles.css` - layout, responsive rules, and UI styles
- `js/app.js` - UI state, 3D estimator bridge, map, and booking form
- `js/showroom3d.js` - Three.js garage scene, shaders, and camera controls
- `js/data.js` - services, pricing, and Oʻahu neighborhood routes
- `js/vendor/` - vendored Three.js, loaders, Draco decoder, and Leaflet
- `models/` - 3D vehicle asset
- `images/` - service and comparison photography
- `brand/` - SVG logo assets

## Local Development

```bash
python3 -m http.server 8080
```

Open `http://localhost:8080`.
