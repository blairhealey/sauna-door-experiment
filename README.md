# The sauna door experiment

**Does a sauna lose more heat when the door swings in or out?**

The simulated average temperature fell **6.77°F inward** and **6.70°F outward**. Refining the grid changed both estimates by more than half a degree. That makes a 0.07°F difference too small to call with confidence.

**[Download the 30-second video · MP4, 408 MiB](https://github.com/blairhealey/sauna-door-experiment/releases/download/v1.0.0/Sauna-Experiment.mp4)** · [Download the interactive replay · HTML, 113 MiB](https://github.com/blairhealey/sauna-door-experiment/releases/download/v1.0.0/Replay.html)

Open the downloaded replay in a desktop browser to explore both experiments without installing anything.

![Side-by-side 3D cutaways showing temperature-coloured airflow during the door experiment](preview.jpg)

[Explore the results](Results.csv) · [Read the narration](Narration.txt) · [Inspect the solver](flow.cpp)

## How the experiment works

Two virtual 10 × 10 × 8 ft saunas start with a 150°F reading near the door and 72°F outside. The only change within each pair is the swing direction. The door opens over one second, stays open for three and closes over one. The solver then tracks recovery for a minute.

The C++ model calculates airflow, heat transfer and the fraction of original air remaining. The browser shows the same moment in both rooms. Switch from temperature to air origin to see why air crossing the doorway and air permanently replaced are different quantities.

This is an exploratory simulation built with ChatGPT and Codex. The dimensions and heating properties are estimates. The results have not been validated against a physical sauna.

## Run locally

On macOS, install Python 3.9+ and the Apple Command Line Tools. No Python packages are required.

```sh
git clone https://github.com/blairhealey/sauna-door-experiment.git
cd sauna-door-experiment
bash Launch.command
```

The launcher compiles the solver, generates four local datasets on first use and opens the browser. Keep Terminal open. Select **Isolated** or **Ventilated**, then press **Play**. Drag to orbit, scroll to zoom and expand **Experiment settings** for custom runs. Press Control-C in Terminal to stop.

For an offline replay, run `python3 offline.py` after generating the presets and open `Replay.html`. For the optional smoke test or film renderer, install Node.js and run `npm install --no-save @napi-rs/canvas`. Use `node smoke.js` to check both presets or `bash encode.sh New.mp4` for a 30-second H.264 export. The browser also offers real-time recording.

## What happened

|Scenario|Maximum mean drop °F|Replaced at 65 s|Net door BTU|Maximum thermostat drop °F|First within 1°F after closing|
|---|---:|---:|---:|---:|---:|
|A inward|6.77|9.15%|92.26|3.28|54.5 s|
|A outward|6.70|9.14%|91.56|3.41|53.0 s|
|B inward|7.13|15.39%|91.92|4.40|>60 s|
|B outward|7.07|15.39%|91.39|4.55|>60 s|

The sensor starts at 150°F, the volume-weighted mean at 148.30°F. At closure A averages 141.54°F and 141.61°F. Outward has slightly less net heat loss but more gross flow (82.65 vs 80.26 ft³ each way). Gross flow includes recirculation. Tracer loss excludes returned original air. B includes continuous replacement after closure. The closed B control replaces 6.88% without swinging the door. The closed A mean warms 2.90°F in 65 s, so recovery is sensitive to the estimated starting surfaces. The test compares identical starts, not steady-state equilibria.

## Model and limits

- flow.cpp solves staggered 3D face velocity with upwind momentum increments, effective viscosity and scalar diffusivity 0.0015 m²/s, pressure projection with over-relaxation and net opening flux correction, conservative room temperature and tracer fluxes. Adaptive stepping targets CFL under 0.62. Density for sensible heat is 101325/(287.05 Tmid) with Tmid in kelvin and cp 1005 J/kg/K. Boussinesq buoyancy uses 9.81 times temperature excess divided by Tmid. The roughly 14% temperature contrast makes constant-density transport approximate. No humidity, compressibility or resolved small-scale turbulence.
- Interior 3.048 × 3.048 × 2.4384 m. Estimated L seats at 0.46 and 0.92 m are grid-thick surfaces with space underneath. Front-left door 32 × 80 in on left hinge with cosine ramp, hold and reverse. A zero-thickness immersed sheet penalises normal face velocity toward door speed, leaving 2.5% pressure mobility on intersected faces. This can leak during motion. The closed doorway is impermeable. No hinge dynamics. The 10 mm glass estimate informs heat storage only. The locker-room extension is one room deep with a remote pressure reference and finite side boundaries, not a fully open far field. Reflections and grid snapping can affect results.
- Initial temperature follows a 6°F/m gradient through the 60 in high sensor, 6 in from the right jamb. No preconditioning. Sensor time constant 5 s. Estimated 6 kW input, duty clipped to 0–1 from 0.35 + 0.45 per °C below setpoint. Infrared energy is allocated to wood, benches and panels in shares 45/20/35%. Effective capacities are 520/110/36 kJ/K plus 31 kJ/K for glass. Initial temperatures are sensor +3°C, sensor, sensor +18°C and midway to ambient respectively. Surface exchange coefficient 3.8 W/m²/K. Glass coupling is omitted during swing and hold. No full radiation solver. Equal-temperature tests also initialise solids at ambient.
- B uses 3 ACH plus a half-inch undercut equivalent at width × gap × (0.4 + absolute draft) m³/s with a 0.15 m/s exterior crossflow target. These are estimated, distributed dilution terms. The gap has no resolved jet. Door BTU integrates outward minus inward relative sensible heat including face diffusion. Heater input goes into solids, so do not add it to surface-to-air energy. Gross ft³ integrates signed velocity by direction, not temperature thresholds. Peak speed is the largest absolute face component. Seated heights sample rear bands at 1.78, 1.31 and 0.21 m. Percentage comparisons use outward as denominator and exclude absolute Fahrenheit readings.
- The canvas is a stylised orthographic 3D cutaway with transparency, procedural wood and 3,000 advected markers per side. It does not use photorealistic materials or depth sorting. Streaks show instantaneous local velocity. Markers are illustrative, with coarse nearest-cell advection and no exact sheet collisions. All metrics use grid fields, never marker counts.

## Checks and reproduction

Compile with clang++ -std=c++17 -O3 flow.cpp -o flow. Run python3 primary.py for the primary and control caches, then ./flow _Open 2 15 150 72 1 3 1 90 32 80 60 6 0 0 0 0 for the stationary test. Only its first five seconds are used. Run python3 audit.py for Results.csv and python3 offline.py to rebuild Replay.html. Cached records are every 0.05 s during the swing cycle and every 0.5 s thereafter. Binary frames contain 3,000 little-endian float32 records (x,y,z,°F,tracer,u,v,w) then a byte per displayed grid cell. See scene.js for dimensions.

- Equal initial states, no closed-door leakage, zero motion for uniform closed air with heaters off. Swing alone exchanges 33.88/37.03 ft³ in the isothermal cases. Peak recorded CFL below 0.60 across the primary pairs. Room tracer and sensible energy residuals below 0.0001 ft³ and 0.0001 BTU, respectively, with balanced gross flow. Those are global accounting checks. Local divergence remains nonzero, particularly near moving faces. See div_max_s in Results.csv.
- Uniform hot stationary opening over seconds 2–4 gives 0.590 m³/s one way. Integrating square-root hydrostatic speed over half the opening gives Cd × width × height × sqrt(g × height × ΔT/Tmid) / 3, about 0.591 m³/s for assumed Cd 0.65. This is a scale check, not experimental validation.
- 15 × 30 × 12 versus 20 × 40 × 16 cells across the full domain. Finer A drops are 6.19/6.15°F, changes of 0.58/0.55°F versus a baseline gap of 0.069°F. The fine gap is 0.046°F. Both favour outward numerically, but mesh sensitivity of individual values is a conservative screening measure, not a confidence interval on the paired gap. The sensor and replacement rankings reverse. No grid-convergence claim. B was run at the baseline resolution only.
- node smoke.js tests both cached datasets, 56 camera/display combinations and stepping in a canvas harness. Browser launch, localhost binding and browser recording could not be tested in the restricted build environment. The custom solver backend was tested independently.

## Optional batch

After compiling, run python3 batch.py for A or python3 batch.py --vent for B. Each set runs 160 cases with three workers, recording resumable per-case files. Use a fresh directory if changing the solver. Import Sensitivity-A.csv or Sensitivity-B.csv in the batch section. Charts compare marginal means across balanced levels. The largest range of means ranks influence over those tested ranges and can conceal interactions. No full sweep is claimed.
