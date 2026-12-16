import type {
  EnvironmentalEpisode,
  EpistemicStatus,
  ExplanationDepth,
  HydrologicalPhase,
  Language,
  PondId,
  ProgressionMilestone,
  ProgressionStageId,
  ScaleRegime,
  ScientificAnnotation,
  SimulationState,
  TrajectoryStatus,
} from './types';
import {
  DEPTH_OPTIONS_ES,
  MILESTONE_COPY_ES,
  POND_COPY_ES,
  PRESET_DESCRIPTIONS_ES,
  SPECIAL_ANNOTATIONS_ES,
  TIERED_ANNOTATIONS_ES,
  formatControlLabelsEs,
  formatEpistemicLabelEs,
  formatEpisodeLabelEs,
  formatEventNoteEs,
  formatMetricLabelsEs,
  formatTrajectoryStatusEs,
} from './annotationsEs';

/**
 * Three-tier scientific explanation system grounded in Damer & Deamer (2020),
 * "The Hot Spring Hypothesis for an Origin of Life" (Astrobiology 20:429-452):
 *
 *  - 'simple': Plain, vivid everyday language for curious learners & amateurs.
 *  - 'process': Cause-and-effect systems & cycle mechanisms bridging general and specialist readers.
 *  - 'technical': Refined prebiotic chemistry, soft-matter physics, and thermodynamic terminology.
 *
 * Every tier explicitly separates empirically supported processes from hypothetical transitions.
 */

export const DEPTH_OPTIONS: Array<{
  id: ExplanationDepth;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'simple',
    label: 'Simple',
    shortLabel: 'Simple',
    description: 'Plain everyday language without jargon',
  },
  {
    id: 'process',
    label: 'Process',
    shortLabel: 'Process',
    description: 'Cause-and-effect cycles and mechanisms',
  },
  {
    id: 'technical',
    label: 'Molecular',
    shortLabel: 'Molecular',
    description: 'Chemical, molecular, and biophysical terms',
  },
];

export function getDepthOptions(lang: Language = 'en') {
  return lang === 'es' ? DEPTH_OPTIONS_ES : DEPTH_OPTIONS;
}

interface DepthCopyBlock {
  title: string;
  summary: string;
  mechanism: string;
  citationNote: string;
}

interface TieredAnnotation {
  id: string;
  scale: ScaleRegime;
  phase: HydrologicalPhase | 'any';
  epistemic: EpistemicStatus;
  copy: Record<ExplanationDepth, DepthCopyBlock>;
}

