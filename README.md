# 🤖 Interactive Smart Escape Room Controller (v2.6)

An event-driven, real-time Game Master administration system designed to orchestrate home escape room games. Built using Node.js, WebSockets (Socket.io), and native browser APIs.

The system automates game progression for a fixed 20-minute scenario, triggering sound effects, visual cues, ambient TV lighting, and automatic Text-to-Speech (TTS) voice commands at precise intervals, while keeping the Game Master in control via a private administration panel.

---

## 🚀 Key Features

* Real-time Synchronization: Bidirectional low-latency communication between the Admin Panel (mobile/tablet) and the TV Screen (players' view) using WebSockets.
* State-Driven Time Engine: Robust backend timer that handles pause, resume, and reset states seamlessly without losing track of scheduled events.
* Role-Based Views (Separation of Concerns):
    * Players' Screen (tv.html): Displays a cyber-terminal with automated game logs, countdown timer, dynamic fullscreen background colors, interactive canvas rain (Matrix effect), and glitch animations.
    * Admin Panel (admin.html): Features a clean cockpit with a live countdown to the next scheduled event and a private Director's Console containing technical logs (e.g., cues for a smoke/fog machine or light-pulsing patterns) hidden from players.
* Immersive Audio & Visuals: Integrated HTML5 Audio, native Web Speech API (SpeechSynthesis) for robotic voice acting, and CSS keyframe animations for alarm strobe/pulsing effects.

---

## 🛠️ Architecture Overview

The application utilizes a classic client-server model optimized for real-time local network performance:

               +----------------------------------+
               |         Node.js Server           |
               |       (Express & Socket.io)      |
               +----------------+-----------------+
                                |
                +---------------+---------------+
                |                               |
                v                               v
    +-----------------------+       +-----------------------+
    |   Admin Panel (Web)   |       |   TV Terminal (Web)   |
    | - Start/Pause/Reset   |       | - Countdown & Logs    |
    | - Next Action Tracker |       | - Speech Synthesis    |
    | - Fog/Light Cues      |       | - Canvas & CSS FX     |
    +-----------------------+       +-----------------------+

---

## 📅 The 20-Minute Game Timeline

The backend automates the following events based on remaining seconds:
* 19:55 – Welcome Message (TTS audio instructions & deep blue ambient light).
* 18:40 – Power Grid Anomaly (Brief TV screen blackout).
* 17:00 – Warning Phase (Pulsing red TV background & voice announcement).
* 15:10 – [ADMIN ONLY] Smoke Machine Cue (Prompt to activate physical fog).
* 15:00 – Critical Audio Overload (Siren loop, strobe red light, and a 30s silence challenge).
* 14:25 – Buffer Cleaned (Alarm turns off, lights return to neon-green).
* 10:10 – [ADMIN ONLY] Smoke Machine Cue (Preparing room for the virus).
* 10:00 – Matrix Infection (Matrix Rain Canvas, pulsing green light, and voice-lock challenge).
* 05:00 – Pre-Reboot Phase (Pulsing orange light, preparation for final task).
* 03:10 – [ADMIN ONLY] Smoke Machine Cue (Maximum physical fog for atmosphere).
* 03:00 – Critical Failure (Glitch effect, siren loop, and final cooperation task).
* 00:00 – Victory (Reboot success message, lights off, grid unlocked).

---

## 📦 Installation & Quick Start

1. Clone the repository:
   git clone [https://github.com/YOUR_USERNAME/escape-room-controller.git](https://github.com/YOUR_USERNAME/escape-room-controller.git)
   cd escape-room-controller

2. Install dependencies:
   npm install

3. Start the server:
   node server.js

4. Open the application in your browser:
   * TV Terminal (for players): http://localhost:3000/tv.html (Best viewed in Fullscreen - F11)
   * Admin Panel (for you): http://localhost:3000/admin.html (Perfect for mobile or tablet)

---

## 🧠 Technologies Used

* Backend: Node.js, Express, Socket.io
* Frontend: Vanilla JavaScript (ES6+), HTML5 Canvas, HTML5 Audio, Web Speech API (SpeechSynthesisUtterance)
* Styling: Modern CSS (Flexbox, Grid, Keyframe Animations, CSS Transitions)