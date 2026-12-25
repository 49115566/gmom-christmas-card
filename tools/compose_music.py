"""Compose an original arrangement of the public-domain carol "Silent Night"
for the card, timed to the scene timeline.

1 beat = 1 second (tempo 60). Total length 114 s.
Run:  python tools/compose_music.py  ->  tools/build/card-score.mid
Then: bash tools/render_music.sh         ->  public/audio/silent-night.mp3
"""
from pathlib import Path
import mido
from mido import Message, MidiFile, MidiTrack, MetaMessage

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / "tools" / "build"
BUILD.mkdir(parents=True, exist_ok=True)

TPB = 480
TOTAL = 114.0

# ---------------------------------------------------------------- utilities
CH = dict(celesta=0, musicbox=1, piano=2, strings=3, strings2=4, choir=5,
          harp=6, glock=7, bells=8, drums=9, piano2=10)

PROGRAM = dict(celesta=8, musicbox=10, piano=0, strings=48, strings2=49,
               choir=52, harp=46, glock=9, bells=14, drums=0, piano2=0)
VOLUME = dict(celesta=104, musicbox=86, piano=100, strings=74, strings2=62,
              choir=58, harp=86, glock=68, bells=72, drums=46, piano2=76)
PAN = dict(celesta=58, musicbox=72, piano=54, strings=44, strings2=82,
           choir=64, harp=38, glock=80, bells=50, drums=64, piano2=62)
REVERB = dict(celesta=90, musicbox=100, piano=64, strings=94, strings2=94,
              choir=104, harp=80, glock=96, bells=94, drums=58, piano2=86)
CHORUS = dict(celesta=0, musicbox=0, piano=0, strings=34, strings2=34,
              choir=40, harp=0, glock=0, bells=0, drums=0, piano2=22)

events = {name: [] for name in CH}   # name -> [(t, order, Message)]


def ev(name, t, msg, order=1):
    events[name].append((round(max(0.0, t), 4), order, msg))


def note(name, t, dur, pitch, vel):
    ch = CH[name]
    ev(name, t, Message("note_on", channel=ch, note=int(pitch), velocity=int(vel)), 2)
    ev(name, t + dur, Message("note_off", channel=ch, note=int(pitch), velocity=0), 1)


def cc(name, t, control, value):
    ev(name, t, Message("control_change", channel=CH[name], control=control, value=int(max(0, min(127, value)))), 0)


def swell(name, t, value, ramp=0.35):
    """Expression (CC11) move with a short smoothing ramp."""
    cc(name, t - ramp, 11, value)
    cc(name, t, 11, value)


def pitch(name, p):
    names = {"C": 0, "C#": 1, "D": 2, "D#": 3, "E": 4, "F": 5, "F#": 6,
             "G": 7, "G#": 8, "A": 9, "A#": 10, "B": 11}
    return 12 * (int(p[-1]) + 1) + names[p[:-1]]


def nn(name):
    return pitch("P", name)


N = {n: nn(n) for n in [
    "C2","D2","E2","F2","G2","A2","B2","C3","D3","E3","F3","G3","A3","B3",
    "C4","D4","E4","F4","G4","A4","B4","C5","D5","E5","F5","G5","A5","B5",
    "C6","D6","E6","F6","G6","A6","F#5","C#6","F#6","F#4","F#3","C#4","G#4","D#4"]}