const TIERED_ANNOTATIONS: TieredAnnotation[] = [
  // LANDSCAPE (km)
  {
    id: 'landscape-wet',
    scale: 'landscape',
    phase: 'wet',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Volcanic Island — Rain Fills the Hot Pool',
        summary:
          'Rain falls on bare volcanic rock and fills shallow warm pools above the ancient ocean.',
        mechanism:
          'Rainwater is fresh and clean—unlike salty seawater—so oily molecules washed off the rock can stay intact and later form tiny bubbles.',
        citationNote: 'Supported by lab tests comparing freshwater hot springs with salty ocean water.',
      },
      process: {
        title: 'Volcanic Island — Rainstorm & Freshwater Inflow',
        summary:
          'Around 4.0 Ga, rainfall distilled from the primordial ocean flowed across basaltic islands into shallow hydrothermal basins.',
        mechanism:
          'Freshwater runoff keeps salt levels low compared to seawater, creating gentle conditions where incoming simple organics and amphiphiles disperse and mix.',
        citationNote: 'Supported by Hadean zircon geochemistry and membrane salt-tolerance experiments.',
      },
      technical: {
        title: 'Subaerial Basaltic Terrain — Meteoric Hydration Regime',
        summary:
          'Distilled meteoric precipitation (~4.0 Ga) recharges subaerial geothermal basins perched above the anoxic, Fe²⁺-rich Hadean ocean.',
        mechanism:
          'Low divalent cation activity ([Mg²⁺], [Ca²⁺] < 1 mM) prevents amphiphile carboxylate precipitation and flocculation that destabilize primitive fatty-acid membranes in marine salinities.',
        citationNote: 'Constrained by Hadean detrital zircon δ¹⁸O data and divalent-ion bilayer stability assays.',
      },
    },
  },
  {
    id: 'landscape-moist',
    scale: 'landscape',
    phase: 'moist',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Volcanic Island — Steaming Ground & Sinking Water',
        summary:
          'Once the rain stops, heat from the volcano and sun turns pool water into rising steam.',
        mechanism:
          'As the water level drops, dissolved ingredients get crowded closer together along the damp rocky edges.',
        citationNote: 'Observed in real volcanic hot spring fields like Rotorua and Kamchatka.',
      },
      process: {
        title: 'Volcanic Island — Geothermal Evaporation & Concentration',
        summary:
          'Between storms, geothermal heat and clearing skies drive evaporation across terraced sinter pools above the coastline.',
        mechanism:
          'Land-based volcanic terrain couples weather cycles to volcanic heat flow, driving wet-to-moist transitions that cannot occur in the deep ocean.',
        citationNote: 'Modeled on active terrestrial hydrothermal fields (Rotorua, Kamchatka, Lassen).',
      },
      technical: {
        title: 'Geothermal Terrace — Evaporative Enthalpy Gradient',
        summary:
          'Post-precipitation radiative and conductive geothermal flux lowers bulk water activity (a_w) across terraced siliceous sinter basins.',
        mechanism:
          'Subaerial phase boundaries couple atmospheric hydrological cycling to crustal heat flow, establishing localized thermodynamic dehydration gradients inaccessible to submarine vents.',
        citationNote: 'Analogous to active subaerial hydrothermal provinces (Taupo Volcanic Zone, Kamchatka).',
      },
    },
  },
  {
    id: 'landscape-dry',
    scale: 'landscape',
    phase: 'dry',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Volcanic Island — Sun & Heat Bake the Dry Pool',
        summary:
          'Warm rock and strong sunlight dry the shallow pool into a crusty layer rich in minerals and organic molecules.',
        mechanism:
          'Drying squeezes molecules tightly together so they can link up, though harsh sunlight can also break weaker ones apart.',
        citationNote: 'Consistent with early-Earth sunlight studies and dry-film lab experiments.',
      },
      process: {
        title: 'Volcanic Island — Heat & Solar Desiccation',
        summary:
          'Clearing volcanic haze exposes shallow dried terraces to elevated rock heat and unfiltered ultraviolet light from the young Sun.',
        mechanism:
          'Repeated landscape drying concentrates volcanic and meteoritic solutes into thin films while testing which molecules resist UV and heat damage.',
        citationNote: 'Consistent with Hadean solar UV models and prebiotic dry-film photochemistry.',
      },
      technical: {
        title: 'Subaerial Desiccation — Thermal & UV-C Photochemical Stress',
        summary:
          'Reduced atmospheric opacity exposes dehydrated sinter crusts to elevated substrate temperatures (75–95 °C) and unattenuated UV-C/UV-B flux (λ < 280 nm).',
        mechanism:
          'Bulk solvent removal drives solute supersaturation and lowers water activity while imposing photolytic cleavage selection on nucleobase and aliphatic backbones.',
        citationNote: 'Grounded in young-Sun EUV/UV spectral reconstructions and dry-state photostability kinetics.',
      },
    },
  },
  {
    id: 'landscape-rehydration',
    scale: 'landscape',
    phase: 'rehydration',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Volcanic Island — Rain Returns & Washes Pools Together',
        summary:
          'New rainstorms flood the dried pool again, lifting freshly formed droplets and sweeping them downhill.',
        mechanism:
          'Every time rain refills the pools, surviving ingredients get mixed and spread to neighboring pockets along the slope.',
        citationNote: 'Core step of the Hot Spring Hypothesis (Damer & Deamer, 2020).',
      },
      process: {
        title: 'Volcanic Island — Monsoonal Rehydration & Transport',
        summary:
          'Renewed rainfall and geyser surges flood desiccated mineral rims, sweeping rehydrated vesicles across interconnected pools.',
        mechanism:
          'Downhill drainage toward the coastline distributes surviving compartments across distinct micro-environments, coupling geology to prebiotic selection.',
        citationNote: 'Core hydrological transport mechanism in Damer & Deamer (2020).',
      },
      technical: {
        title: 'Hydrological Recharge — Advective Dispersal & Osmotic Testing',
        summary:
          'Episodic meteoric recharge and hydrothermal geyser splash re-submerge dried evaporite-lipid films across linked terrace basins.',
        mechanism:
          'Advective transport redistributes vesicular populations along geochemical gradients (pH, T, ionic strength), imposing cyclical osmotic and shear selection.',
        citationNote: 'Landscape-scale coupling framework in Damer & Deamer (2020), Astrobiology 20:429–452.',
      },
    },
  },

  // HYDROTHERMAL POND (m)
  {
    id: 'pond-wet',
    scale: 'pond',
    phase: 'wet',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Hot Spring Pool — Rain Refills & Mixes the Water',
        summary:
          'Warm rainwater fills the rocky bowl and gently stirs dissolved minerals and tiny organic molecules.',
        mechanism:
          'Because rainwater has very little salt, oily molecules can float freely and curl into microscopic bubbles instead of clumping.',
        citationNote: 'Tested directly in natural hot springs in New Zealand and California.',
      },
      process: {
        title: 'Hydrothermal Basin — Hydration & Solute Mixing',
        summary:
          'Rainwater and geothermal inflow maintain a warm acidic freshwater pool containing volcanic organics and dissolved amphiphiles.',
        mechanism:
          'Low salt levels allow amphiphiles to self-assemble into free-floating vesicles while warm convection mixes solutes across the sinter basin.',
        citationNote: 'Demonstrated in field experiments at Rotorua and Bumpass Hell geothermal pools.',
      },
      technical: {
        title: 'Hydrothermal Freshwater Basin — Aqueous Dispersion Phase',
        summary:
          'Meteoric recharge sustains an acidic (pH 4.2–6.0), low-ionic-strength (I < 10 mM) geothermal pool enriched in volcanogenic and exogenous organics.',
        mechanism:
          'Thermal buoyancy convection homogenizes solute concentrations while favorable hydration energy allows short-chain amphiphiles above CVC to maintain closed vesicular bilayers.',
        citationNote: 'Validated via in situ geothermal field experiments (Deamer et al., Rotorua & Bumpass Hell).',
      },
    },
  },
  {
    id: 'pond-moist',
    scale: 'pond',
    phase: 'moist',
    epistemic: 'hypothetical',
    copy: {
      simple: {
        title: 'Shrinking Pool Edge — Crowded Damp Gel',
        summary:
          'As heat shrinks the pool, microscopic bubbles settle along the wet rim into a thick, damp layer.',
        mechanism:
          'Packed tightly together in a moist gel, neighboring bubbles may share trapped molecules and help protect each other from breaking.',
        citationNote: 'A scientific hypothesis proposed by Damer & Deamer (2020).',
      },
      process: {
        title: 'Evaporating Sinter Margin — Moist Hydrogel Phase',
        summary:
          'As water recedes, descending vesicles crowd along porous silica margins into a damp, collective hydrogel.',
        mechanism:
          'Closely packed compartments in a moist gel are proposed to function as a shared network that exchanges oligomers and buffers fragile boundaries.',
        citationNote: 'Hypothetical ecological intermediate proposed in Damer & Deamer (2020).',
      },
      technical: {
        title: 'Capillary Margin — Crowded Protocell Hydrogel Mesophase',
        summary:
          'Evaporative drawdown concentrates suspended vesicles at the air–water–silica meniscus into a jammed, hydrated lamellar–vesicular gel.',
        mechanism:
          'Hypothesized "progenote" collective: transient bilayer contact defects facilitate lateral diffusion of monomers and short oligomers without catastrophic lumen dilution.',
        citationNote: 'Hypothetical intermediate transition in the coupled-gel model (Damer & Deamer, 2020).',
      },
    },
  },
  {
    id: 'pond-dry',
    scale: 'pond',
    phase: 'dry',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Dried Pool Crust — Heat & Sun Drive Linking',
        summary:
          'Volcanic heat and sunlight evaporate the water away, leaving a warm dry crust packed with concentrated ingredients.',
        mechanism:
          'With the water gone, simple molecules pressed close together can snap into longer chains instead of being broken apart by water.',
        citationNote: 'Repeatedly shown in laboratory wet–dry cycle experiments.',
      },
      process: {
        title: 'Desiccated Sinter Crust — Dry Concentration & Condensation',
        summary:
          'Geothermal heat and sunlight evaporate standing water, leaving thin dried lipid–mineral films exposed to warm rock and UV.',
        mechanism:
          'Removing bulk water reverses water-driven breakdown and pushes tightly packed monomers to bond together into longer chains.',
        citationNote: 'Thermodynamically established and reproduced in wet–dry cycling reactors.',
      },
      technical: {
        title: 'Anhydrous Sinter Crust — Condensation Thermodynamics',
        summary:
          'Combined geothermal and radiative heating drives bulk desiccation (a_w → 0.05), collapsing vesicular lipids into stacked evaporite–lamellar films.',
        mechanism:
          'Low water activity shifts ester and phosphodiester condensation equilibria from endergonic (ΔG > 0 in bulk water) toward spontaneous covalent polymerization (ΔG < 0).',
        citationNote: 'Verified by dry-film nucleotide/hydroxy-acid wet–dry cycling thermodynamics.',
      },
    },
  },
  {
    id: 'pond-rehydration',
    scale: 'pond',
    phase: 'rehydration',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Rain Returns — New Bubbles Bud & Fragile Ones Pop',
        summary:
          'Fresh rainfall pours back onto the dried crust, lifting new microscopic bubbles back into the water.',
        mechanism:
          'The sudden rush of water is a tough test: weak bubbles burst and spill their contents, while sturdier ones survive with their trapped cargo.',
        citationNote: 'Directly observed under microscopes when dried lipid films are re-wetted.',
      },
      process: {
        title: 'Rain & Geyser Refill — Rehydration & Survival Filter',
        summary:
          'Fresh rainfall or hydrothermal splash re-floods the dried sinter rim, budding newly formed compartments back into suspension.',
        mechanism:
          'Sudden rehydration creates osmotic pressure and water shear: unstable vesicles rupture and redistribute their cargo, while stabilized ones persist into the next cycle.',
        citationNote: 'Experimentally observed vesicle budding and differential survival on rehydration.',
      },
      technical: {
        title: 'Meteoric Rehydration — Lamellar Swelling & Osmotic Stress',
        summary:
          'Rapid influx of low-osmolarity rainwater hydrates stacked multilamellar lipid crusts, driving curvature-induced vesicle fission into bulk solution.',
        mechanism:
          'Transmembrane osmotic gradients (ΔΠ) generate lateral membrane tension σ; vesicles exceeding lysis tension σ_c rupture and recycle polymers, filtering for membrane-stabilized compartments.',
        citationNote: 'Experimentally characterized via rehydration microscopy and osmotic-lysis assays.',
      },
    },
  },

  // MINERAL SURFACE (mm)
  {
    id: 'mineral-wet',
    scale: 'mineral',
    phase: 'wet',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Tiny Rock Pores — Sheltered Pockets in the Sinter',
        summary:
          'Millimeter-sized pits in the volcanic mineral crust act like tiny bowls that shield delicate molecules from wind and harsh UV.',
        mechanism:
          'Mineral crystal edges attract organic molecules and gather them along the curved water rim.',
        citationNote: 'Confirmed by mineral-surface adsorption studies.',
      },
      process: {
        title: 'Porous Silica Sinter — Mineral Adsorption & Thin Water Film',
        summary:
          'Millimeter-scale cavities in basalt and silica sinter shelter organic solutes from scouring and intense solar UV.',
        mechanism:
          'Charged mineral surfaces adsorb organic precursors and concentrate amphiphiles along capillary meniscus edges as water circulates.',
        citationNote: 'Confirmed by mineral-adsorption and silica-sinter preservation studies.',
      },
      technical: {
        title: 'Amorphous Silica Sinter — Electrical Double-Layer Adsorption',
        summary:
          'Sub-millimeter porous siliceous sinter cavities provide UV-attenuating micro-reactors with high surface-area-to-volume ratios.',
        mechanism:
          'Surface silanol (Si–OH / Si–O⁻) and pyrite sites electrostatically adsorb polar monomers and pin amphiphilic monolayers along three-phase capillary contact lines.',
        citationNote: 'Supported by silica–nucleotide adsorption isotherms and Archean sinter petrography.',
      },
    },
  },
  {
    id: 'mineral-moist',
    scale: 'mineral',
    phase: 'moist',
    epistemic: 'hypothetical',
    copy: {
      simple: {
        title: 'Damp Rock Crevice — Cozy Pocket for Crowded Bubbles',
        summary:
          'A thin clinging film of water holds clusters of bubbles safely inside a millimeter-wide rock pocket.',
        mechanism:
          'Sitting close together in the damp pit keeps ingredients from washing away while letting small molecules drift from one bubble to another.',
        citationNote: 'A proposed prebiotic niche linking geology and early compartments.',
      },
      process: {
        title: 'Meniscus Hydrogel Pocket — Capillary Confinement',
        summary:
          'Thin capillary water films retain densely packed vesicle aggregates inside millimeter-scale sinter crevices.',
        mechanism:
          'Capillary confinement is hypothesized to protect protocell clusters from washout while allowing slow exchange of monomers and short chains.',
        citationNote: 'Hypothetical prebiotic niche bridging mineral pores and communal protocells.',
      },
      technical: {
        title: 'Capillary Meniscus — Confined Hydrogel Micro-Niche',
        summary:
          'Laplace capillary pressure retains a hydrated thin-film hydrogel within millimeter-scale sinter pores during evaporative recession.',
        mechanism:
          'Geometric confinement suppresses bulk advective loss while maintaining short inter-vesicular diffusion path lengths for horizontal oligomer transfer.',
        citationNote: 'Hypothetical micro-habitat model for coupled prebiotic compartment communities.',
      },
    },
  },
  {
    id: 'mineral-dry',
    scale: 'mineral',
    phase: 'dry',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Dry Mineral Pit — Trapped Organic Crust',
        summary:
          'When the water dries out, oily and organic residues flatten neatly into the bottom of the mineral pocket.',
        mechanism:
          'The sunken rock pocket traps concentrated ingredients together so they do not blow away before the next rain.',
        citationNote: 'Observed in X-ray and microscope studies of dried films on minerals.',
      },
      process: {
        title: 'Evaporite Film & Mineral Interface — Dry Confinement',
        summary:
          'During drying, organic films collapse flush against mineral grain boundaries where residual bound water aligns amphiphiles.',
        mechanism:
          'Confined mineral micro-pockets prevent washout while trapping high local monomer concentrations inside drying lipid crusts.',
        citationNote: 'Observed by X-ray diffraction and AFM of dried lipid–nucleotide mineral films.',
      },
      technical: {
        title: 'Mineral-Templated Evaporite — Lamellar Solid-State Interface',
        summary:
          'Evaporation collapses amphiphilic mesophases onto crystalline quartz/pyrite and amorphous silica substrates with residual structural water.',
        mechanism:
          'Substrate topography templates smectic lamellar ordering (d-spacing ~3.5–4.8 nm), preserving localized supersaturated monomer pockets across anhydrous intervals.',
        citationNote: 'Characterized by grazing-incidence XRD and AFM of dried lipid–monomer films.',
      },
    },
  },
  {
    id: 'mineral-rehydration',
    scale: 'mineral',
    phase: 'rehydration',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Water Creeps Back In — Lifting Fresh Bubbles Off the Rock',
        summary:
          'Returning rainwater creeps across the mineral pit, swelling the dry crust so spherical bubbles pinch free.',
        mechanism:
          'Each newly formed bubble scoops up whatever molecules happened to be sitting right beside it in that rock pocket.',
        citationNote: 'Directly filmed with fluorescence microscopy during lab rehydration cycles.',
      },
      process: {
        title: 'Capillary Wetting & Film Detachment',
        summary:
          'Advancing freshwater films swell dried amphiphilic crusts off mineral pores, budding off fresh populations of vesicles.',
        mechanism:
          'Hydration forces separate stacked lipid layers until spherical vesicles pinch free, randomly sampling the polymers formed inside that pore.',
        citationNote: 'Directly imaged via fluorescence microscopy during controlled rehydration.',
      },
      technical: {
        title: 'Capillary Imbibition — Hydration-Force Budding Detachment',
        summary:
          'Advancing low-ionic-strength capillary fronts hydrate inter-lamellar headgroup planes, driving osmotic swelling and delamination from the sinter substrate.',
        mechanism:
          'Bending elasticity and spontaneous curvature instabilities pinch off unilamellar and multilamellar vesicles, stochastically encapsulating local reaction products.',
        citationNote: 'Imaged in situ via confocal fluorescence microscopy during wet–dry cycling.',
      },
    },
  },

  // PROTOCELLS (µm)
  {
    id: 'protocell-wet',
    scale: 'protocell',
    phase: 'wet',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Microscopic Oily Bubbles Trapping Molecules',
        summary:
          'Tiny soap-like bubbles enclose random mixes of molecules—like millions of microscopic test tubes floating in the pool.',
        mechanism:
          'Each bubble holds a slightly different mix inside. Weak or leaky bubbles lose their trapped contents to the surrounding water.',
        citationNote: 'Demonstrated in labs using fatty-acid bubbles trapping RNA strands.',
      },
      process: {
        title: 'Hydrophobic Vesicles & Stochastic Trapping',
        summary:
          'Micrometer-scale amphiphilic vesicles enclose random subsets of simple molecules and growing chains, running parallel chemical experiments.',
        mechanism:
          'Each compartment tests a distinct combination of trapped cargo. Unstable membranes leak or rupture while stabilized ones retain their contents.',
        citationNote: 'Experimentally demonstrated with fatty-acid/monoglyceride vesicles encapsulating RNA.',
      },
      technical: {
        title: 'Amphiphilic Vesicles — Stochastic Compartmentalization',
        summary:
          'Micrometer-scale lipid bilayers (0.6–4.8 µm) partition polydisperse monomer and oligomer populations into discrete aqueous micro-compartments.',
        mechanism:
          'Poisson-like stochastic encapsulation generates combinatorial compositional diversity; low-stability bilayers suffer diffusive leakage and hydrolytic turnover.',
        citationNote: 'Experimentally established in fatty-acid/monoglyceride encapsulation assays (Deamer; Szostak).',
      },
    },
  },
  {
    id: 'protocell-moist',
    scale: 'protocell',
    phase: 'moist',
    epistemic: 'hypothetical',
    copy: {
      simple: {
        title: 'Crowded Bubble Clusters Sharing Their Trapped Cargo',
        summary:
          'As the water gets shallow, bubbles press together into clumps and occasionally pass trapped chains to their neighbors.',
        mechanism:
          'Sharing useful molecules between touching bubbles could help helpful traits spread even before true living cells existed.',
        citationNote: 'A hypothetical evolutionary bridge before modern genetics.',
      },
      process: {
        title: 'Protocell Hydrogel & Horizontal Cargo Exchange',
        summary:
          'Crowded vesicles press into moist gel clusters, transiently exchanging polymer strands across shared boundaries.',
        mechanism:
          'Horizontal sharing within a hydrogel is hypothesized to spread rare membrane-stabilizing or catalytic chains across neighboring compartments.',
        citationNote: 'Hypothetical transition: combinatorial sharing in prebiotic hydrogels.',
      },
      technical: {
        title: 'Jammed Vesicle Hydrogel — Lateral Macromolecular Exchange',
        summary:
          'Evaporative packing induces non-bilayer junction defects between apposed vesicles within a viscoelastic amphiphilic hydrogel.',
        mechanism:
          'Hypothesized horizontal transfer redistributes membrane-stabilizing or proto-catalytic oligomers across compartments prior to template-directed vertical inheritance.',
        citationNote: 'Hypothetical evolutionary transition: communal progenote selection (Damer & Deamer, 2020).',
      },
    },
  },
  {
    id: 'protocell-dry',
    scale: 'protocell',
    phase: 'dry',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Flattened Oily Sheets Sandwiching Trapped Ingredients',
        summary:
          'When the pool dries up, round bubbles flatten and merge into stacked oily sheets with trapped molecules pressed right between them.',
        mechanism:
          'Molecules from neighboring bubbles mix together inside the flat sheets, creating fresh combinations for the next rainstorm.',
        citationNote: 'Verified by X-ray scattering of dried fatty-acid and lipid films.',
      },
      process: {
        title: 'Collapsed Multilamellar Lipid Matrix',
        summary:
          'During drying, spherical vesicles flatten and fuse into stacked horizontal bilayer sheets sandwiching concentrated solutes.',
        mechanism:
          'Chains formed inside one vesicle mix with neighboring molecules inside the dry layered matrix, reshuffling combinations before rehydration.',
        citationNote: 'Verified by small-angle X-ray scattering (SAXS) of dried lipid films.',
      },
      technical: {
        title: 'Dehydrated Multilamellar Mesophase (L_α / L_β)',
        summary:
          'Dehydration collapses discrete vesicular topologies into extended planar multilamellar stacks confining interstitial solute monolayers.',
        mechanism:
          'Fusion resets compartmental boundaries and permits 2D lateral diffusion and inter-lamellar condensation across previously isolated oligomer pools.',
        citationNote: 'Verified via small-angle X-ray scattering (SAXS) of dried amphiphile–nucleic acid films.',
      },
    },
  },
  {
    id: 'protocell-rehydration',
    scale: 'protocell',
    phase: 'rehydration',
    epistemic: 'hypothetical',
    copy: {
      simple: {
        title: 'New Bubbles Form — Tougher Cargo Helps Them Survive',
        summary:
          'Returning water puffs the flat sheets back into bubbles; bubbles holding helpful chains are less likely to burst.',
        mechanism:
          'Cycle after cycle, fragile bubbles pop while tougher ones keep going—gradually building more complex cargo, though harsh conditions can still wipe them all out.',
        citationNote: 'Bubble formation is lab-proven; long-term evolution toward life remains a hypothesis.',
      },
      process: {
        title: 'Budding & Differential Compartment Survival',
        summary:
          'Rehydrating bilayers pinch into new vesicles; those trapping membrane-stabilizing polymers resist osmotic rupture.',
        mechanism:
          'Repeated cycles of destruction and selective survival are hypothesized to ratchet molecular complexity upward—while harsh shocks can drive extinction.',
        citationNote: 'Encapsulation is experimentally observed; sustained evolutionary ratcheting is hypothetical.',
      },
      technical: {
        title: 'Rehydration Budding — Differential Lysis & Combinatorial Ratchet',
        summary:
          'Swelling multilamellar stacks bud progeny vesicles subjected to hypo-osmotic tension; oligomers with high membrane affinity raise critical lysis tension.',
        mechanism:
          'Iterative synthesis–encapsulation–lysis cycles are hypothesized to act as a kinetic selection ratchet enriching stabilizing/catalytic motifs, though supercritical UV/thermal stress drives extinction.',
        citationNote: 'Vesicle budding is empirical; multi-cycle evolutionary ratcheting remains hypothetical.',
      },
    },
  },

  // MOLECULAR (nm)
  {
    id: 'molecular-dry',
    scale: 'molecular',
    phase: 'dry',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Dry Sandwich — Building Blocks Link Into Chains',
        summary:
          'Squeezed tightly between flat oily layers with the water gone, small building blocks snap together into longer chains.',
        mechanism:
          'Normally water breaks chemical links apart; removing the water lets chains grow naturally without any living enzymes.',
        citationNote: 'Demonstrated in labs with simple genetic building blocks in wet–dry cycles.',
      },
      process: {
        title: 'Inter-Lamellar Condensation Polymerization',
        summary:
          'Monomers pressed between parallel hydrophobic–hydrophilic lipid layers align and bond into longer RNA-like or peptide chains.',
        mechanism:
          'Removing water lowers the energy barrier to bond formation, building 10–50+ unit chains without biological enzymes.',
        citationNote: 'Experimentally demonstrated with 5′-mononucleotides in lipid-assisted wet–dry cycles.',
      },
      technical: {
        title: 'Anhydrous Inter-Lamellar Condensation Kinetics',
        summary:
          'Monomers sterically aligned within dehydrated hydrophilic inter-lamellar galleries (d ≈ 0.8–1.2 nm) undergo non-enzymatic condensation into oligomeric backbones.',
        mechanism:
          'Reduced water activity (a_w ≪ 1) and entropic 2D pre-organization overcome the positive ΔG° of phosphodiester/ester bond formation, yielding 10–50+ mer polymers.',
        citationNote: 'Experimentally verified via HPLC/nanopore sequencing of lipid-assisted nucleotide condensation.',
      },
    },
  },
  {
    id: 'molecular-wet',
    scale: 'molecular',
    phase: 'wet',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Oily Walls Face Water While Chains Fight Breakdown',
        summary:
          'Hydrophobic molecules point their water-loving heads outward and tuck oily tails together—trapping chains inside.',
        mechanism:
          'In open water, chemical chains constantly break apart unless folding up or sticking near the oily wall helps shield them.',
        citationNote: 'Well-established chemistry of soap-like membranes and water breakdown.',
      },
      process: {
        title: 'Bilayer Self-Assembly & Hydrolytic Stress',
        summary:
          'Amphiphiles orient polar heads toward water and bury hydrophobic tails inward, while dissolved polymers face constant water breakdown.',
        mechanism:
          'In bulk water, chemical backbones steadily cleave apart unless protected by folding, mineral surfaces, or bilayer association.',
        citationNote: 'Fundamental aqueous thermodynamics and experimental hydrolysis kinetics.',
      },
      technical: {
        title: 'Hydrophobic-Effect Bilayer Assembly & Aqueous Hydrolysis',
        summary:
          'Entropic exclusion of water from aliphatic acyl chains stabilizes amphiphilic bilayers while hydrated oligomers undergo continuous nucleophilic hydrolysis.',
        mechanism:
          'Backbone persistence depends on kinetic stabilization via intramolecular base-stacking/folding, mineral chelation, or electrostatic headgroup association.',
        citationNote: 'Established soft-matter thermodynamics and experimental phosphodiester hydrolysis rates.',
      },
    },
  },
  {
    id: 'molecular-moist',
    scale: 'molecular',
    phase: 'moist',
    epistemic: 'hypothetical',
    copy: {
      simple: {
        title: 'Tiny Gaps Let Small Pieces In While Keeping Big Chains Trapped',
        summary:
          'When oily walls press close together, brief tiny gaps let small building blocks slip through while longer folded chains stay trapped inside.',
        mechanism:
          'Some folded chains may cling to the oily wall, reinforcing it and helping new links form nearby.',
        citationNote: 'A proposed molecular mechanism for how trapped chains began helping their bubbles.',
      },
      process: {
        title: 'Transient Bilayer Pores & Polymer–Membrane Coupling',
        summary:
          'Closely pressed bilayers form brief defects that admit small monomers while retaining longer folded polymers.',
        mechanism:
          'Folded oligomers are hypothesized to bind membrane headgroups, lowering leakiness and anchoring proto-catalytic sites near the wall.',
        citationNote: 'Hypothetical molecular mechanism for emergent polymer–membrane synergy.',
      },
      technical: {
        title: 'Transient Bilayer Defects & Amphiphile–Oligomer Coupling',
        summary:
          'Thermal fluctuations in closely apposed short-chain bilayers create transient hydrophilic pores selectively permeable to low-MW monomers over folded oligomers.',
        mechanism:
          'Hypothesized electrostatic/amphipathic binding of folded oligomers to polar headgroups reduces bilayer permeability and localizes proto-catalytic microenvironments.',
        citationNote: 'Hypothetical molecular transition toward functional polymer–membrane coupling.',
      },
    },
  },
  {
    id: 'molecular-rehydration',
    scale: 'molecular',
    phase: 'rehydration',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Rushing Water Swells Layers & Traps Longer Chains',
        summary:
          'Water molecules rush between the flat oily layers, pushing them apart so they curl closed around newly grown chains.',
        mechanism:
          'Longer chains get caught inside the closing bubble while tiny leftover pieces slip freely in and out.',
        citationNote: 'Observed in lab experiments rehydrating layered lipids and genetic chains.',
      },
      process: {
        title: 'Hydration Swelling & Chain Encapsulation',
        summary:
          'Water rushes between hydrophilic headgroup layers, separating stacked sheets into curved vesicular bilayers.',
        mechanism:
          'Newly elongated polymers become trapped inside the closing water core while free monomers diffuse across leaky primitive membranes.',
        citationNote: 'Demonstrated in laboratory rehydration of lipid–nucleic acid lamellar stacks.',
      },
      technical: {
        title: 'Inter-Lamellar Hydration Swelling & Topological Closure',
        summary:
          'Rapid solvent intercalation between polar headgroup planes generates repulsive hydration pressure, driving lamellar-to-vesicular phase transition.',
        mechanism:
          'High-MW condensed polymers exceed transient pore cutoffs and remain kinetically trapped inside the closing aqueous lumen while monomers equilibrate across the bilayer.',
        citationNote: 'Empirically established via rehydration encapsulation of oligomers in lipid mesophases.',
      },
    },
  },

  // MIGRATION PHASE ACROSS ALL 5 SCALES
  {
    id: 'landscape-migration',
    scale: 'landscape',
    phase: 'migration',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Volcanic Terraces — Overflow Streams Link Ponds to the Sea',
        summary:
          'Overflowing streams pour downhill from the upper pool to the middle and lower pools, and finally down into the ancient ocean.',
        mechanism:
          'Bubbles riding these streams pick up fresh ingredients from each neighboring pool—and the toughest ones reach the salty ocean where they can develop further.',
        citationNote: 'Downhill stream connection is observed in real volcanic terraces; marine cell survival is a hypothesis.',
      },
      process: {
        title: 'Terraced Basins — Downhill Overflow & Sea Dispersal',
        summary:
          'Full hydrothermal terraces spill downhill along basalt gullies, linking chemically distinct ponds and draining toward the primordial ocean.',
        mechanism:
          'Advective overflow sweeps vesicles from pond to pond to gather complementary building blocks, eventually delivering stabilized compartments to coastal seawater.',
        citationNote: 'Hydrological connectivity is empirically observed; oceanic colonization by hot-spring protocells is hypothetical.',
      },
      technical: {
        title: 'Cascading Hydrothermal Terraces — Advective Inter-Basin Dispersal',
        summary:
          'Overflow discharge connects vertically stepped geothermal terraces (phosphate-rich, amphiphile-rich, clay-peptide) to the littoral margin of the Hadean ocean.',
        mechanism:
          'Sequential inter-basin transport couples distinct geochemical niches, enabling combinatorial cargo enrichment prior to coastal divalent-cation stress testing.',
        citationNote: 'Geomorphological transport is empirical; littoral adaptation of terrestrial protocells is hypothetical (Damer & Deamer, 2020).',
      },
    },
  },
  {
    id: 'pond-migration',
    scale: 'pond',
    phase: 'migration',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Overflow Spillway — Bubbles Travel Between Neighboring Pools',
        summary:
          'Water spills over the rocky lip of one pool and flows into the next pool downhill, carrying tiny bubbles along with it.',
        mechanism:
          'Each pool collects different ingredients. Traveling from pool to pool lets bubbles gather oily walls, genetic building blocks, and protein pieces together.',
        citationNote: 'Based on how cascading volcanic hot springs mix water and minerals.',
      },
      process: {
        title: 'Inter-Pond Overflow — Vesicle Migration & Material Gathering',
        summary:
          'Spillover currents transport vesicles out of one terrace into neighboring basins with different accumulated chemistry.',
        mechanism:
          'By passing through phosphate, amphiphile, and clay-peptide pools, migrating vesicles collect complementary molecules that strengthen membranes before reaching the sea.',
        citationNote: 'Terrace-to-terrace mixing is geologically grounded; cumulative prebiotic gathering is modeled.',
      },
      technical: {
        title: 'Spillway Discharge — Chemically Coupled Inter-Basin Flux',
        summary:
          'Supercritical basin recharge drives advective transfer of vesicular populations across neighboring geochemical reactors along the sinter cascade.',
        mechanism:
          'Migrating compartments sample distinct precursor reservoirs (nucleotides, short-chain amphiphiles, amino-acid oligomers), elevating compositional diversity and bilayer resilience.',
        citationNote: 'Coupled multi-basin chemical reactors follow the landscape scenario of Damer & Deamer (2020).',
      },
    },
  },
  {
    id: 'mineral-migration',
    scale: 'mineral',
    phase: 'migration',
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Rushing Rock Channels — Sweeping Bubbles Into New Pockets',
        summary:
          'Water flowing across millimeter-wide mineral ridges lifts bubbles out of sheltered pits and carries them downstream.',
        mechanism:
          'Gentle currents move bubbles into fresh mineral pockets filled with different raw ingredients without smashing the sturdier ones.',
        citationNote: 'Matches microfluidic shear tests on fatty-acid vesicles.',
      },
      process: {
        title: 'Sinter Micro-Channels — Shear Transport & Redeposition',
        summary:
          'Advective overflow sweeps vesicles out of millimeter sinter pores into downstream mineral crevices with distinct adsorbed solutes.',
        mechanism:
          'Fluid shear tests membrane cohesion during transport while redepositing surviving compartments into fresh mineral-catalyzed micro-niches.',
        citationNote: 'Supported by microfluidic vesicle shear-stress experiments.',
      },
      technical: {
        title: 'Advective Pore Flushing — Hydrodynamic Shear Selection',
        summary:
          'Spillway flow imposes laminar and turbulent shear gradients across porous silica crevices, entraining detached vesicles into downstream runoff.',
        mechanism:
          'Shear-resistant bilayers survive advective entrainment and settle into downstream clay/mineral adsorption niches enriched in orthogonal monomer species.',
        citationNote: 'Constrained by microfluidic shear-lysis thresholds of mixed amphiphile membranes.',
      },
    },
  },
  {
    id: 'protocell-migration',
    scale: 'protocell',
    phase: 'migration',
    epistemic: 'hypothetical',
    copy: {
      simple: {
        title: 'Migrating Bubbles Gather New Materials & Reach the Sea',
        summary:
          'Bubbles ride water currents into new pools, picking up extra ingredients—and the toughest ones reach the sea and start acting like early living cells.',
        mechanism:
          'Salty seawater pops fragile bubbles right away, so only compartments reinforced by multiple gathered ingredients survive and keep developing in the ocean.',
        citationNote: 'How early bubbles adapted to salty seawater to become true cells is an active scientific hypothesis.',
      },
      process: {
        title: 'Migrating Vesicles & Coastal Adaptation Into Early Cells',
        summary:
          'Drifting compartments gather complementary molecules from neighboring ponds; those reaching the primordial sea face severe marine salt shock.',
        mechanism:
          'Stabilized multi-cargo vesicles that withstand marine salinity are hypothesized to transition into self-sustaining marine protocells capable of budding and colonizing coastlines.',
        citationNote: 'Hypothetical evolutionary transition: freshwater-to-marine cellular adaptation (Damer & Deamer, 2020).',
      },
      technical: {
        title: 'Inter-Basin Migration & Littoral Salt-Shock Adaptation',
        summary:
          'Migrating vesicles incorporate heterogeneous precursors across terraced basins before encountering marine ionic strength (high [Na⁺], [Mg²⁺], [Ca²⁺]) at the littoral boundary.',
        mechanism:
          'Hypothesized evolutionary bottleneck: vesicles stabilized by polymer–membrane coupling and mixed amphiphile/peptide coats resist divalent-cation precipitation and transition toward autonomous marine cells.',
        citationNote: 'Hypothetical freshwater-to-marine transition in Damer & Deamer (2020), Astrobiology 20:429–452.',
      },
    },
  },
  {
    id: 'molecular-migration',
    scale: 'molecular',
    phase: 'migration',
    epistemic: 'hypothetical',
    copy: {
      simple: {
        title: 'Mixed Ingredients Reinforce Walls Against Salty Seawater',
        summary:
          'As bubbles pick up oily molecules, chain pieces, and protein-like bits from different pools, their walls grow much tougher.',
        mechanism:
          'Extra reinforcing pieces tucked into the oily wall stop seawater salts from clumping and tearing the bubble open.',
        citationNote: 'Tests show mixed lipid-peptide walls handle salt much better than pure fatty-acid walls.',
      },
      process: {
        title: 'Heterogeneous Membrane Reinforcement & Salt Tolerance',
        summary:
          'Combining amphiphiles, short peptides, and nucleic-acid oligomers gathered from distinct ponds stabilizes primitive bilayers.',
        mechanism:
          'Short hydrophobic peptides and stabilizing chains embedded in the bilayer are hypothesized to shield polar headgroups from seawater magnesium and calcium ions.',
        citationNote: 'Supported by salt-tolerance experiments on mixed lipid–peptide membranes; cellular transition remains hypothetical.',
      },
      technical: {
        title: 'Compositional Membrane Stabilization Against Divalent Cations',
        summary:
          'Incorporation of peptide-like oligomers and multi-class amphiphiles gathered across coupled basins modifies bilayer packing and surface charge density.',
        mechanism:
          'Steric and electrostatic shielding of carboxylate headgroups raises tolerance to marine [Mg²⁺]/[Ca²⁺], enabling sustained compartmental integrity in littoral seawater.',
        citationNote: 'Supported by mixed-amphiphile/amino-acid salt-tolerance assays; full cellular emergence is hypothetical.',
      },
    },
  },
];

