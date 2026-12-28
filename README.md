# Throw and Drop

Throw a ball and drop a ball on the Sun, the planets, 13 moons, Ceres, Vesta, Pluto and Bennu, side by side and to scale.

**Live:** https://odonoghuespace.github.io/throw-and-drop/

An interactive version of James O'Donoghue's animation *How far can we throw a ball on other worlds?* (72 km/h at 45°, no air).

## Modes

- **Throw:** every world throws a ball from the ground at the same speed and angle, all at once or one by one.
  - Speed is 5–200 km/h and the angle 5–85°.
  - Everything is on one chart, with the same scale across and up.
  - Familiar objects stand at their real size along the ground: a person, a car, a London bus, a Boeing 737-800, the Leaning Tower of Pisa, the Great Pyramid, the Eiffel Tower, the Burj Khalifa and the Golden Gate Bridge.
  - The chart zooms out as the balls fly. Drag to pan, scroll to zoom, and double-click (or press **A**) to fit everything again. Point at a path for its numbers.
  - Without air, at 72 km/h the ball escapes Phobos, Deimos and Bennu.
- **Drop:** a ball let go from rest on every world at the same moment.
  - The height runs from 1.75 m up to the Burj Khalifa's 828 m.
  - Each world gets a column, all at one shared scale, with faded balls at equal time steps.
  - Each column's ground is drawn with its true curvature at that scale.
- **Earth-like air:** a button (or **E**) gives every world the same still air, as dense as Earth's at sea level, so you can see what drag does when only gravity differs.
  - It works in both modes. Off by default, as in the video.
  - With air, every ball comes back down, even on Phobos, Deimos and Bennu.
- **Worlds:** the video's ten to start with (Mercury to Pluto, with the Moon), or any of 26:
  - the Sun and the eight planets
  - the Moon, Phobos, Deimos, Io, Europa, Ganymede, Callisto, Mimas, Enceladus, Titan, Miranda, Triton and Charon
  - Ceres, Vesta, Pluto and Bennu
- **Controls:**
  - **Table** gives the numbers.
  - **Speed** sets the playback, from 1/10 to 10,000×.
  - Space pauses, **R** starts again, **H** hides the controls, **E** turns Earth-like air on and off, and **1** and **2** switch modes.

## Method and sources

**Physics**
- Each world pulls like a point mass at its centre and does not spin, so surface gravity is GM/R², as in the video ("surface gravity at equator, not including rotational acceleration").
- Without air, throws are exact two-body (Kepler) orbits, from a universal-variable propagator. They stay right for long throws on small worlds and for throws that escape.
- Without air, drops use exact radial Kepler motion.
- Checked against a numerical integration (SciPy DOP853, rtol 10⁻¹³): the app agrees to 1 part in 10⁷ or better for all 26 worlds.
- Distance is measured along the ground, and height above the ground under the ball.
- The gas giants have no solid surface, so their ground is the 1-bar level. The Sun's ground is its visible surface.
- Balls are drawn larger than life so they can be seen. Everything else is to scale.

**Earth-like air**
- A what-if: every world gets still air as dense as Earth's at sea level (1.225 kg/m³ at 15 °C, from the US Standard Atmosphere 1976), the same at every height.
- The ball has a baseball's mass and size (145 g, 7.4 cm across) and does not spin. Buoyancy (0.2% of its weight) is left out.
- Drag is ½ρC<sub>D</sub>Av², with a smooth sphere's drag coefficient from Clift & Gauvin (1971). That gives a terminal speed of 33 m/s on Earth.
- With drag there is no exact formula, so the paths are integrated numerically (Dormand–Prince 5(4) Runge–Kutta with error control). The landing and the highest point are found to the same accuracy within their steps.
- Checked against an independent SciPy DOP853 integration (rtol 10⁻¹³) for all 26 worlds and the slider extremes: landing times, ranges and highest points agree to 1 part in 10⁹ or better.

**Worlds**
- Planets and Pluto: NASA JPL Solar System Dynamics, [Planetary Physical Parameters](https://ssd.jpl.nasa.gov/planets/phys_par.html). Masses are turned into GM with G = 6.67430 × 10⁻¹¹. Planets use the equatorial radius, Pluto its mean radius.
- Moons: JPL [Planetary Satellite Physical Parameters](https://ssd.jpl.nasa.gov/sats/phys_par/) (GM and mean radius).
- Ceres, Vesta and Bennu: the [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html).
- Sun: IAU 2015 nominal values.

**Images of the worlds** (`img/worlds/`): each map is projected onto a lit sphere.
- Sun, Mercury, Venus (cloud tops), Earth, Moon, Mars, Jupiter, Saturn and its rings, Uranus and Neptune: [Solar System Scope](https://www.solarsystemscope.com/textures/) (CC BY 4.0, based on NASA mission data; modified).
- Pluto: the New Horizons global map (NASA/JHUAPL/SwRI).
- Europa, Mimas, Enceladus, Charon and Ceres: USGS Astrogeology global mosaics (public domain).
- Vesta: the Dawn global mosaic (NASA/JPL-Caltech/UCLA/MPS/DLR/IDA, via USGS).
- Phobos, Deimos, Io, Ganymede, Callisto, Titan, Miranda and Triton: [NASA 3D Resources](https://github.com/nasa/NASA-3D-Resources).
- Bennu: rendered from the OSIRIS-REx laser altimeter shape model OLA v21 (NASA/Goddard/University of Arizona/CSA/York University/MDA, via the NASA Scientific Visualization Studio; Seabrook et al. 2022).

The app's **Sources** button gives the full details, including the sizes of the familiar objects.

## Run it locally

The page uses JavaScript modules, so it needs to be served over http. Opening `index.html` as a file will not work. From this folder, run:

```
python -m http.server 8000
```

Then open http://localhost:8000/ (add `#drop` to the address to open Drop).

## Licence

The code is MIT licensed (see `LICENSE`). The world images keep their sources' terms: the Solar System Scope maps are CC BY 4.0, and the NASA and USGS imagery is public domain.
