import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AMBIENT_CHORDS,
  computeAmbientMood,
  midiToHz,
  pickChimeFrequency,
  selectAmbientChord,
  selectSimplePadTones,
} from './ambientScore';

test('midiToHz converts A4 and D2 accurately', () => {
  assert.ok(Math.abs(midiToHz(69) - 440) < 0.001);
  assert.ok(Math.abs(midiToHz(38) - 73.416) < 0.05);
});

test('ambient chord progression stays in warm harmonic bounds across episodes', () => {
  assert.equal(AMBIENT_CHORDS.length, 4);
  for (let i = 0; i < 8; i += 1) {
    const rainChord = selectAmbientChord(i, 'rain');
    const migChord = selectAmbientChord(i, 'migration');
    assert.ok(rainChord.bassHz >= 55 && rainChord.bassHz <= 130);
    assert.ok(migChord.padHz.length >= 3);
    assert.ok(rainChord.chimeHz.every((hz) => hz >= 240 && hz <= 900));

    const simpleTones = selectSimplePadTones(rainChord);
    assert.equal(simpleTones.length, 3);
    assert.ok(simpleTones[0] < simpleTones[1] && simpleTones[1] < simpleTones[2]);
  }
});

test('ambient mood stays ear-safe and adapts gently to rain, volcano, and microscopic scales', () => {
  const calmPond = computeAmbientMood('solar-drying', 'pond', 0, true);
  const heavyRain = computeAmbientMood('rain', 'pond', 1, true);
  const volcanicMacro = computeAmbientMood('volcanic', 'landscape', 0, true);
  const microPaused = computeAmbientMood('migration', 'molecular', 0, false);

  assert.ok(heavyRain.atmosphereGain > calmPond.atmosphereGain);
  assert.ok(volcanicMacro.padCutoffHz < calmPond.padCutoffHz);
  assert.ok(microPaused.padCutoffHz > volcanicMacro.padCutoffHz);
  assert.ok(microPaused.padGain <= 0.35 && heavyRain.atmosphereGain <= 0.13);

  const chimeMicro = pickChimeFrequency(AMBIENT_CHORDS[0], 0, 'molecular');
  assert.ok(chimeMicro >= 240 && chimeMicro <= 1300);
});