// Dynamic special-case annotations (Early simple-only, Active volcanic episode, Extinction)
const SPECIAL_ANNOTATIONS: Record<
  'extinct' | 'simple-molecular' | 'simple-protocell' | 'volcanic-landscape' | 'volcanic-pond',
  { epistemic: EpistemicStatus; copy: Record<ExplanationDepth, DepthCopyBlock> }
> = {
  extinct: {
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Bubbles Wiped Out — Back to Simple Ingredients',
        summary:
          'Intense heat, harsh sunlight, and rushing water broke the chains and popped every bubble faster than new ones could form.',
        mechanism:
          'Life is not guaranteed to appear. Most early volcanic pools probably failed over and over when conditions grew too harsh.',
        citationNote: 'Reflects real physical limits of heat, UV light, and fragile membranes.',
      },
      process: {
        title: 'Prebiotic Extinction & Sterile Reset',
        summary:
          'Volcanic heat, UV breakdown, and osmotic rupture outpaced dry-phase synthesis, leaving no intact vesicles.',
        mechanism:
          'Prebiotic chemistry is not predetermined to succeed. Most local hydrothermal pools likely underwent repeated dead-ends and extinctions under early Earth volatility.',
        citationNote: 'Reflects known thermal/UV degradation thresholds and stochastic survival limits.',
      },
      technical: {
        title: 'Supercritical Stress — Prebiotic Extinction & Sterile Equilibrium',
        summary:
          'Combined thermal denaturation, UV-C photolysis, and hypo-osmotic lysis exceeded dry-phase condensation and self-assembly rates, collapsing vesicular populations to zero.',
        mechanism:
          'Non-deterministic stochastic chemistry implies most Hadean micro-basins reverted to thermodynamic equilibrium (abiotic monomeric pool) rather than crossing an evolutionary threshold.',
        citationNote: 'Constrained by experimental hydrolytic, photolytic, and osmotic rupture thresholds.',
      },
    },
  },
  'simple-molecular': {
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Only Simple Molecules So Far — No Chains or Bubbles Yet',
        summary:
          'In the first cycles, the pool only holds simple ingredients: water, CO₂ gas, volcanic ash, and tiny basic molecules.',
        mechanism:
          'Before complex chains or oily bubbles can appear, repeated volcanic eruptions and sunny drying cycles must slowly build up oily molecules.',
        citationNote: 'Matches early volcanic chemistry before membranes can self-assemble.',
      },
      process: {
        title: 'Simple Volcanic & Combustion Molecules Only',
        summary:
          'During early cycles, only simple abiotic molecules (H₂O, dissolved CO₂, ash minerals, and small combustion organics) circulate — no complex polymers or membranes exist yet.',
        mechanism:
          'Repeated volcanic feedstock pulses and heat–sun drying cycles are needed to build hydrophobic amphiphiles up to the threshold where trapping membranes emerge.',
        citationNote: 'Consistent with volcanic feedstock chemistry and membrane assembly thresholds.',
      },
      technical: {
        title: 'Sub-CVC Abiotic Monomer & Volcanogenic Gas Regime',
        summary:
          'Early cycles reside strictly below Critical Vesicle Concentration (CVC): only low-MW solutes (H₂O, dissolved CO₂/H₂CO₃, CO, HCN, short aliphatics) diffuse in bulk solution.',
        mechanism:
          'Iterative Fischer–Tropsch-type volcanic synthesis and evaporative concentration are required to surpass amphiphile CVC before mesophase ordering or lamellar condensation can initiate.',
        citationNote: 'Grounded in amphiphile CVC phase diagrams and volcanogenic prebiotic feedstock models.',
      },
    },
  },
  'simple-protocell': {
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Empty Water Pocket — No Oily Bubbles Yet',
        summary:
          'Right now you only see tiny simple specks drifting in the warm rock pocket—no oily bubbles have formed yet.',
        mechanism:
          'Wait a few rain-and-volcano cycles: once enough oily molecules build up from volcanic chemistry, bubbles will begin forming and trapping these specks.',
        citationNote: 'Bubbles only form once oily molecules reach a minimum concentration.',
      },
      process: {
        title: 'Pre-Membrane Pore — Before Hydrophobic Assembly',
        summary:
          'In these opening cycles, simple volcanic molecules and ash grains drift freely inside the mineral pore with no vesicles or lipid sheets yet.',
        mechanism:
          'As volcanic activity and drying cycles enrich hydrophobic amphiphiles, membranes will self-assemble and start trapping simple solutes.',
        citationNote: 'Reflects the minimum amphiphile concentration required for vesicle self-assembly.',
      },
      technical: {
        title: 'Pre-Vesicular Micro-Pore — Sub-CVC Aqueous Dispersion',
        summary:
          'Below Critical Vesicle Concentration (CVC), amphiphilic precursors remain monomeric; only suspended volcanic ash micro-grains and abiotic solutes occupy the silica pore.',
        mechanism:
          'Sufficient accumulation of hydrophobic hydrocarbon chains via cyclical volcanic influx and dehydration is required to trigger spontaneous bilayer closure.',
        citationNote: 'Consistent with thermodynamic phase boundaries for single-chain amphiphile assembly.',
      },
    },
  },
  'volcanic-landscape': {
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Volcanic Activity — Ash, CO₂ Gas, Simple Ingredients & Heat',
        summary:
          'The volcano erupts with falling dark ash, thick CO₂ smoke, glowing sparks, and intense heat across the island.',
        mechanism:
          'Volcanic smoke and ash drop raw carbon building blocks into the pool, while the extra heat helps the sun dry the water out.',
        citationNote: 'Based on how early Earth volcanoes supplied gases, heat, and raw chemistry.',
      },
      process: {
        title: 'Volcanic Activity — Ash Fallout, CO₂ & Geothermal Heat',
        summary:
          'Active eruptions blanket the island in volcanic ash, spike CO₂ levels, deliver simple combustion molecules (CO, HCN, CH₄), and add strong heat.',
        mechanism:
          'Volcanic outgassing supplies carbon feedstock and thermal energy that—combined with sunlight—evaporate the pond and concentrate raw ingredients.',
        citationNote: 'Supported by Hadean volcanogenic outgassing and hydrothermal synthesis models.',
      },
      technical: {
        title: 'Volcanogenic Eruptive Pulse — Tephra, pCO₂ Surge & Thermal Flux',
        summary:
          'Active magmatic degassing injects tephra ash, elevates local pCO₂ (up to ~6.5%), delivers reduced/combustion volatiles (CO, H₂, HCN, CH₄), and raises crustal heat flux.',
        mechanism:
          'Ash minerals provide catalytic surfaces (Fe/Ni/Si) while elevated volcanic enthalpy combines with solar irradiance to accelerate basin evaporation and solute supersaturation.',
        citationNote: 'Constrained by Hadean volcanic gas equilibria and catalytic mineral-ash chemistry.',
      },
    },
  },
  'volcanic-pond': {
    epistemic: 'experimental',
    copy: {
      simple: {
        title: 'Volcano Dusts the Pool — Ash, CO₂ & Heat Pour In',
        summary:
          'Dark volcanic ash and warm embers drift down onto the steaming pool as CO₂ gas and heat rise sharply.',
        mechanism:
          'Ash and simple burnt-carbon molecules enrich the water with raw ingredients while volcanic heat speeds up drying.',
        citationNote: 'Early Earth hot springs sat right beside active volcanic vents.',
      },
      process: {
        title: 'Volcanic Surge — Ash, CO₂ & Combustion Feedstock',
        summary:
          'Falling ash, rising CO₂, and simple combustion molecules enrich the warm basin while geothermal heat accelerates evaporation.',
        mechanism:
          'Dissolved CO₂ slightly acidifies the pool while volcanic carbon compounds replenish the monomer pool needed to build hydrophobic molecules.',
        citationNote: 'Supported by volcanogenic organic synthesis and acidic hot-spring geochemistry.',
      },
      technical: {
        title: 'Volcanogenic Basin Enrichment — Tephra, CO₂ Acidification & Enthalpy',
        summary:
          'Tephra deposition, elevated dissolved CO₂/H₂CO₃ (lowering pH), and reduced combustion feedstocks (CO, HCN, simple organics) recharge the basin during eruptive heat pulses.',
        mechanism:
          'Combined magmatic enthalpy and radiative forcing steepen evaporative flux (d[H₂O]/dt < 0), driving precursor concentration toward amphiphile synthesis and condensation.',
        citationNote: 'Consistent with coupled volcanogenic outgassing and subaerial hydrothermal kinetics.',
      },
    },
  },
};

