# 사용: python3 worker/transcribe.py 파일 → "[시작-끝] 문장" 줄 출력
import subprocess, sys, numpy as np
from faster_whisper import WhisperModel
a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", sys.argv[1], "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, dtype=np.float32)
m = WhisperModel("small", device="cpu", compute_type="int8")
for s in m.transcribe(a, language="ko")[0]:
    print(f"[{s.start:.1f}-{s.end:.1f}] {s.text.strip()}", flush=True)