# ---------------------------------------------------------------- harmony
# piano arpeggio voicings (ascending, 8 eighths)
ARP = {
    "C":    [48, 55, 60, 64, 67, 64, 60, 55],
    "Cmaj7":[48, 55, 59, 64, 67, 64, 59, 55],
    "G":    [43, 50, 55, 59, 62, 59, 55, 50],
    "G7":   [43, 50, 55, 59, 65, 59, 55, 50],
    "Gsus": [43, 50, 55, 60, 65, 60, 55, 50],
    "F":    [41, 48, 53, 57, 60, 57, 53, 48],
    "Am":   [45, 52, 57, 60, 64, 60, 57, 52],
    "Dm":   [38, 45, 50, 53, 57, 53, 50, 45],
    "Em":   [40, 47, 52, 55, 59, 55, 52, 47],
}
# sustained string pads (warm mid register; top notes kept below the melody)
PAD = {
    "C":    [48, 55, 60, 64, 67],
    "Cmaj7":[48, 55, 59, 64, 67],
    "G":    [43, 50, 55, 59, 62],
    "G7":   [43, 50, 55, 59, 65],
    "Gsus": [43, 50, 55, 60, 65],
    "F":    [41, 48, 53, 57, 60, 65],
    "Am":   [45, 52, 57, 60, 64],
    "Dm":   [38, 45, 50, 53, 57],
    "Em":   [40, 47, 52, 55, 59],
}
CHOIR = {
    "C":    [60, 64, 67, 72],
    "G":    [59, 62, 67, 71],
    "G7":   [59, 62, 65, 71],
    "Gsus": [60, 62, 67, 71],
    "F":    [60, 65, 69, 72],
    "Am":   [60, 64, 69, 72],
}
HARP = {
    "C":    [48, 52, 55, 60, 64, 67, 72, 76],
    "G":    [43, 47, 50, 55, 59, 62, 67, 71],
    "G7":   [43, 47, 50, 55, 59, 65, 67, 71],
    "Gsus": [43, 50, 55, 60, 62, 65, 67, 72],
    "F":    [41, 45, 48, 53, 57, 60, 65, 69],
    "Am":   [45, 48, 52, 57, 60, 64, 69, 72],
}
# transposition to D major for the finale
TRANS = {"C": "D", "Cmaj7": "Dmaj7", "G": "A", "G7": "A7", "Gsus": "Asus",
         "F": "G", "Am": "Bm", "Dm": "Em", "Em": "F#m"}


def transpose_chord(name):
    """Transpose a chord dict key up a whole step via direct pitch maths."""
    return name


def chord_pitches(table, chord, shift=0):
    key = chord
    if key not in table:
        # finale names: map back down a tone
        back = {v: k for k, v in TRANS.items()}
        key = back.get(chord, "C")
    return [p + shift for p in table[key]]


def pad(chord, t, dur, vel=52, name="strings", shift=0, notes=None):
    ps = notes if notes is not None else chord_pitches(PAD, chord, shift)
    for p in ps:
        note(name, t, dur - 0.08, p, vel)


def choir(chord, t, dur, vel=44, shift=0):
    back = {v: k for k, v in TRANS.items()}
    key = back.get(chord, chord)
    ps = [p + shift for p in CHOIR.get(key, CHOIR["C"])]
    for p in ps:
        note("choir", t, dur - 0.08, p, vel)


def arp(chord, t, dur, step=0.5, vel=52, name="piano", shift=0, accent=6):
    ps = chord_pitches(ARP, chord, shift)
    count = max(1, int(round(dur / step)))
    for i in range(count):
        idx = i % len(ps)
        v = vel + (accent if i % 4 == 0 else 0) - (3 if i % 2 else 0)
        note(name, t + i * step, step * 0.92, ps[idx] + (12 if ps[idx] < 48 else 0), max(20, v))


def harp_arp(chord, t, dur, step=0.25, vel=58, shift=0, rising=True):
    ps = chord_pitches(HARP, chord, shift)
    count = max(1, int(round(dur / step)))
    for i in range(count):
        ps2 = ps + [p + 12 for p in ps]
        idx = i % len(ps2) if rising else len(ps2) - 1 - (i % len(ps2))
        note("harp", t + i * step, step * 2.6, ps2[idx], max(24, vel - (i % 8)))