export function selectAnnotation(
  scale: ScaleRegime,
  phase: HydrologicalPhase,
  status: TrajectoryStatus,
  episode: EnvironmentalEpisode = 'rain',
  depth: ExplanationDepth = 'process',
  lang: Language = 'en',
): ScientificAnnotation {
  if (status === 'population-extinct' && (scale === 'protocell' || scale === 'molecular')) {
    const spec = SPECIAL_ANNOTATIONS.extinct;
    const copy = lang === 'es' ? SPECIAL_ANNOTATIONS_ES.extinct[depth] : spec.copy[depth];
    return { id: 'extinct-trajectory', scale, phase, epistemic: spec.epistemic, ...copy };
  }

  if (status === 'abiotic-monomers' && (scale === 'protocell' || scale === 'molecular')) {
    const key = scale === 'molecular' ? 'simple-molecular' : 'simple-protocell';
    const spec = SPECIAL_ANNOTATIONS[key];
    const copy = lang === 'es' ? SPECIAL_ANNOTATIONS_ES[key][depth] : spec.copy[depth];
    return { id: `simple-only-${scale}`, scale, phase, epistemic: spec.epistemic, ...copy };
  }

  if (episode === 'volcanic' && (scale === 'landscape' || scale === 'pond')) {
    const key = scale === 'landscape' ? 'volcanic-landscape' : 'volcanic-pond';
    const spec = SPECIAL_ANNOTATIONS[key];
    const copy = lang === 'es' ? SPECIAL_ANNOTATIONS_ES[key][depth] : spec.copy[depth];
    return {
      id: `volcanic-episode-${scale}`,
      scale,
      phase,
      epistemic: spec.epistemic,
      ...copy,
    };
  }

  const exact = TIERED_ANNOTATIONS.find((a) => a.scale === scale && a.phase === phase);
  const picked =
    exact ??
    TIERED_ANNOTATIONS.find((a) => a.scale === scale && a.phase === 'any') ??
    TIERED_ANNOTATIONS.find((a) => a.scale === scale) ??
    TIERED_ANNOTATIONS[0];

  const copy =
    lang === 'es' && TIERED_ANNOTATIONS_ES[picked.id]
      ? TIERED_ANNOTATIONS_ES[picked.id][depth]
      : picked.copy[depth];

  return {
    id: picked.id,
    scale: picked.scale,
    phase: picked.phase,
    epistemic: picked.epistemic,
    ...copy,
  };
}

