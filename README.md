# ⚡ ULTRON v2.0 — Holographic AI Interface

A state-of-the-art **3D Holographic Cybernetic Core** powered by **Next.js**, **Three.js**, **MediaPipe Hand Landmarker**, and **Groq LLM / Speech Recognition**. Interact with ULTRON via real-time webcam gesture controls, voice commands, and direct mobile device integration via Android ADB execution.

> 🔮 **Engineered & Maintained by Massna Ijaz**

---

## ✨ Features

- **🌐 3D Interactive Cybernetic Core**: Built using WebGL & Three.js with layered wireframe shells, core particle nodes, volumetric bloom, scanlines, and chromatic aberration post-processing.
- **🖐️ Bare-Hand Gesture Tracking**: Powered by Google MediaPipe Vision. Control camera orientation and orbital zoom with intuitive single and dual-hand pinch dynamics.
- **🎙️ Real-time Voice Assistant**: Natural spoken dialogue integrated with Groq LLM (`llama-3.1-8b-instant`) and Speech Synthesis.
- **📱 Android Device Command Execution**: Trigger physical actions on connected mobile devices (e.g., launch apps, go home, scroll, lock screen) directly via automated ADB integration scripts.
- **💻 Dynamic HUD Display**: Futuristic sci-fi heads-up display featuring system diagnostics, status badges, and instant keyboard shortcuts.

---

## 🚀 Quick Start

### 1. Prerequisites
- Node.js 18+
- Python 3.x (with ADB tools configured if device control is desired)

### 2. Environment Setup
Create a `.env.local` file in the project root:
```env
GROQ_API_KEY=your_groq_api_key_here
```

### 3. Installation & Local Execution
```bash
# Install dependencies
npm install

# Launch development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🕹️ Controls

### 🖱️ Mouse & Touch Controls
| Input | Function |
| :--- | :--- |
| **Drag** | Rotate Orb View |
| **Scroll / Pinch** | Zoom Camera In / Out |

### 🖐️ Hand Gestures (Webcam)
Activate by clicking **GESTURES OFF** or pressing `G`:
| Gesture | Action |
| :--- | :--- |
| **Single Hand Pinch (Thumb + Index)** & Move | Rotate Hologram |
| **Dual Hand Pinch** & Spread / Pinch | Dynamic Zoom In / Out |

### ⌨️ Keyboard Shortcuts
| Key | Action |
| :--- | :--- |
| `G` | Toggle Hand Gesture Tracking |
| `V` | Toggle Voice Interaction |
| `R` | Reset Holographic View |
| `+` / `-` | Zoom In / Zoom Out |

---

## 📂 Architecture Overview

```
├── app/
│   ├── api/command/route.ts   # Groq LLM & ADB command parser endpoint
│   ├── globals.css            # Sci-Fi HUD styles & shader overlay filters
│   └── page.tsx               # Primary interface route
├── components/
│   └── JarvisOrb.tsx          # Main HUD controller & speech engine glue
├── lib/
│   ├── orbScene.ts            # Three.js WebGL 3D holographic rendering pipeline
│   └── handTracker.ts         # MediaPipe gesture detection & landmark tracking
├── scripts/
│   └── adb_control.py         # Python bridge for executing Android ADB commands
└── README.md
```

---

## 📄 License

Distributed under the MIT License. Built with passion by Massna Ijaz.