# ---------------------------------------------------------------- melody
# "Silent Night" (traditional, public domain) - phrases of 4 beats (4 s at 60 bpm)
P1 = [(0, 1.0, "G4"), (1.0, 0.5, "A4"), (1.5, 0.5, "G4"), (2.0, 2.0, "E4")]
P2 = [(0, 1.0, "G4"), (1.0, 0.5, "A4"), (1.5, 0.5, "G4"), (2.0, 2.0, "E4")]
P3 = [(0, 1.0, "D5"), (1.0, 0.5, "D5"), (1.5, 1.25, "B4")]
P4 = [(0, 1.0, "C5"), (1.0, 0.5, "C5"), (1.5, 2.25, "G4")]
P5A = [(0, 1.0, "A4"), (1.0, 0.5, "A4"), (1.5, 0.5, "C5"), (2.0, 1.0, "B4"), (3.0, 0.5, "A4"), (3.5, 0.5, "G4")]
P5B = [(0, 1.0, "A4"), (1.0, 0.5, "G4"), (1.5, 0.5, "A4"), (2.0, 0.5, "G4"), (2.5, 1.4, "E4")]
P6A = P5A
P6B = P5B
P7 = [(0, 1.0, "D5"), (1.0, 0.5, "D5"), (1.5, 0.5, "F5"), (2.0, 1.0, "D5"), (3.0, 0.5, "B4"), (3.5, 0.5, "C5")]
P8 = [(0, 1.0, "E5"), (1.0, 1.0, "C5"), (2.0, 1.9, "G4")]

# chord maps for each phrase: list of (offset beats, duration beats, chord)
VERSE_CHORDS = {
    "P1": [(0, 2, "C"), (2, 2, "Cmaj7")],
    "P2": [(0, 2, "C"), (2, 2, "C")],
    "P3": [(0, 2, "G"), (2, 2, "G7")],
    "P4": [(0, 2, "C"), (2, 2, "C")],
    "P5A": [(0, 2, "F"), (2, 2, "C")],
    "P5B": [(0, 1, "F"), (1, 1, "C"), (2, 1, "G"), (3, 1, "C")],
    "P6A": [(0, 2, "F"), (2, 2, "C")],
    "P6B": [(0, 1, "F"), (1, 1, "C"), (2, 1, "G"), (3, 1, "C")],
    "P7": [(0, 2, "G"), (2, 2, "G7")],
    "P8": [(0, 2, "C"), (2, 2, "C")],
}
PHRASES = [("P1", P1), ("P2", P2), ("P3", P3), ("P4", P4), ("P5A", P5A),
           ("P5B", P5B), ("P6A", P6A), ("P6B", P6B), ("P7", P7), ("P8", P8)]


def play_melody(phrase, t0, instruments, shift=0, vel=72, lead=False):
    """instruments: list of (name, octave_shift, velocity_offset, legato_cut)."""
    for (b, d, p) in phrase:
        base = N[p] + shift
        for (name, octv, voff, cut) in instruments:
            note(name, t0 + b, max(0.12, d - cut), base + 12 * octv, max(24, min(120, vel + voff)))
        if lead and d >= 1.0:
            pass


def verse_chords(t0, phrase_key, shift=0, arr="soft", vel=50, name="piano"):
    """Place chord bed (arpeggios/pads) for one phrase."""
    for (off, dur, chord) in VERSE_CHORDS[phrase_key]:
        arp(chord, t0 + off, dur, step=0.5 if dur >= 2 else 0.5, vel=vel, name=name, shift=shift)
        pad(chord, t0 + off, dur, vel=44 if arr == "soft" else 58, shift=shift)


# ================================================================ ARRANGEMENT
# Init channel setup
for name in CH:
    cc(name, 0, 7, VOLUME[name])
    cc(name, 0, 10, PAN[name])
    cc(name, 0, 91, REVERB[name])
    if CHORUS[name]:
        cc(name, 0, 93, CHORUS[name])
    cc(name, 0, 11, 127)

# ---------------------------------------------------------------- 0–7 overture
t = 0.0
for i, p in enumerate([N["C4"], N["E4"], N["G4"], N["C5"], N["E5"], N["G5"], N["E5"], N["C5"],
                       N["G4"], N["C5"], N["E5"], N["G5"]]):
    note("celesta", 0.2 + i * 0.5, 1.3, p, 44 + (3 if i % 3 == 0 else 0))
