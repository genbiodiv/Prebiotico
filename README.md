# Before Life (*Antes de la Vida*)

An interactive, state-driven 3D scientific simulator of **Bruce Damer and David Deamer's Hot Spring Hypothesis for an Origin of Life** (*Astrobiology*, 2020, 20:429–452), set on volcanic Hadean Earth approximately 4.0 billion years ago.

Built as an explorable mental model of how lifeless volcanic geology, rainstorms, geothermal heat, and repeated wet–dry cycles could drive prebiotic chemistry from simple abiotic molecules toward compartmentalized protocells—and how harsh planetary conditions can just as easily erase them.

> **Créditos / Credits:** Desarrollado por **Rafik Neme** usando Google AI Studio para los cursos de **Biología / Biología Evolutiva**, **Universidad del Norte**, Barranquilla, Colombia (2026).

---

## Table of Contents

1. [Scientific Premise & Mental Model](#1-scientific-premise--mental-model)
2. [Five-Phase Hydrological, Volcanic & Migration Cycle](#2-five-phase-hydrological-volcanic--migration-cycle)
3. [Progressive Complexity & Non-Predetermination](#3-progressive-complexity--non-predetermination)
4. [Multi-Pond Geothermal Geography](#4-multi-pond-geothermal-geography)
5. [Environmental Boundary Controls](#5-environmental-boundary-controls)
6. [Epistemic Framework: Experimental vs. Hypothetical](#6-epistemic-framework-experimental-vs-hypothetical)
7. [Continuous Logarithmic Scale Exploration (km → nm)](#7-continuous-logarithmic-scale-exploration-km--nm)
8. [Deterministic Reversible Timeline & Trajectory Seeds](#8-deterministic-reversible-timeline--trajectory-seeds)
9. [Three Explanation Depths & Full Bilingual Support (EN / ES)](#9-three-explanation-depths--full-bilingual-support-en--es)
10. [Interface Panels, URL Parameters & Controls](#10-interface-panels-url-parameters--controls)
11. [Technical Architecture & Development](#11-technical-architecture--development)

---

## 1. Scientific Premise & Mental Model

Imagine stepping out of a conversation with astrobiologist **Bruce Damer** about how life began on early Earth: rather than picturing life sparking in a single static puddle or deep-sea vent, he describes a **coupled landscape engine**—terraced freshwater hot springs perched on a volcanic island above a salty, anoxic primordial ocean.

**Before Life** turns that mental model into an interactive 3D laboratory:

- **Causal consistency across scales**: Zooming from the volcanic island (`km`) down to single lipid bilayers and polymer strands (`nm`) never switches to prerecorded animations. Every 3D layer reads from the same live deterministic simulation state.
- **No modern biology**: There is no vegetation, modern life, or guaranteed outcome. Life's emergence is treated as a fragile, path-dependent process subject to destruction and extinction.
- **Playable boundary conditions**: You can perturb Hadean climate, volcanic outgassing, sea level, and atmospheric oxygen (`0% → 20%`) in real time and immediately inspect both the 3D scene and the downstream chemical trajectory.

---

## 2. Five-Phase Hydrological, Volcanic & Migration Cycle

Each cycle (`~11.8 seconds` at `1×` playback speed) advances through five coupled physical and chemical phases driven by rainfall, volcanic pulses, solar heating, and downhill runoff:

| Phase | Environmental Episode | Physical & Chemical Behavior |
| :--- | :--- | :--- |
| **1. Wet** (`0.00–0.24`) | **Rain & Hydration** | Distilled meteoric rain refills the freshwater hydrothermal terraces, keeping ionic strength low (`< 10 mM`) so dissolved amphiphiles can self-assemble into free-floating lipid vesicles while thermal convection mixes solutes. |
| **2. Moist** (`0.24–0.44`) | **Volcanic Activity & Hydrogel** | Periodic volcanic pulses inject tephra ash, `CO₂`, simple combustion organics (`CO`, `HCN`, `CH₄`), and magmatic heat. As water recedes along porous silica sinter edges, vesicles pack into a damp **hydrogel** where closely apposed compartments may exchange monomers and short oligomers. |
| **3. Dry** (`0.44–0.68`) | **Solar & Geothermal Drying** | Geothermal heat and unfiltered young-Sun UV evaporate standing water (`a_w → 0.05`). Vesicles flatten and fuse into stacked **multilamellar lipid sheets**, concentrating monomers into inter-lamellar galleries where dehydration thermodynamically drives non-enzymatic condensation polymerization (`ΔG < 0`), while UV and heat cleave fragile chains. |
| **4. Rehydration** (`0.68–0.84`) | **Rain Refill & Selection** | Returning rain swells dried lipid stacks off mineral pores, budding progeny vesicles that stochastically trap newly elongated polymers. Sudden hypo-osmotic stress bursts weak membranes while retaining compartments reinforced by stabilizing polymers. |
| **5. Migration** (`0.84–1.00`) | **Overflow & Coastal Dispersal** | Full upper terraces spill downhill through basalt gullies into neighboring chemically distinct ponds and finally into the primordial ocean. Migrating vesicles gather complementary building blocks across basins; only stabilized multi-cargo compartments survive marine divalent-cation (`Mg²⁺`, `Ca²⁺`) shock to develop further as early marine cells. |

---

## 3. Progressive Complexity & Non-Predetermination

Early cycles do **not** start with complex polymers or protocells. Complexity builds cumulatively across cycles—and can stall or collapse completely under unfavorable regimes:

1. **Simple Molecules (`Cycles 1–2`)**: Rain and volcanic combustion deliver only simple abiotic precursors (ash minerals, `CO₂`, simple organics, monomers). Zero polymers and zero vesicles exist initially.
2. **Hydrophobic Trapping**: As aliphatic amphiphiles accumulate above their Critical Vesicle Concentration (CVC), oily bilayers self-assemble and begin trapping simple molecules inside microscopic aqueous lumens.
3. **Complex Trapped Cargo**: Repeated dry-phase condensation elongates polymers; vesicles encapsulating membrane-stabilizing or proto-catalytic oligomers preferentially resist osmotic rupture during rehydration.
4. **Pond-to-Pond Migration**: Downhill overflow transports vesicles across specialized terraces so they accumulate multiple chemical classes (nucleotides, amphiphiles, peptides).
5. **Early Marine Cells**: Stabilized multi-class vesicles swept to the coastline withstand seawater salinity and begin developing as autonomous littoral marine protocells.
6. **Extinction (Non-Predetermined Outcome)**: Excessive UV-C flux, severe volcanic heat, elevated atmospheric `O₂`, or marine inundation can destroy polymers and rupture vesicles, driving the trajectory back to a sterile abiotic pool.

---

## 4. Multi-Pond Geothermal Geography

The volcanic island models an entire regional hydrothermal field—not a lone pond—comprising **19 surrounding satellite geothermal basins** on the volcanic flanks plus **3 terraced hero ponds draining into the Primordial Sea**:

| Basin | Primary Accumulated Chemistry | Role in the Model |
| :--- | :--- | :--- |
| **Upper Phosphate Terrace** (`phosphate-terrace`) | Phosphate (`PO₄³⁻`) & nucleotide precursors | Warm uphill sinter terrace fed by volcanic degassing and rainfall; concentrates backbone building blocks and spills downhill into the central basin. |
| **Central Amphiphile Basin** (`amphiphile-basin`) | Hydrophobic fatty-acid / lipid amphiphiles | Primary observation basin where amphiphiles exceed CVC, self-assemble into bilayers, and initiate vesicle trapping before overflowing downward. |
| **Lower Clay–Peptide Pool** (`peptide-clay`) | Amino-acid & short peptide monomers | Lower phyllosilicate/clay pool where migrating vesicles pick up short peptides that help shield bilayer headgroups against salt stress. |
| **Primordial Sea Cove** (`primordial-sea`) | High-salinity littoral seawater (`Na⁺`, `Mg²⁺`, `Ca²⁺`) | Coastal sink where downhill runoff delivers migrating vesicles; fragile bubbles lyse immediately while reinforced multi-cargo vesicles adapt into early marine cells. |

Clicking any pond in the **Conditions** panel smoothly focuses the 3D camera onto that basin and displays its real-time temperature, water level, chemical inventory, vesicle/cell population, and whether rising sea level has submerged it.

---

## 5. Environmental Boundary Controls

Open the **Conditions** panel (`C` key or top-bar button) to adjust six planetary boundary conditions in real time. Changing any parameter deterministically recomputes the full timeline and immediately updates the 3D landscape, atmosphere, ocean, rain, volcano, and molecular populations:

| Control | Range (Default) | Scientific & Visual Effect |
| :--- | :--- | :--- |
| **Basin Temperature** (`temperatureOffsetC`) | `-18 °C` to `+22 °C` (`0 °C`) | Shifts geothermal and ambient pool temperatures; accelerates evaporation and dry-state condensation at moderate heat, but drives thermal hydrolysis and membrane destabilization at extremes. |
| **Solar UV Radiation** (`uvMultiplier`) | `0.1×` to `1.8×` (`1.0×`) | Scales young-Sun UV-B/UV-C intensity; fuels photochemistry at low-to-moderate flux but causes rapid backbone photolysis and extinction when elevated. |
| **Rain & Overflow Flow** (`rainMultiplier`) | `0.2×` to `1.8×` (`1.0×`) | Modulates raindrop intensity, pond hydration, and downhill migration streams; too little rain limits rehydration and migration, while torrential overflow washes out fragile compartments. |
| **Volcanic Ash & CO₂** (`volcanicAshMultiplier`) | `0.1×` to `1.8×` (`1.0×`) | Scales volcanic chimney eruption plume, visible tephra fallout, dissolved `CO₂`, and simple combustion feedstock (`CO`, `HCN`, `CH₄`) fueling early-cycle monomer pools. |
| **Sea Level** (`seaLevelOffsetM`) | `-12 m` to `+38 m` (`0 m`, baseline `-18 m`) | Smoothly raises or lowers the 3D primordial ocean across the basaltic shoreline with a dynamic surf/foam tide line. Rising sea level floods the coastal pools first, then the lower, central, and upper terraced ponds, and at maximum (`+38 m`) submerges every pond on the island while spiking ionic strength (`Mg²⁺/Ca²⁺`) and halting freshwater wet–dry cycling. |
| **Atmospheric Oxygen (O₂)** (`oxygenPercent`) | `0%` to `20%` (`0%` anoxic Hadean Earth) | Defaults to authentic **0% anoxic** early Earth. Raising `O₂` builds a UV-attenuating ozone layer and gradually shifts the procedural GLSL sky dome from hazy amber-slate toward modern blue—while introducing severe oxidative stress (ROS/peroxidation) that degrades delicate prebiotic organics and suppresses protocell survival. |

A **Reset** button restores all six controls to their authentic Hadean defaults.

---

## 6. Epistemic Framework: Experimental vs. Hypothetical

Every scientific annotation, milestone card, and stage badge explicitly tags whether a phenomenon is **Experimentally Supported** or a **Hypothetical Transition**:

| Epistemic Tag | Processes Covered in the Simulator |
| :--- | :--- |
| **Experimentally Supported** (`experimental`) | • Low-salt freshwater self-assembly of fatty-acid vesicles vs. divalent-cation (`Mg²⁺/Ca²⁺`) collapse in seawater.<br>• Non-enzymatic inter-lamellar condensation of monomers into oligomers during dry cycles.<br>• Mineral surface adsorption (amorphous silica sinter, clays) and capillary UV shielding.<br>• Lamellar swelling, vesicle budding, stochastic encapsulation, and osmotic lysis upon rehydration.<br>• Hydrological connectivity of cascading geothermal terraces and microfluidic shear survival. |
| **Hypothetical Transition** (`hypothetical`) | • Communal "progenote" hydrogels sharing oligomers laterally during the moist phase.<br>• Multi-cycle combinatorial ratcheting of polymer length and functional diversity.<br>• Emergent polymer–membrane coupling (folded oligomers reinforcing bilayers and localizing proto-catalysis).<br>• Freshwater-to-marine littoral adaptation of reinforced vesicles into autonomous early marine cells. |

---

## 7. Continuous Logarithmic Scale Exploration (km → nm)

Navigate continuously across **12.5 orders of magnitude** (`log10(m)` from `3.3` down to `-9.2`) with smooth overlapping cross-fades between five 3D scene layers and a live calibrated physical scale bar:

| Key | Scale Regime | Characteristic Size | Visual Focus |
| :---: | :--- | :--- | :--- |
| `1` | **Volcanic Island** (`landscape`) | `~1 km` (`10³ m`) | Active stratovolcano with glowing chimney/vent, volcanic ash plume, 19 satellite geothermal pools, terraced hero basins, downhill runoff gullies, rainfall, and primordial ocean coastline. |
| `2` | **Hydrothermal Pond** (`pond`) | `~10 m` (`10¹ m`) | Close-up of the focused terraced basin: dynamic water surface, rain ripples, rising steam, wet/moist/dry mineral rim crust, overflow channels, and surrounding basalt boulders. |
| `3` | **Mineral Surface** (`mineral`) | `~5 mm` (`10⁻³ m`) | Porous amorphous silica sinter, basaltic micro-cavities, crystalline mineral facets, capillary meniscus water film, and evaporite residue layers. |
| `4` | **Protocells** (`protocell`) | `~2 µm` (`10⁻⁶ m`) | Translucent amphiphilic lipid vesicles shifting dynamically between free suspension, jammed moist hydrogel clusters, flattened dry multilamellar sheets, rehydration budding, osmotic lysis, and migrating/marine-adapted states. |
| `5` | **Molecules** (`molecular`) | `~5 nm` (`10⁻⁹ m`) | Polar headgroups and hydrophobic acyl tails forming bilayers or planar dry stacks, free simple monomers, and growing multi-class polymer chains (`2–64 mers`) responding to water activity and UV stress. |

---

## 8. Deterministic Reversible Timeline & Trajectory Seeds

The simulation engine (`src/simulation/engine.ts`) uses a seeded pseudorandom generator (`Mulberry32` + deterministic cycle caching) so that:

- Scrubbing backward, rewinding, or jumping between cycles and spatial scales always reproduces the **exact same** chemical history.
- Timelines expand automatically up to `120` cycles as you explore further forward.
- Three curated presets illustrate contrasting prebiotic fates, alongside custom user-entered seeds:

| Preset | Seed | Regime |
| :--- | :--- | :--- |
| **Hadean Equilibrium** (*Equilibrio Hádico*) | `HADEAN-4012` | Balanced rain, volcanic pulses, and solar drying enabling progressive vesicle formation, cross-pond migration, and early marine cells. |
| **High-UV Desiccation** (*Desecación por UV intensa*) | `SOLAR-UV-904` | Severe volcanic heat and unfiltered UV driving polymer cleavage, membrane lysis, and eventual population extinction. |
| **Silica Sinter Refuge** (*Refugio de sínter silíceo*) | `SINTER-718` | UV-shielded mineral pores retaining volcanic feedstock and rainwater, favoring rich inter-pond gathering and marine colonization. |

---

## 9. Three Explanation Depths & Full Bilingual Support (EN / ES)

### Three Explanation Depth Tiers
Switch effortlessly at any time (in the Splash Screen, Bottom Dock, Notes Panel, or with the `L` key) between three synchronized registers:

- **Simple** (*Simple*): Plain, vivid everyday language with zero jargon—ideal for students, general readers, and curious explorers.
- **Process** (*Procesos*): Cause-and-effect hydrological, geological, and systems-level explanations bridging general audiences and researchers.
- **Molecular** (*Molecular*): Refined prebiotic chemistry, soft-matter physics, and thermodynamic terminology (`CVC`, `a_w`, `ΔG`, `Si–OH`, `L_α/L_β`, `[Mg²⁺]/[Ca²⁺]`, `pO₂`, `pCO₂`).

Changing the depth updates scale annotations, cycle recaps, live event notes, pond descriptions, environmental control labels, and trajectory preset summaries everywhere simultaneously.

### Full English & Spanish Localization (`EN` / `ES`)
- Every interface label, tooltip, scale button, environmental control, pond card, milestone, live event note, trajectory preset, splash screen guide, and all 75+ tiered scientific annotations are authored natively in both **English** and **Spanish** (*Tierra Hádica*, *sínter silíceo*, *anfífilos*, *bicapas multilamelares*, *condensación interlamelar*, *lisis osmótica*, *nivel eustático*, etc.).
- Language and explanation-depth selections persist automatically in `localStorage` and update `<html lang="en|es">`.

---

## 10. Interface Panels, URL Parameters & Controls

### UI Facilities
- **Welcome / Mental-Model Splash Screen**: Introduces Bruce Damer & David Deamer's Hot Spring Hypothesis mental model with a 3-step exploration guide, aesthetic switcher (`Volcánico 3D | Tinta y papel`), language toggle (`English | Español`), explanation depth selector, academic credits, and direct access to this README. Re-open anytime via the **`?`** button in the top bar.
- **Alternative Notebook Sketch Aesthetic**: Switch instantaneously between the dark Hadean **Volcanic 3D** view (default) and a **Dark-Blue Ink on Squared Graph Paper** field-notebook rendering across all five 3D scales and the entire HUD.
- **Minimalist Generative Ambient Music** (`M` key): Mobile-safe procedural D-Lydian harmonic pad and sparse chimes designed for glitch-free playback on phones and desktops.
- **Distraction-Free Fullscreen Exploration** (`F` key): Hides all interface controls (and activates browser fullscreen when supported) so you can orbit and zoom across every scale unobstructed.
- **Top HUD Bar**: Displays title, live geological telemetry (`Cycle`, `Phase`, `°C`, `H₂O`, `CO₂`, `O₂`, `Sea Δz`), calibrated scale bar, aesthetic toggle, music toggle, fullscreen toggle, README & credits viewer, `?` Guide button, `EN | ES` toggle, and drawers for **Conditions** and **Experiments**.
- **Notes Panel** (`A` key): Two tabs—**Scale Notes** (context-sensitive annotation for the active scale, phase, and stage) and **Cycle Recap** (live 5-stage milestone progress tracker with one-click cycle jump, quantitative metrics, and live cycle event log).
- **Bottom Control Dock** (`H` key to hide/show): Collapsible progression strip, depth switcher, reversible playback transport (`Rewind`, `Play/Pause`, `Fast-Forward`, `0.5×`–`6×`), continuous cycle scrubber, and 5 logarithmic scale presets.

### URL Query Parameters
- `?lang=es` or `?lang=en` — Launch directly in Spanish or English.
- `?style=volcanic` or `?style=sketch` — Launch directly in Volcanic 3D or Blue Ink on Squared Paper mode.
- `?autostart=1` — Skip the welcome splash screen and begin live playback immediately.

### Keyboard, Mouse & Touch Controls

| Input | Action |
| :--- | :--- |
| `Mouse Drag` / `1-Finger Drag` | Orbit camera around the current scale target |
| `Scroll Wheel` / `Pinch` | Continuous logarithmic zoom (`km ↔ nm`) |
| `Space` | Play / Pause simulation clock |
| `←` / `→` | Step backward / forward in cycle time (`±0.15` cycles) |
| `1` – `5` | Jump directly to Volcanic Island, Pond, Mineral, Protocells, or Molecules scale |
| `+` / `-` or `W` / `S` | Smoothly zoom in / out across scales |
| `Q` / `E` | Rotate camera orbit left / right |
| `F` | Toggle distraction-free fullscreen exploration mode |
| `M` | Toggle generative ambient music |
| `A` | Toggle Scientific Notes & Cycle Recap panel |
| `C` | Toggle Conditions & Ponds panel |
| `L` | Cycle Explanation Depth (`Simple → Process → Molecular`) |
| `H` | Collapse / expand the Bottom Control Dock |
| `R` | Reset camera orientation and return focus to Central Amphiphile Basin |
| `Esc` | Exit fullscreen, close README/drawers, or dismiss the Splash Screen |

---

## 11. Technical Architecture & Development

### Project Structure

```text
src/
├── simulation/
│   ├── types.ts          # Domain types, controls, ponds, milestones, trajectory presets
│   ├── prng.ts           # Deterministic seeded PRNG (Mulberry32) & string hashing
│   ├── scales.ts         # Logarithmic scale mapping (km -> nm), blend weights, scale bar math
│   ├── engine.ts         # State-driven prebiotic simulation engine (5 phases, 4 basins, O2/sea/UV physics)
│   ├── annotations.ts    # 3-tier English scientific corpus & epistemic selector helpers
│   ├── annotationsEs.ts  # 3-tier native Spanish scientific corpus
│   ├── i18n.ts           # Bilingual UI strings, splash screen copy, scale & preset labels
│   └── engine.test.ts    # Node unit tests (physics, reproducibility, O2/sea, 3 depths, EN/ES coverage)
├── scene/
│   ├── BeforeLifeScene.ts   # Main Three.js/WebGL controller, GLSL sky dome, logarithmic camera, input
│   ├── landscapeLayer.ts    # Volcanic island, glowing chimney, 3 hero ponds, 19 satellite pools, sea
│   ├── pondLayer.ts         # Dynamic hydrothermal basin, water ripples, steam, rain, overflow streams
│   ├── mineralLayer.ts      # Porous silica sinter micro-cavities & capillary meniscus films
│   ├── protocellLayer.ts    # Instanced vesicles, hydrogels, dry lamellar sheets, budding & migration
│   ├── molecularLayer.ts    # Nanometer lipid bilayers, monomers, and dynamic polymer strands
│   └── textures.ts          # Procedural basalt, sinter, ash, and particle canvas textures
└── components/
    ├── SplashScreen.tsx     # Bruce Damer mental-model introduction & 3-step exploration guide
    ├── TopBarOverlay.tsx    # Minimalist telemetry HUD, scale bar, EN/ES toggle & panel triggers
    ├── ConditionsPanel.tsx  # 6 planetary boundary sliders & 4 interactive terraced basin cards
    ├── AnnotationPanel.tsx  # Scale Notes & Cycle Recap drawer with 3-tier depth toggle
    ├── BottomControlDock.tsx# Reversible timeline, playback speed, stage strip & scale presets
    └── TrajectoryDrawer.tsx # Curated presets, custom seed input & timeline reset
```

### Local Development & Verification

```bash
# Install dependencies
npm install

# Run the Vite development server (http://localhost:3000)
npm run dev

# Run deterministic simulation & bilingual corpus unit tests
npx tsx --test src/simulation/engine.test.ts

# Type-check & lint
npm run lint

# Create production bundle
npm run build
```

---

### Credits & Academic Attribution

- **Author & Course**: Developed by **Rafik Neme** using **Google AI Studio** for the **Biología / Biología Evolutiva** courses, **Universidad del Norte**, Barranquilla, Colombia (2026).

### Scientific Reference

- Damer, B., & Deamer, D. (2020). *The Hot Spring Hypothesis for an Origin of Life*. Astrobiology, 20(4), 429–452. https://doi.org/10.1089/ast.2019.2045
