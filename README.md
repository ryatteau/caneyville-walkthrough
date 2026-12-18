# Caneyville Hardware walkthrough

A browser-based concept for exploring Caneyville Hardware. Open the entrance view, play a guided tour, or explore freely. **Floor plan** shows the full store from above. Use **Show merchandise** to compare stocked and empty fixtures.

The store layout and dimensions are approximate. Finishes, signage, and merchandise are illustrative.

## Run the demo

Open `demo/index.html` in a WebGL2 browser, or serve the demo directory over localhost. The bundled demo can run offline. The **Controls** panel lists keyboard, mouse, touch, and native Xbox controller inputs.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory demo
```

Then open [http://127.0.0.1:8000/](http://127.0.0.1:8000/).

## Build and check

```sh
npm install
npm run build
npm run check
node verify.mjs
```

The checks cover syntax, guided path clearance, fixture and perimeter collision, and synthetic Xbox input. The [Three.js license](demo/THREE-LICENSE.txt) is included with the browser bundle.