note("musicbox", 0.2, 2.2, N["C5"], 46)
note("musicbox", 3.2, 1.8, N["G4"], 42)
pad("C", 0.0, 3.8, vel=40)
pad("F", 3.6, 3.4, vel=42)
arp("C", 2.2, 1.8, step=0.6, vel=42)
arp("F", 4.0, 2.6, step=0.65, vel=44)
note("harp", 5.7, 1.2, N["C4"], 48); note("harp", 6.0, 1.0, N["E4"], 50)
note("harp", 6.3, 0.8, N["G4"], 52); note("harp", 6.55, 0.7, N["A4"], 54)
note("harp", 6.78, 0.7, N["C5"], 56); note("harp", 6.95, 0.6, N["E5"], 58)

# ---------------------------------------------------------------- 7–31 verse 1 (Christmas Eve)
T1 = 7.0
soft_chords = [("P1", 0), ("P2", 4), ("P3", 8), ("P4", 12), ("P5A", 16), ("P5B", 20)]
for (key, off) in soft_chords:
    verse_chords(T1 + off, key, arr="soft", vel=46, name="piano")
    pad("C" if key in ("P1", "P2") else ("G" if key == "P3" else "C"), T1 + off, 4, vel=0)  # no-op placeholder
for (key, t0) in [("P1", 7.0), ("P2", 11.0), ("P3", 15.0), ("P4", 19.0), ("P5A", 23.0), ("P5B", 27.0)]:
    ph = dict(PHRASES)[key]
    play_melody(ph, t0, [("celesta", 0, 0, 0.08), ("musicbox", 0, -12, 0.10), ("piano", -1, -12, 0.08)], vel=64)
# gentle high string halo under the second half of verse 1
swell("strings2", 19.0, 96, 1.0)
swell("strings2", 30.0, 112, 1.0)
for (ch, a, b) in [("F", 23.0, 27.0), ("G", 27.0, 31.0)]:
    for p in chord_pitches(PAD, ch):
        note("strings2", a, b - a - 0.1, p + 12, 38)
note("glock", 7.0, 2.0, N["C6"], 46); note("glock", 15.0, 2.0, N["B5"], 42)

# ---------------------------------------------------------------- 31–32.4 rising pickup into the bloom
note("bells", 31.0, 3.0, N["G4"], 46)
for p in chord_pitches(PAD, "G"):
    note("strings", 31.0, 2.8, p, 60)
note("strings2", 31.0, 2.8, N["D5"], 58); note("strings2", 31.0, 2.8, N["G5"], 56)
# harp run up to the bloom
for i, p in enumerate([N["G4"], N["A4"], N["B4"], N["C5"], N["D5"], N["E5"], N["F5"], N["G5"], N["A5"], N["B5"]]):
    note("harp", 31.0 + i * 0.14, 0.9, p, 50 + i * 2)

# ---------------------------------------------------------------- 32–41.5 golden bloom
# 32–34 F | 34–36 G | 36–38.5 C (peak) | 38.5–40 Gsus→G | 40–41.5 C add9
cc("strings", 31.6, 11, 118); cc("strings2", 31.6, 11, 116)
for p in chord_pitches(PAD, "F"):
    note("strings", 32.0, 1.95, p, 66)
    note("strings2", 32.0, 1.95, p + 12, 52)
for p in chord_pitches(PAD, "G"):
    note("strings", 34.0, 1.95, p, 72)
    note("strings2", 34.0, 1.95, p + 12, 58)
# peak
for p in chord_pitches(PAD, "C"):
    note("strings", 36.0, 2.4, p, 82)
    note("strings2", 36.0, 2.4, p + 12, 62)
choir("C", 36.0, 2.4, vel=62)
choir("C", 36.0, 2.4, vel=50, shift=12) if False else None
note("bells", 36.0, 3.0, N["C4"], 62); note("bells", 36.0, 3.0, N["G4"], 52)
# 38.5–40 resolution: Gsus → G
for p in chord_pitches(PAD, "Gsus"):
    note("strings", 38.4, 0.8, p, 64)