export function formatEpistemicLabel(
  epistemic: EpistemicStatus,
  depth: ExplanationDepth,
  compact = false,
  lang: Language = 'en',
): string {
  if (lang === 'es') {
    return formatEpistemicLabelEs(epistemic, depth, compact);
  }
  if (compact) {
    if (epistemic === 'experimental') {
      return depth === 'simple' ? 'Lab-tested' : 'Empirical';
    }
    return depth === 'simple' ? 'Hypothesis' : 'Hypothetical';
  }
  if (epistemic === 'experimental') {
    if (depth === 'simple') return '■ Tested in labs & nature';
    if (depth === 'process') return '■ Experimentally supported';
    return '■ Empirically constrained';
  }
  if (depth === 'simple') return '◇ Scientific hypothesis';
  if (depth === 'process') return '◇ Hypothetical transition';
  return '◇ Hypothetical evolutionary ratchet';
}

export function formatEpisodeLabel(
  episode: EnvironmentalEpisode,
  depth: ExplanationDepth,
  compact = false,
  lang: Language = 'en',
): string {
  if (lang === 'es') {
    return formatEpisodeLabelEs(episode, depth, compact);
  }
  if (compact) {
    if (episode === 'rain') {
      return depth === 'simple' ? 'Rain' : depth === 'process' ? 'Rain' : 'Hydration';
    }
    if (episode === 'volcanic') {
      return depth === 'simple' ? 'Volcano' : depth === 'process' ? 'Volcanic' : 'Outgassing';
    }
    if (episode === 'migration') {
      return depth === 'simple' ? 'Migrate' : depth === 'process' ? 'Migration' : 'Dispersal';
    }
    return depth === 'simple' ? 'Drying' : depth === 'process' ? 'Drying' : 'Desiccation';
  }

  if (episode === 'rain') {
    if (depth === 'simple') return 'Rain & water';
    if (depth === 'process') return 'Rain & hydration';
    return 'Meteoric hydration';
  }
  if (episode === 'volcanic') {
    if (depth === 'simple') return 'Volcano & ash';
    if (depth === 'process') return 'Volcanic activity';
    return 'Volcanogenic outgassing';
  }
  if (episode === 'migration') {
    if (depth === 'simple') return 'Stream migration';
    if (depth === 'process') return 'Pond migration';
    return 'Advective dispersal';
  }
  if (depth === 'simple') return 'Sun & drying';
  if (depth === 'process') return 'Heat & drying';
  return 'Thermal desiccation';
}

