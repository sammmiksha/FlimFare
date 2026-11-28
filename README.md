<div align="center">

# 📸 FilmFare

**A retro-inspired digital photobooth experience — capture, customize, and create.**

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Fabric.js](https://img.shields.io/badge/Fabric.js-Canvas-blue?style=for-the-badge)
![MIT License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

*Snap. Style. Export. Repeat.*

🔗 **[Live Demo](https://sammmiksha.github.io/FlimFare/)**

</div>

---

## Overview

FilmFare is a browser-based digital photobooth built for the nostalgic at heart. Powered by React, Vite, and Fabric.js, it lets users capture photos directly from their webcam, layer them with stickers and text, apply retro-themed layouts, and export finished creations in multiple formats — all without leaving the browser.

No installs. No accounts. Just vibes.

---

## 🖼️ Example Output

<div align="center">

<img width="425" height="550" alt="aurabooth-1781708799960" src="https://github.com/user-attachments/assets/d89073b3-ab01-42a2-b843-ee77bb7256c6" />


*Generated with FilmFare — Retro Digicam layout*

</div>

---

## ✨ Features

### 📷 Photo Capture
- Live webcam capture with a countdown timer before each shot
- Single-photo and multi-photo layout support
- Upload existing photos from your device

### 🎨 Customization Studio
- Drag-and-drop sticker system
- Custom text overlays with full positioning control
- Multiple visual themes to set the mood
- Real-time editing canvas powered by Fabric.js

### 🖼️ Layout Templates
| Layout | Status |
|---|---|
| Classic Polaroid | ✅ Available |
| Retro Digicam | ✅ Available |
| 3-Photo Film Strip | ✅ Available |
| 5-Photo Film Strip | 🔜 Coming Soon |

### 💾 Export Formats
| Format | Best For |
|---|---|
| PNG | High-quality archiving |
| JPEG | Easy sharing |
| WEBP | Compressed, web-optimized |

### 🎄 Mistletoe Christmas Photobooth (Seasonal Edition)
A separate seasonal mode, opened from the layout picker. The classic booth is unchanged.
- **8-pose challenge**: a 3-2-1 countdown with a pose prompt for each shot, shutter flash, and progress from 1/8 to 8/8
- **Music-synced countdown**: optional Jingle Bells played with the Web Audio API (no audio files); each count and the shutter land on the beat
- **Contact sheet**: retake, replace (upload) or remove any single frame, or upload up to 8 photos instead of using the camera
- **Front/rear camera switching** where the device supports it, with fallbacks when permission is denied or no camera is found
- **Two four-cut strips**: Strip 1 uses photos 1–4 and Strip 2 uses photos 5–8
- **Film filters**: Original, Cozy Golden, Snowy Glow, Classic B&W and Retro Velvet, with adjustable strength. Filters are applied to copies, so the original photos are never changed
- **Frames**: Classic Noel, Red Velvet, Pine Forest, First Kiss, Snowglobe Silver and Gingerbread, plus a custom strip background colour
- **Decorations** you can drag, resize and rotate (Fabric.js): mistletoe, velvet bows, golden stars, snowflakes, bells, hearts, wreaths and candy canes
- **Personalization**: names, a handwritten-style message (with preset messages), a caption per strip, a date stamp, a choice of fonts, and Classic, Ribbon or Postmark footers
- **PNG exports**: each strip on its own (1200×3600), both strips side by side (2400×3600), a 9:16 Christmas story (1440×2560) and a 1:1 collage (2400×2400)
- All processing happens in the browser; photos are never uploaded

### 📱 Responsive by Default
- Mobile-friendly interface with full touch support
- Sticker dragging and canvas editing work on touch devices
- Optimized for all modern browsers

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend Framework | React + Vite |
| Canvas & Editing | Fabric.js |
| Styling | CSS3 + Custom Retro UI Components |
| Camera | WebRTC Camera API |
| Rendering | HTML5 Canvas |
| Language | JavaScript (ES6+) |

---

## 📂 Project Structure

```
FilmFare/
├── public/
│   ├── stickers/                  # Sticker asset library
│   └── retro_camera_frame.png     # Decorative camera overlay
│
└── src/
    ├── assets/                    # Static assets
    ├── components/
    │   ├── CameraCapture.jsx      # Webcam capture + countdown logic
    │   ├── EditorStudio.jsx       # Fabric.js editing workspace
    │   ├── LayoutPicker.jsx       # Template selection UI
    │   ├── LoadingExport.jsx      # Export progress handler
    │   └── MarqueeHeader.jsx      # Animated retro header
    ├── utils/
    │   ├── audioManager.js        # Sound effects manager
    │   ├── layoutConfig.js        # Layout definitions and config
    │   └── stickerStore.js        # Sticker registry and state
    ├── mistletoe/                 # Seasonal Mistletoe Christmas photobooth
    │   ├── MistletoeBooth.jsx     # Mode shell: originals, design state, music lifecycle
    │   ├── MistletoeCapture.jsx   # Mirror camera, 8-pose challenge, contact sheet, uploads
    │   ├── MistletoeStudio.jsx    # Frames, filters, decor, words, export panel
    │   ├── StripEditor.jsx        # Fabric.js decoration layer per strip
    │   ├── renderer.js            # Canvas renderer for strips, story and collage exports
    │   ├── filters.js             # Pixel film filters
    │   ├── decorations.js         # Vector (SVG) decoration library
    │   ├── christmasMusic.js      # Web Audio sequencer + beat clock
    │   └── config.js              # Themes, poses, fonts, presets, export formats
    ├── App.jsx
    └── main.jsx
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/sammmiksha/Photobooth.git
cd Photobooth

# Install dependencies
npm install

# Start development server
npm run dev
```

### Build & Preview

```bash
# Production build
npm run build

# Preview production build locally
npm run preview
```

---

## 🌟 Current Highlights

- Interactive Fabric.js workspace with real-time sticker and text editing
- Retro Digicam template with decorative overlays baked in
- Multi-format export pipeline (PNG, JPEG, WEBP)
- Layout-based photo workflows for consistent framing
- Draggable sticker system with touch support

---

## 🔮 Roadmap

- [ ] 5-Photo Film Strip template
- [ ] Photo filters and effects
- [ ] Animated stickers (GIF support)
- [ ] Custom frame marketplace
- [ ] QR code sharing
- [ ] Cloud save functionality
- [ ] Social media export presets

---

## 👩‍💻 Author

**Samiksha Patil**
BSc Information Technology — Mumbai University

Full-Stack Developer • Backend-Focused • AI-Integrated Systems

[![GitHub](https://img.shields.io/badge/GitHub-sammmiksha-181717?style=flat-square&logo=github)](https://github.com/sammmiksha)

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).

---

<div align="center">

*Built with care, a lot of CSS, and an unhealthy love for retro aesthetics.*

</div>