for p in chord_pitches(PAD, "G"):
    note("strings", 39.2, 0.8, p, 60)
    note("strings2", 39.2, 0.8, p + 12, 46)
# 40–41.5 settle to C
for p in chord_pitches(PAD, "C"):
    note("strings", 40.0, 1.45, p, 50)
note("celesta", 40.0, 0.9, N["E5"], 56); note("celesta", 40.5, 0.9, N["D5"], 52)
# harp sparkles through the bloom
harp_arp("F", 32.0, 2.0, step=0.25, vel=58)
harp_arp("G", 34.0, 2.0, step=0.25, vel=62)
harp_arp("C", 36.0, 2.4, step=0.2, vel=68)
harp_arp("Am", 38.4, 0.8, step=0.2, vel=56)
harp_arp("G", 39.2, 0.8, step=0.2, vel=54)
note("celesta", 32.0, 1.0, N["C5"], 60); note("celesta", 33.0, 1.0, N["D5"], 64)
note("celesta", 34.0, 1.0, N["E5"], 70); note("celesta", 35.0, 1.0, N["G5"], 74); note("celesta", 35.5, 0.5, N["B5"], 72)
note("glock", 36.0, 0.6, N["C6"], 66); note("glock", 36.3, 0.6, N["E6"], 62); note("glock", 36.6, 0.6, N["G6"], 64)
note("glock", 37.2, 0.6, N["E6"], 58); note("glock", 37.8, 0.9, N["C6"], 58)
note("choir", 36.0, 2.4, N["E5"], 52); note("choir", 36.0, 2.4, N["G5"], 48)
# gentle sleigh-like percussion (shaker / tambourine / triangle) at the bloom
for i in range(16):
    if i % 4 in (1, 3):
        note("drums", 32.0 + i * 0.5, 0.2, 82, 30 + min(18, i))   # shaker
    if i >= 6 and i % 4 == 2:
        note("drums", 32.0 + i * 0.5, 0.2, 54, 34 + min(16, i))   # tambourine
note("drums", 36.0, 1.5, 81, 44)  # open triangle at the peak
note("drums", 38.4, 1.5, 81, 34)
# expression swell down into morning
swell("strings", 39.6, 96, 0.5); swell("strings", 41.2, 84, 0.5)
swell("strings2", 39.6, 92, 0.5); swell("strings2", 41.2, 78, 0.5)

# ---------------------------------------------------------------- 41.5–57.5 verse 2 (Christmas morning)
T2 = 41.5
verse_plan = [("P1", 41.5), ("P2", 45.5), ("P3", 49.5), ("P4", 53.5), ("P5A", 57.5)]
for key, t0 in verse_plan:
    for (off, dur, chord) in VERSE_CHORDS[key]:
        arp(chord, t0 + off, dur, step=0.5, vel=58, accent=8)
        pad(chord, t0 + off, dur, vel=58, name="strings")
        if key in ("P5A",):
            pad(chord, t0 + off, dur, vel=40, name="strings2")
        harp_arp(chord, t0 + off, dur, step=0.5, vel=40 if key != "P5A" else 34)
    ph = dict(PHRASES)[key]
    play_melody(ph, t0, [("piano", -1, 0, 0.06), ("celesta", 0, -8, 0.08)], vel=76)
# add a high string melody doubling for the morning warmth
for (key, t0) in [("P1", 41.5), ("P2", 45.5), ("P3", 49.5), ("P4", 53.5)]:
    ph = dict(PHRASES)[key]
    for (b, d, p) in ph:
        note("strings2", t0 + b, max(0.3, d - 0.08), N[p] + 0, 58)
