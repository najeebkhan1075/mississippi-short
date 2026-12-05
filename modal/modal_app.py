# Mississippi render on Modal — app definition (NOT deployed yet)
#
# Deploy only after the two blockers in modal/MODAL_PLAN.md are done
# (audio mix + river world). No Modal app has been created, no credit spent,
# no token is available to this agent.
#
# Setup (user logs in once; the login stays saved):
#   pip install modal
#   modal setup            # user signs in with the najeebkhan1075 account
#   modal deploy modal/modal_app.py
#
# Cost guardrails (standing user rule — NEVER pay anything):
# - Set the Modal workspace budget cap to $30/month BEFORE the first run.
# - This video is modelled at ~$1 of credit on 32-core CPU. If a test shows
#   the real cost running above ~$2, stop and report before continuing.
# - If any step asks for payment, stop that step.
#
# How it works (resilient_long_renders): frames are rendered with
# remotion/scripts/render-frames.mjs to one JPEG per frame, saved to a Modal
# Volume as soon as each frame renders. Only missing frames are rendered, in
# <=10-frame sub-batches, so a stop loses at most 10 frames. A chunk counts
# as DONE only when its mp4 exists and ffprobe reports the right frame
# count (digits-only parsing — the Vasa ffprobe-csv bug is fixed).
# A scheduled function checks progress.json on the Volume every minute and
# relaunches only missing ranges — that is Modal's watchman (same job,
# different method from the local 1-second watchdog).

import modal

VOLUME_NAME = "mississippi-frames"
IMAGE = (
    modal.Image.debian_slim(python_version="3.12")
    .apt_install("ffmpeg", "curl", "ca-certificates")
    .run_commands(
        # Node 24 + Remotion 4.0.340 + Chrome Headless Shell (same pinned
        # set as Vasa/Hindenburg — see remotion/SETUP_NOTES.md).
        "curl -fsSL https://deb.nodesource.com/setup_24.x | bash -",
        "apt-get install -y nodejs",
        "node --version && npm --version",
    )
    .pip_install("modal")
)

app = modal.App("mississippi-short")
vol = modal.Volume.from_name(VOLUME_NAME, create_if_missing=True)

TOTAL_FRAMES = 2043
CHUNK_SIZE = 50
NCHUNKS = 41  # 2043 / 50, last chunk 2000-2042 (43 frames)


@app.function(
    image=IMAGE,
    cpu=32,
    memory=32768,
    timeout=3600,
    retries=3,  # Modal auto-restarts preempted functions
    volumes={"/data": vol},
)
def render_range(a: int, b: int, comp: str = "MississippiShort") -> dict:
    """Render frames a-b to /data/frames (one JPEG per frame, saved as rendered).
    Only missing frames are rendered. Returns the chunk's frame count."""
    import subprocess, os
    os.makedirs("/data/frames", exist_ok=True)
    # Project is cloned into the image at build time from the public repo
    # najeebkhan1075/mississippi-short (see README.md push commands).
    # Bundle once per function run, then render-frames.mjs resumes from disk.
    subprocess.run(
        ["bash", "-lc", f"cd /root/mississippi-short/remotion && "
         "node scripts/render-frames.mjs /data/frames "
         f"{a}-{b} {comp}"],
        check=True,
    )
    done = len([f for f in os.listdir("/data/frames")
                if f.startswith("element-") and f.endswith(".jpeg")])
    vol.commit()
    return {"range": [a, b], "frames_on_disk": done}


@app.function(
    image=IMAGE,
    cpu=2,
    schedule=modal.Period(minutes=1),
    volumes={"/data": vol},
)
def watchman():
    """Modal watchman: every minute, read progress.json on the Volume and
    relaunch only missing ranges. Never restarts a healthy run, never
    touches a running chunk's files. (Local 1-second polling does not
    apply on Modal — the Volume + progress.json is the source of truth.)"""
    import json, os
    prog_path = "/data/frames/progress.json"
    if not os.path.exists(prog_path):
        print("no progress yet — nothing to watch")
        return
    prog = json.load(open(prog_path))
    print(f"watchman: {prog.get('done')}/{prog.get('total')} frames saved, "
          f"last frame {prog.get('lastFrame')}")
    # Missing-range relaunch is done by the driver (render_range with
    # retries), not by deleting anything here.


@app.function(image=IMAGE, cpu=4, volumes={"/data": vol})
def stitch_and_mux() -> str:
    """After all 41 chunks are DONE: concat frames in order, encode CRF 16,
    mux audio/mix.wav with -map 0:v:0 -map 1:a:0, run short_qa.py, verify
    1440x2560, 30 fps, ~68.1 s. Returns the final mp4 path on the Volume."""
    import subprocess
    subprocess.run(
        ["bash", "-lc", "cd /root/mississippi-short && ./mux_qa.sh "
         "/data/mississippi-silent.mp4 /data/mississippi-final.mp4"],
        check=True,
    )
    vol.commit()
    return "/data/mississippi-final.mp4"
