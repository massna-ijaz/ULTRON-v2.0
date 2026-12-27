# ULTRON v2.0: 3D holographic AI voice assistant

ULTRON v2.0 is a browser-based AI assistant shown as a glowing 3D orb. You can talk to it, spin and zoom it with bare-hand gestures through a webcam, and use it to control an Android phone through ADB. Massna Ijaz builds and maintains it with Next.js 16, Three.js, MediaPipe and a language model hosted on Groq.

![ULTRON v2.0 holographic orb with voice and gesture buttons](app/opengraph-image.jpg)

## Features

- 3D orb drawn with Three.js and WebGL, with bloom, scanlines and a colour-shift effect
- Hand tracking for up to two hands with MediaPipe Hand Landmarker, running on your own device
- Voice conversation: the browser turns speech into text, `openai/gpt-oss-20b` on Groq answers, and the browser reads the answer aloud
- Android control by voice: open YouTube, WhatsApp or Chrome, go home or back, scroll, swipe, play or pause, lock and wake
- Mouse, touch and keyboard controls

## Quick start

You need Node.js 20.9 or newer and a free API key from [Groq](https://console.groq.com/keys).

```bash
git clone https://github.com/massna-ijaz/ULTRON-v2.0.git
cd ULTRON-v2.0
npm install
cp .env.example .env.local   # then put your Groq key in .env.local
npm run dev
```

Open http://localhost:3000 in Chrome or Edge. The orb and the gestures work without a key; voice replies need one.

### Settings

`.env.local` accepts these values:

| Name | Needed | Purpose |
| :--- | :--- | :--- |
| `GROQ_API_KEY` | For voice | Key for the Groq API |
| `GROQ_MODEL` | No | Another Groq model that supports reasoning effort, default `openai/gpt-oss-20b` |
| `NEXT_PUBLIC_SITE_URL` | When deployed | Public address, used in the sitemap and link previews |

### Android phone control

Phone control needs Python 3 and [ADB](https://developer.android.com/tools/adb) on the computer that runs ULTRON.

1. Turn on USB debugging in the phone's developer options.
2. Connect the phone by USB and accept the prompt on its screen.
3. Run `adb devices` and check that the phone is listed.
4. Press `V` in ULTRON and say "open YouTube".

## Controls

| Input | Action |
| :--- | :--- |
| Drag | Rotate the orb |
| Scroll or pinch on a touchscreen | Zoom |
| Pinch thumb and index finger, then move the hand | Rotate the orb by webcam |
| Pinch with both hands, then move them apart or together | Zoom by webcam |
| `G` | Hand gestures on or off |
| `V` | Voice on or off |
| `R` | Reset the view |
| `+` and `-` | Zoom in and out |

## How it works

When you speak, the browser sends the recognised text to `app/api/command/route.ts`. That route asks the Groq model for a reply. If the reply contains a phone command, the route passes it to `scripts/adb_control.py`, which runs it only when it matches one of 12 fixed actions.

```
app/api/command/route.ts   Voice endpoint: Groq request and phone commands
app/layout.tsx             Page metadata and structured data
components/JarvisOrb.tsx   Buttons, keyboard, voice and webcam panel
lib/orbScene.ts            Three.js scene
lib/handTracker.ts         MediaPipe hand tracking and pinch detection
lib/site.ts                Site title, description and address
scripts/adb_control.py     Runs the allowed ADB actions
```

## FAQ

### Does ULTRON send my webcam video anywhere?

No. MediaPipe processes the video inside your browser. Voice is different: the recognised text goes to Groq, and Chrome may use Google's servers to recognise speech.

### Which browsers does it work in?

The orb needs a browser with WebGL 2. Voice input needs the Web Speech API, which Chrome, Edge and Safari have and Firefox does not enable. ULTRON then shows "VOICE NOT SUPPORTED IN BROWSER".

### Can I use ULTRON without an Android phone?

Yes. The orb, the gestures and the voice chat work without a phone, Python or ADB.

### Is it safe to put ULTRON on a public server?

Not with a Groq key or a connected phone. The voice endpoint has no login, so anyone who can open the page could use your key and send commands to your phone. To accept connections only from your own computer, run `npm run dev -- -H localhost`.

### Why does it say "GROQ_API_KEY is not set"?

The file `.env.local` is missing or has no key in it. Add the key and restart `npm run dev`.

## License

Distributed under the MIT License. Built by [Massna Ijaz](https://github.com/massna-ijaz), Machine Learning Engineer and Computer Vision Researcher. Portfolio: [massna-ijaz-portfolio.vercel.app](https://massna-ijaz-portfolio.vercel.app)