note("bells", 41.5, 3.0, N["C4"], 44)
note("glock", 41.5, 1.0, N["C6"], 48); note("glock", 49.5, 1.0, N["B5"], 44)
# begin fading into the note bed from 57.0
swell("strings", 57.0, 96, 0.4); swell("strings", 60.0, 62, 1.2)
swell("strings2", 57.0, 86, 0.4); swell("strings2", 60.0, 50, 1.2)
swell("piano", 57.0, 112, 0.4); swell("piano", 60.0, 86, 1.2)

# ---------------------------------------------------------------- 57.5–95.5 note bed (quiet, unhurried)
# Continue the lullaby very softly on celesta + music box over sparse piano/pad.
quiet_plan = [("P5A", 57.5, 44), ("P5B", 61.5, 44), ("P6A", 65.5, 44), ("P6B", 69.5, 44),
              ("P7", 73.5, 44), ("P8", 77.5, 44)]
for key, t0, vel in quiet_plan:
    for (off, dur, chord) in VERSE_CHORDS[key]:
        arp(chord, t0 + off, dur, step=0.5, vel=34, name="piano2", accent=2)
        pad(chord, t0 + off, dur, vel=38, name="strings")
    ph = dict(PHRASES)[key]
    if key == "P5A":
        # P5A started at 57.5 on piano/celesta; echo it quietly on music box
        play_melody(ph, t0, [("musicbox", 0, 0, 0.10)], vel=46)
    else:
        play_melody(ph, t0, [("celesta", 0, -6, 0.10), ("musicbox", 0, -12, 0.10)], vel=vel)

# interlude 81.5–92.5: warm pad + slow arpeggio, no melody rush
for (chord, a, b) in [("C", 81.5, 3.0), ("Am", 84.5, 3.0), ("F", 87.5, 3.0), ("G", 90.5, 2.0)]:
    pad(chord, a, b, vel=42, name="strings")
    arp(chord, a, b, step=0.66, vel=32, name="piano2", accent=2)
note("celesta", 82.5, 1.6, N["E5"], 44); note("celesta", 84.0, 1.6, N["D5"], 42)
note("celesta", 85.5, 1.6, N["C5"], 44); note("celesta", 87.0, 1.6, N["A4"], 40)
note("celesta", 88.5, 1.6, N["C5"], 42); note("celesta", 90.0, 1.6, N["B4"], 40)
note("celesta", 91.0, 1.6, N["D5"], 44)

# 92.5–95.5 build toward the finale (F → G → D)
swell("strings", 92.2, 84, 0.5); swell("strings", 95.2, 112, 0.5)
swell("strings2", 93.0, 70, 0.5); swell("strings2", 95.2, 108, 0.5)
for p in chord_pitches(PAD, "F"):
    note("strings", 92.5, 1.45, p, 56)
    note("strings2", 92.5, 1.45, p + 12, 42)
for p in chord_pitches(PAD, "G"):
    note("strings", 93.9, 1.55, p, 64)
    note("strings2", 93.9, 1.55, p + 12, 48)
harp_arp("F", 92.5, 1.5, step=0.25, vel=42)
harp_arp("G", 93.9, 1.5, step=0.2, vel=48)
for i, p in enumerate([N["D5"], N["E5"], N["F#5"], N["G5"], N["A5"], N["B5"], N["C#6"], N["D6"], N["E6"], N["F#6"]]):
    note("harp", 94.2 + i * 0.13, 0.9, p, 50 + i * 2)
note("drums", 95.2, 1.5, 81, 40)