export function formatTrajectoryStatus(
  status: TrajectoryStatus,
  depth: ExplanationDepth = 'process',
  lang: Language = 'en',
): {
  label: string;
  epistemic: EpistemicStatus;
} {
  if (lang === 'es') {
    return formatTrajectoryStatusEs(status, depth);
  }
  switch (status) {
    case 'abiotic-monomers':
      return {
        label:
          depth === 'simple'
            ? 'Simple ingredients only'
            : depth === 'process'
              ? 'Simple molecules only'
              : 'Sub-CVC abiotic monomers',
        epistemic: 'experimental',
      };
    case 'oligomer-synthesis':
      return {
        label:
          depth === 'simple'
            ? 'Oily bubbles trapping stuff'
            : depth === 'process'
              ? 'Hydrophobic trapping'
              : 'CVC bilayer encapsulation',
        epistemic: 'experimental',
      };
    case 'vesicle-encapsulation':
      return {
        label:
          depth === 'simple'
            ? 'Longer chains trapped inside'
            : depth === 'process'
              ? 'Complex cargo trapped'
              : 'Oligomeric encapsulation',
        epistemic: 'experimental',
      };
    case 'pond-migration':
      return {
        label:
          depth === 'simple'
            ? 'Bubbles moving & gathering'
            : depth === 'process'
              ? 'Cross-pond migration'
              : 'Inter-basin advection',
        epistemic: 'experimental',
      };
    case 'marine-cells':
      return {
        label:
          depth === 'simple'
            ? 'Early cells growing in sea'
            : depth === 'process'
              ? 'Early marine cells'
              : 'Littoral cellular adaptation',
        epistemic: 'hypothetical',
      };
    case 'population-extinct':
      return {
        label:
          depth === 'simple'
            ? 'All bubbles wiped out'
            : depth === 'process'
              ? 'Protocell extinction'
              : 'Sterile equilibrium collapse',
        epistemic: 'experimental',
      };
  }
}

