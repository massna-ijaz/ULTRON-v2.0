import sys
import subprocess

def run_adb(command):
    try:
        # We use subprocess.run to execute adb commands
        full_command = f"adb {command}"
        print(f"Executing: {full_command}")
        result = subprocess.run(full_command, shell=True, capture_output=True, text=True)
        return result.stdout.strip()
    except Exception as e:
        print(f"Error executing adb: {e}")
        return str(e)

def process_voice_command(text):
    text = text.lower()
    
    if "open youtube" in text:
        return run_adb("shell monkey -p com.google.android.youtube -c android.intent.category.LAUNCHER 1")
    elif "open whatsapp" in text:
        return run_adb("shell monkey -p com.whatsapp -c android.intent.category.LAUNCHER 1")
    elif "open browser" in text or "open chrome" in text:
        return run_adb("shell monkey -p com.android.chrome -c android.intent.category.LAUNCHER 1")
    elif "go home" in text or "home screen" in text:
        # Keyevent 3 is HOME
        return run_adb("shell input keyevent 3")
    elif "go back" in text:
        # Keyevent 4 is BACK
        return run_adb("shell input keyevent 4")
    elif "scroll down" in text or "swipe up" in text:
        # Swipe from bottom to top
        return run_adb("shell input swipe 500 1500 500 500")
    elif "scroll up" in text or "swipe down" in text:
        # Swipe from top to bottom
        return run_adb("shell input swipe 500 500 500 1500")
    elif "swipe left" in text:
        return run_adb("shell input swipe 800 1000 200 1000")
    elif "swipe right" in text:
        return run_adb("shell input swipe 200 1000 800 1000")
    elif "lock phone" in text or "turn off screen" in text:
        # Keyevent 26 is POWER
        return run_adb("shell input keyevent 26")
    elif "wake up" in text or "turn on screen" in text:
        return run_adb("shell input keyevent 224") # WAKEUP
    elif "play" in text or "pause" in text:
        # Keyevent 85 is PLAY/PAUSE
        return run_adb("shell input keyevent 85")
    else:
        return f"Command not recognized or no action defined for: {text}"

if __name__ == "__main__":
    if len(sys.argv) > 1:
        command_text = sys.argv[1]
        print(f"Received command: {command_text}")
        result = process_voice_command(command_text)
        print(f"Result: {result}")
    else:
        print("No command provided.")
