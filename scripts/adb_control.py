"""Run one whitelisted Android action through ADB.

Exit code 0 means the action ran; anything else means it did not.
"""
import re
import subprocess
import sys


def launch(package):
    return ["shell", "monkey", "-p", package, "-c", "android.intent.category.LAUNCHER", "1"]


def key(code):
    return ["shell", "input", "keyevent", str(code)]


def swipe(x1, y1, x2, y2):
    return ["shell", "input", "swipe", str(x1), str(y1), str(x2), str(y2)]


# First match wins. Only these fixed argument lists ever reach adb.
ACTIONS = [
    (r"\bopen youtube\b", launch("com.google.android.youtube")),
    (r"\bopen whatsapp\b", launch("com.whatsapp")),
    (r"\bopen (browser|chrome)\b", launch("com.android.chrome")),
    (r"\bgo home\b|\bhome screen\b", key(3)),
    (r"\bgo back\b", key(4)),
    (r"\bscroll down\b|\bswipe up\b", swipe(500, 1500, 500, 500)),
    (r"\bscroll up\b|\bswipe down\b", swipe(500, 500, 500, 1500)),
    (r"\bswipe left\b", swipe(800, 1000, 200, 1000)),
    (r"\bswipe right\b", swipe(200, 1000, 800, 1000)),
    (r"\block (the |my )?phone\b|\bturn off screen\b", key(26)),  # POWER
    (r"\bwake up\b|\bturn on screen\b", key(224)),  # WAKEUP
    (r"(?<!open )\b(play|pause)\b", key(85)),  # PLAY/PAUSE
]


def find_action(text):
    text = text.lower()
    for pattern, args in ACTIONS:
        if re.search(pattern, text):
            return args
    return None


def main():
    if len(sys.argv) < 2:
        sys.exit("No command provided.")

    args = find_action(sys.argv[1])
    if args is None:
        sys.exit(f"Command not recognized: {sys.argv[1]}")

    try:
        result = subprocess.run(["adb", *args], capture_output=True, text=True, timeout=10)
    except FileNotFoundError:
        sys.exit("adb is not installed or not on PATH.")
    except subprocess.TimeoutExpired:
        sys.exit("adb timed out.")

    if result.returncode != 0:
        sys.exit(result.stderr.strip() or result.stdout.strip() or "adb failed.")
    print(result.stdout.strip() or "OK")


if __name__ == "__main__":
    main()