export function formatMilestoneCopy(
  milestone: ProgressionMilestone,
  depth: ExplanationDepth,
  lang: Language = 'en',
): { shortLabel: string; title: string; summary: string } {
  if (lang === 'es') {
    return MILESTONE_COPY_ES[milestone.id][depth];
  }
  const map: Record<
    ProgressionStageId,
    Record<ExplanationDepth, { shortLabel: string; title: string; summary: string }>
  > = {
    'simple-molecules': {
      simple: {
        shortLabel: 'Simple',
        title: 'Rain, Volcano Ash & 3 Distinct Pools',
        summary:
          'Rain fills 3 stepped pools while eruptions add ash, CO₂, and heat. Each pool gathers different simple ingredients—no oily bubbles or chains yet.',
      },
      process: {
        shortLabel: 'Simple',
        title: 'Simple Molecules & Specialized Ponds',
        summary:
          'Rain hydrates 3 terraced ponds while volcanic periods add ash, CO₂, heat, and simple combustion molecules—each basin accumulates distinct precursors.',
      },
      technical: {
        shortLabel: 'Precursors',
        title: 'Sub-CVC Multi-Basin Precursor Accumulation',
        summary:
          'Meteoric hydration alternates with volcanogenic tephra and pCO₂ surges across 3 geochemically distinct basins while amphiphiles remain below CVC.',
      },
    },
    'hydrophobic-emergence': {
      simple: {
        shortLabel: 'Bubbles',
        title: 'Oily Molecules Form Bubbles & Trap Simple Stuff',
        summary:
          'After several cycles, oily water-hating molecules build up, curl into tiny bubbles, and start trapping simple ingredients inside.',
      },
      process: {
        shortLabel: 'Hydrophobic',
        title: 'Hydrophobic Molecules Trap Simple Cargo',
        summary:
          'Hydrophobic amphiphiles accumulate and self-assemble into lipid films and primitive vesicles that enclose and trap simple solutes and short dimers.',
      },
      technical: {
        shortLabel: 'Bilayers',
        title: 'CVC Surpassed — Hydrophobic Bilayer Assembly',
        summary:
          'Aliphatic amphiphiles exceed Critical Vesicle Concentration (CVC), undergoing hydrophobic-effect self-assembly into curved bilayers trapping low-MW solutes.',
      },
    },
    'complex-trapping': {
      simple: {
        shortLabel: 'Chains',
        title: 'Bubbles Trap More & More Complex Chains',
        summary:
          'Heat and drying snap trapped building blocks into longer chains; when rain returns, bubbles trap increasingly complex mixes inside.',
      },
      process: {
        shortLabel: 'Polymers',
        title: 'Increasingly Complex Polymers Trapped',
        summary:
          'Repeated heat and solar drying condense monomers between lipid layers into longer polymers, which rehydrating vesicles trap across cycles.',
      },
      technical: {
        shortLabel: 'Oligomers',
        title: 'Inter-Lamellar Condensation & Complex Encapsulation',
        summary:
          'Low-a_w condensation within dehydrated multilamellar galleries elongates oligomeric backbones (6–20+ mer) encapsulated during rehydration budding.',
      },
    },
    'pond-migration': {
      simple: {
        shortLabel: 'Migrate',
        title: 'Bubbles Travel Between Pools Gathering Materials',
        summary:
          'Overflow streams carry bubbles from one warm pool into neighboring pools, picking up different chemical ingredients along the way.',
      },
      process: {
        shortLabel: 'Migration',
        title: 'Pond-to-Pond Migration & Material Gathering',
        summary:
          'Spillover streams transport vesicles downhill across the 3 terraced ponds, gathering nucleotides, lipids, and peptide precursors.',
      },
      technical: {
        shortLabel: 'Advection',
        title: 'Advective Inter-Basin Dispersal & Cargo Enrichment',
        summary:
          'Spillway advection transfers compartments across coupled geochemical niches, accumulating heterogeneous amphiphile–oligomer–peptide inventories.',
      },
    },
    'marine-cells': {
      simple: {
        shortLabel: 'Sea cells',
        title: 'Toughest Bubbles Reach the Sea & Develop as Cells',
        summary:
          'Stream runoff carries reinforced bubbles into the ancient ocean, where survivors handle the salt and keep developing as early living cells.',
      },
      process: {
        shortLabel: 'Marine cells',
        title: 'Sea Dispersal & Early Marine Cells',
        summary:
          'Stabilized multi-cargo vesicles washing into the primordial sea survive salt shock and develop further as resilient early marine cells.',
      },
      technical: {
        shortLabel: 'Littoral',
        title: 'Littoral Colonization & Early Cellular Adaptation',
        summary:
          'Multi-class stabilized vesicles withstand marine divalent-cation salinity ([Mg²⁺]/[Ca²⁺]), hypothesizing a freshwater-to-marine cellular transition.',
      },
    },
    extinction: {
      simple: {
        shortLabel: 'Wiped out',
        title: 'Bubbles Wiped Out',
        summary:
          'Extreme volcanic heat and harsh sunlight broke chains and popped every bubble, resetting the pools back to simple ingredients.',
      },
      process: {
        shortLabel: 'Extinction',
        title: 'Population Extinction',
        summary:
          'Volcanic heat spikes and harsh UV broke polymers and ruptured membranes faster than synthesis could replace them, returning the basins to simple molecules.',
      },
      technical: {
        shortLabel: 'Collapse',
        title: 'Supercritical Sterile Collapse',
        summary:
          'Thermal denaturation, UV-C photolysis, and osmotic rupture exceeded dry-phase synthesis rates, driving the compartment population to sterile equilibrium.',
      },
    },
  };

  return map[milestone.id][depth];
}

export function formatEventNote(
  state: SimulationState,
  depth: ExplanationDepth,
  lang: Language = 'en',
): string {
  if (lang === 'es') {
    return formatEventNoteEs(state, depth);
  }
  const { metrics, env } = state;
  if (depth === 'process') {
    return metrics.eventNote;
  }

  if (metrics.stageId === 'extinction') {
    return depth === 'simple'
      ? 'Too much volcanic heat and UV popped all the bubbles and broke the chains apart—only simple ingredients remain.'
      : 'Supercritical thermal/UV-C stress and osmotic rupture drove vesicular population density to zero (sterile equilibrium).';
  }

  if (metrics.stageId === 'simple-molecules') {
    if (env.episode === 'volcanic') {
      return depth === 'simple'
        ? 'The volcano is adding ash, CO₂ gas, heat, and simple ingredients across the 3 pools—no oily bubbles or complex chains yet.'
        : 'Volcanogenic tephra, pCO₂ elevation, and combustion volatiles enrich the 3 sub-CVC terraced basins; no bilayers or oligomers present.';
    }
    return depth === 'simple'
      ? 'Rain and drying cycles are gathering different simple ingredients in each of the 3 pools—oily molecules have not formed bubbles yet.'
      : 'Meteoric hydration and evaporative concentration build distinct precursor reservoirs across the 3 basins below amphiphile CVC.';
  }

  if (metrics.stageId === 'hydrophobic-emergence') {
    return depth === 'simple'
      ? 'Oily water-hating molecules have formed tiny bubbles that are now trapping simple ingredients inside.'
      : 'Amphiphile concentration exceeded CVC, driving hydrophobic-effect bilayer assembly and stochastic trapping of low-MW solutes.';
  }

  if (metrics.stageId === 'complex-trapping') {
    return depth === 'simple'
      ? 'Heat and drying are linking building blocks into longer chains, and bubbles are trapping more complex cargo each cycle.'
      : `Low-a_w inter-lamellar condensation elongated oligomers up to ${metrics.maxPolymerLength} mer; rehydration encapsulated increasingly complex chains.`;
  }

  if (metrics.stageId === 'pond-migration') {
    return depth === 'simple'
      ? `Overflow streams are carrying bubbles from pool to pool (${metrics.crossPondTransfers} trips so far), collecting new materials along the way.`
      : `Advective inter-basin overflow drove ${metrics.crossPondTransfers} compartment transfers across specialized ponds, enriching heterogeneous cargo.`;
  }

  return depth === 'simple'
    ? `Tough multi-ingredient bubbles washed into the ancient sea—${metrics.marineCellCount} early cells are now surviving the salt and developing further.`
    : `Littoral salt-shock selection yielded ${metrics.marineCellCount} salt-adapted early marine cells (max DP = ${metrics.maxPolymerLength}) from freshwater migrants.`;
}

