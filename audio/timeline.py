# Mississippi River Ran Backwards picture/sound timeline. DUR is the measured
# voice.wav duration; every beat is anchored to words.json (sentence-by-sentence
# estimated timings) and sentences.json (exact sentence starts).
import json
import os
import wave

FPS = 30
_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
VOICE = os.path.join(ROOT, "voice", "voice.wav")


def _voice_dur():
    with wave.open(VOICE, "rb") as w:
        return w.getnframes() / w.getframerate()


DUR = _voice_dur()                       # 68.073 s (measured)
TOTAL = int(round(DUR * FPS))
fr = lambda f: f / FPS

WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))


def word_start(word, occurrence=0):
    """start time of the n-th occurrence of a word in words.json"""
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["start"])


def word_end(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["end"])


# sentence starts (exact, from sentences.json) -- the reliable anchors
SENT = {0: 0.0, 1: 3.994, 2: 6.75, 3: 9.98, 4: 12.077, 5: 15.939, 6: 17.352,
        7: 18.58, 8: 22.468, 9: 24.328, 10: 27.743, 11: 31.342, 12: 34.835,
        13: 38.486, 14: 40.32, 15: 41.917, 16: 43.408, 17: 47.165, 18: 50.843,
        19: 54.969, 20: 57.171, 21: 59.295, 22: 63.631}

# ---- anchors from the narration (words.json / sentences.json) ----
HOOK_END = SENT[1]                       # 3.994  hook -> setting ("New Madrid, Missouri...")
SETTING_END = SENT[4]                    # 12.077 action: the ground shook
QUAKE = SENT[4]                          # 12.077 "At three in the morning, the ground shook"
BANKS = SENT[5]                          # 15.939 "Riverbanks caved in."
ISLANDS = SENT[6]                        # 17.352 "Islands disappeared."
FALLS = SENT[7]                          # 18.58  "The water turned brown, whirlpools opened..."
BOATS = SENT[8]                          # 22.468 "Boats were thrown over the falls."
REVERSE = SENT[9]                        # 24.328 "And the river, blocked by rising land, began to flow the wrong way."
SNAP = SENT[10]                         # 27.743 "For several hours, the Mississippi ran backwards..." (the snap)
LUCKILY = SENT[11]                      # 31.342 deadpan: "Luckily, the town was small..."
UNLUCKY = SENT[12]                      # 34.835
DAM = SENT[14]                           # 40.32  "Some rose like a dam."
BOWL = SENT[15]                          # 41.917 "Some sank like a bowl."
BOWL_ANALOGY = SENT[17]                  # 47.165 "It is like shaking a bowl of water..."
AFTER = SENT[18]                         # 50.843 consequence ("After that, scientists learned...")
WATCHED = SENT[19]                       # 54.969 "The New Madrid fault is still watched today."
LAKE = SENT[20]                          # 57.171 callback: "The water that ran backwards had to go somewhere."
REEFOOT = SENT[21]                       # 59.295 "It filled a sunken stretch of land and made a new lake..."
STILL = SENT[22]                         # 63.631 "Two hundred years later, it is still there..."
END = DUR

# music dropout: silent from the quake through the snap + deadpan start
DROPOUT_START = QUAKE
RETURN = LUCKILY
CRASH = SNAP
POP = BOWL_ANALOGY

# music sections (name, start, end) — also the mix level-automation sections.
# "action" is the 2 s build into the quake (snare roll into the dead stop);
# the quake itself is the dropout.
SECTIONS = [
    ("hook", 0.0, HOOK_END),
    ("setting", HOOK_END, SETTING_END),
    ("action", 10.0, QUAKE),
    ("dropout", QUAKE, RETURN),
    ("return", RETURN, BOWL_ANALOGY),
    ("bowl", BOWL_ANALOGY, AFTER),
    ("consequence", AFTER, LAKE),
    ("callback", LAKE, DUR),
]


def words(path):
    return json.load(open(path, encoding="utf-8"))