# ---------------------------------------------------------------- 95.5–114 verse 3 finale in D major (+2)
T3 = 95.5
S = 2  # transpose C -> D
swell("strings", 95.3, 122, 0.3); swell("strings2", 95.3, 118, 0.3)
for (key, t0) in [("P1", 95.5), ("P2", 99.5), ("P3", 103.5), ("P4", 107.5)]:
    for (off, dur, chord) in VERSE_CHORDS[key]:
        c2 = TRANS.get(chord, chord)
        arp(chord, t0 + off, dur, step=0.5, vel=66, shift=S, accent=10)
        pad(chord, t0 + off, dur, vel=68, shift=S, name="strings")
        pad(chord, t0 + off, dur, vel=46, shift=S, name="strings2")
        harp_arp(chord, t0 + off, dur, step=0.5, vel=46, shift=S)
        if c2 in ("D", "A", "A7", "G", "Bm", "Asus"):
            choir(c2, t0 + off, dur, vel=52, shift=S)
    ph = dict(PHRASES)[key]
    play_melody(ph, t0, [("piano", -1, 6, 0.05), ("celesta", 0, 0, 0.08),
                         ("glock", 0, -6, 0.06)], shift=S, vel=82)
    # warm high-string countermelody an octave up, softly
    for (b, d, p) in ph:
        note("strings2", t0 + b, max(0.3, d - 0.08), N[p] + S + 12, 48)

# finale sparkle / percussion
for i in range(32):
    tt = 95.5 + i * 0.5
    if tt > 111.2:
        break
    if i % 4 in (1, 3):
        note("drums", tt, 0.2, 82, 30)
    if i % 8 == 2:
        note("drums", tt, 0.2, 54, 36)
note("bells", 95.5, 3.0, N["D4"], 56); note("bells", 103.5, 3.0, N["D4"], 48)
note("glock", 95.5, 1.2, N["D6"] + S, 54)
harp_arp("C", 95.3, 0.6, step=0.15, vel=52, shift=S)

# 111.5–114 final chord (D major) and lullaby tag
for p in chord_pitches(PAD, "C", S):
    note("strings", 111.5, 2.3, p, 70)
    note("strings2", 111.5, 2.3, p + 12, 52)
choir("D", 111.5, 2.3, vel=56, shift=S)
for i, p in enumerate([N["D3"], N["A3"], N["D4"], N["F#4"], N["A4"], N["D5"]]):
    note("harp", 111.5 + i * 0.06, 2.2, p, 66 - i * 2)
harp_arp("C", 111.8, 1.6, step=0.2, vel=50, shift=S)
note("glock", 111.5, 2.0, N["D6"], 64); note("glock", 112.0, 2.0, N["A6"], 54)
note("celesta", 111.5, 2.2, N["D5"] + S, 64); note("glock", 112.5, 1.4, N["F#6"], 50)
note("drums", 111.5, 2.0, 81, 44)
note("drums", 112.0, 2.0, 81, 36)
for name in ("strings", "strings2", "piano", "celesta", "choir"):
    swell(name, 113.4, 80 if name in ("strings", "strings2") else 100, 0.2)

# ================================================================ WRITE MIDI
mid = MidiFile(ticks_per_beat=TPB)
conductor = MidiTrack()
mid.tracks.append(conductor)
conductor.append(MetaMessage("set_tempo", tempo=mido.bpm2tempo(60), time=0))
conductor.append(MetaMessage("time_signature", numerator=4, denominator=4, time=0))
conductor.append(MetaMessage("key_signature", key="C", time=0))
conductor.append(MetaMessage("track_name", name="Silent Night (for G'mom)", time=0))

ORDER_PROGRAM = 0
for name in CH:
    tr = MidiTrack()
    mid.tracks.append(tr)
    ch = CH[name]
    tr.append(MetaMessage("track_name", name=f"{name}", time=0))
    tr.append(Message("program_change", channel=ch, program=PROGRAM[name], time=0))
    evs = sorted(events[name], key=lambda x: (x[0], x[1]))
    now = 0
    for (t, order, msg) in evs:
        tick = int(round(t * TPB))
        if tick < now:
            tick = now
        tr.append(msg.copy(time=tick - now))
        now = tick
    end_tick = int(TOTAL * TPB)
    if now < end_tick:
        tr.append(MetaMessage("end_of_track", time=end_tick - now))
    else:
        tr.append(MetaMessage("end_of_track", time=0))
    print(f"{name:9s}: {len(evs)} events, last at {evs[-1][0] if evs else 0:.2f}s")

out = BUILD / "card-score.mid"
mid.save(out)
print("wrote", out)