export function formatMetricLabels(
  depth: ExplanationDepth,
  lang: Language = 'en',
): {
  amphiphiles: string;
  vesicles: string;
  polymers: string;
  maxLength: string;
  rainLabel: string;
  volcanicLabel: string;
  ashLabel: string;
  marineLabel: string;
} {
  if (lang === 'es') {
    return formatMetricLabelsEs(depth);
  }
  if (depth === 'simple') {
    return {
      amphiphiles: 'Oily mix',
      vesicles: 'Bubbles',
      polymers: 'Chains',
      maxLength: 'Longest',
      rainLabel: 'Rainstorms',
      volcanicLabel: 'Eruptions',
      ashLabel: 'Ash',
      marineLabel: 'Sea cells',
    };
  }
  if (depth === 'technical') {
    return {
      amphiphiles: 'Amphiphile',
      vesicles: 'Vesicles',
      polymers: 'Oligomers',
      maxLength: 'Max DP',
      rainLabel: 'Hydration',
      volcanicLabel: 'Outgassing',
      ashLabel: 'Tephra',
      marineLabel: 'Littoral',
    };
  }
  return {
    amphiphiles: 'Amphiphiles',
    vesicles: 'Vesicles',
    polymers: 'Polymers',
    maxLength: 'Max mer',
    rainLabel: 'Rain',
    volcanicLabel: 'Volcanic',
    ashLabel: 'Ash',
    marineLabel: 'Marine cells',
  };
}

export function formatPondCopy(
  pondId: PondId,
  depth: ExplanationDepth,
  lang: Language = 'en',
): { name: string; moleculeLabel: string; unitLabel: string; singularUnit?: string } {
  if (lang === 'es') {
    return POND_COPY_ES[pondId][depth];
  }
  const table: Record<PondId, Record<ExplanationDepth, { name: string; moleculeLabel: string; unitLabel: string }>> = {
    'phosphate-terrace': {
      simple: {
        name: 'Upper Hot Pool',
        moleculeLabel: 'Chain building blocks & minerals',
        unitLabel: 'bubbles',
      },
      process: {
        name: 'Upper Phosphate Terrace',
        moleculeLabel: 'Phosphate & nucleotide precursors',
        unitLabel: 'vesicles',
      },
      technical: {
        name: 'Upper Siliceous–Phosphate Terrace',
        moleculeLabel: 'PO₄³⁻ & nucleobase precursors',
        unitLabel: 'vesicles',
      },
    },
    'amphiphile-basin': {
      simple: {
        name: 'Middle Oily Pool',
        moleculeLabel: 'Oily bubble-forming molecules',
        unitLabel: 'bubbles',
      },
      process: {
        name: 'Central Amphiphile Basin',
        moleculeLabel: 'Hydrophobic fatty-acid amphiphiles',
        unitLabel: 'vesicles',
      },
      technical: {
        name: 'Central Amphiphile Basin',
        moleculeLabel: 'Aliphatic fatty-acid amphiphiles',
        unitLabel: 'vesicles',
      },
    },
    'peptide-clay': {
      simple: {
        name: 'Lower Clay Pool',
        moleculeLabel: 'Protein-like helper pieces',
        unitLabel: 'bubbles',
      },
      process: {
        name: 'Lower Clay–Peptide Pool',
        moleculeLabel: 'Amino-acid & peptide monomers',
        unitLabel: 'vesicles',
      },
      technical: {
        name: 'Lower Phyllosilicate–Peptide Pool',
        moleculeLabel: 'Amino-acid & oligopeptide pool',
        unitLabel: 'vesicles',
      },
    },
    'primordial-sea': {
      simple: {
        name: 'Ancient Ocean Shore',
        moleculeLabel: 'Salty water · early sea cells',
        unitLabel: 'sea cells',
      },
      process: {
        name: 'Primordial Sea Cove',
        moleculeLabel: 'Saline coast · early marine cells',
        unitLabel: 'marine cells',
      },
      technical: {
        name: 'Hadean Littoral Margin',
        moleculeLabel: 'High-ionic marine · littoral cells',
        unitLabel: 'cells',
      },
    },
  };
  return table[pondId][depth];
}

export function formatControlLabels(
  depth: ExplanationDepth,
  lang: Language = 'en',
): {
  panelTitle: string;
  panelSubtitle: string;
  temperature: string;
  uv: string;
  rain: string;
  ash: string;
  seaLevel: string;
  oxygen: string;
  oxygenAnoxicTag: string;
  seaFloodedTag: string;
  pondsTitle: string;
  clickToFocus: string;
} {
  if (lang === 'es') {
    return formatControlLabelsEs(depth);
  }
  if (depth === 'simple') {
    return {
      panelTitle: 'Environment & Pools',
      panelSubtitle: 'Tune early-Earth weather, sea level & air',
      temperature: 'Heat / Temperature',
      uv: 'Harsh Sunlight (UV)',
      rain: 'Rain & Overflow Streams',
      ash: 'Volcano Ash & CO₂',
      seaLevel: 'Ocean Sea Level',
      oxygen: 'Oxygen in Air (O₂)',
      oxygenAnoxicTag: 'Oxygen-free',
      seaFloodedTag: 'Flooded by sea',
      pondsTitle: '3 Stepped Pools → Ocean',
      clickToFocus: 'Click to view',
    };
  }
  if (depth === 'technical') {
    return {
      panelTitle: 'Boundary Conditions & Basins',
      panelSubtitle: 'Modulate thermodynamic, eustatic & redox forcing',
      temperature: 'Thermal Offset (ΔT)',
      uv: 'UV-C / UV-B Flux',
      rain: 'Meteoric & Advective Flux',
      ash: 'Volcanogenic Tephra & pCO₂',
      seaLevel: 'Eustatic Sea Level (Δz)',
      oxygen: 'Atmospheric pO₂ (Redox)',
      oxygenAnoxicTag: 'Anoxic',
      seaFloodedTag: 'Marine inundated',
      pondsTitle: 'Coupled Geochemical Cascade',
      clickToFocus: 'Focus basin',
    };
  }
  return {
    panelTitle: 'Conditions & Ponds',
    panelSubtitle: 'Adjust climate, sea level, O₂ & inspect ponds',
    temperature: 'Basin Temperature',
    uv: 'Solar UV Radiation',
    rain: 'Rain & Overflow Flow',
    ash: 'Volcanic Ash & CO₂',
    seaLevel: 'Sea Level',
    oxygen: 'Atmospheric Oxygen (O₂)',
    oxygenAnoxicTag: 'Anoxic',
    seaFloodedTag: 'Flooded by sea',
    pondsTitle: 'Terraced Ponds → Primordial Sea',
    clickToFocus: 'Click to focus',
  };
}

export function formatPresetDescription(
  presetId: string,
  depth: ExplanationDepth,
  lang: Language = 'en',
): string {
  if (lang === 'es') {
    return PRESET_DESCRIPTIONS_ES[presetId]?.[depth] ?? PRESET_DESCRIPTIONS_ES['hadean-equilibrium'][depth];
  }
  const descriptions: Record<string, Record<ExplanationDepth, string>> = {
    'hadean-equilibrium': {
      simple:
        'Steady cycles of rain, volcano ash, and drying let oily bubbles form, travel between pools, and reach the ancient sea.',
      process:
        'Alternating rain, volcanic ash/CO₂ pulses, and solar drying build vesicles across terraced ponds that migrate downhill and seed early marine cells.',
      technical:
        'Balanced meteoric hydration, volcanogenic outgassing, and inter-basin advection supporting CVC assembly and littoral cellular adaptation.',
    },
    'uv-extinction': {
      simple:
        'Extreme volcanic heat and harsh sunlight break chains and pop bubbles until the pools go empty again.',
      process:
        'Severe volcanic heat and unfiltered UV drive polymer cleavage, membrane rupture, and extinction.',
      technical:
        'Supercritical UV-C photolysis and magmatic thermal shocks exceed condensation rates, forcing osmotic lysis and sterile collapse.',
    },
    'sinter-refuge': {
      simple:
        'Sheltered mineral pits block harsh sunlight and hold volcanic ingredients so sturdy bubbles migrate and thrive in the sea.',
      process:
        'Mineral-shielded pores capture volcanic feedstock and rainwater, favoring rich cross-pond gathering and marine colonization.',
      technical:
        'UV-attenuating silica sinter cavities retain volcanogenic feedstocks and lower hydrolytic turnover, favoring inter-basin enrichment and littoral survival.',
    },
  };
  return descriptions[presetId]?.[depth] ?? descriptions['hadean-equilibrium'][depth];
}
