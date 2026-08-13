# 🤖 Smart Vending Machine Logic Simulator

> **Interactive Teaching Web Application for Input → Condition → Output**

An educational web simulator designed for Computer Science classrooms to demonstrate the fundamental relationship between **Input → Condition → Output** through a Smart Vending Machine scenario.

---

## 🌟 Key Features

1. **Teacher + Students Multi-device Real-time Interaction**:
   - **Host Dashboard**: Projector-friendly 16:9 interface showing room code, QR code, 3-step educational headers, condition rules board, vector vending machine UI, condition trace evaluator scanner, output panel, and recent attempt logs.
   - **Student Controller**: Mobile-first responsive web app for smartphones & tablets (no app installation required).
2. **Server-Authoritative Logic Engine**:
   - Student controllers submit **only raw input** (`money`, `isMember`, `productId`).
   - Node.js server evaluates condition rules, generates line-by-line condition traces, and broadcasts visual step-by-step logic evaluations.
3. **Classroom Challenge Mode**:
   - Teachers can assign specific challenges (e.g., *"Get Bubble Tea + 1 Stamp"*, *"Get Orange Juice + 5฿ Change"*, *"Trigger Insufficient Money for Coffee"*).
   - Real-time validation notifies student groups upon challenge completion.
4. **Demo Mode (Offline / Single-Device Presets)**:
   - Includes quick demo presets for live teaching demonstrations without student mobile devices connected.
5. **Explain vs Instant Animation Modes**:
   - **Explain Mode**: Step-by-step scanning animation for in-depth classroom explanation.
   - **Instant Mode**: Fast-path testing.
6. **Web Audio API Synthesizer**:
   - Crisp synthesized sound effects (button clicks, coin drops, scanner sweeps, success chimes, error tones, stamp sparkles) with instant mute toggles.

---

## 🏗️ Technology Stack

- **Frontend**: HTML5, Vanilla CSS3 (Custom Design Tokens), Vanilla JavaScript (ES6+).
- **Backend**: Node.js, Express.js.
- **Real-time Communication**: Socket.IO.
- **QR Code Generation**: `qrcode` library.
- **Audio**: Pure Web Audio API Synthesizer (`SoundSynthesizer`).

---

## 🚀 Quick Start (Running Locally)

### Prerequisites

- Node.js (v16+ recommended)
- npm

### Installation

1. Clone or download the repository:
   ```bash
   cd VMachine
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run unit tests to verify logic rules:
   ```bash
   npm test
   ```

4. Start the application server:
   ```bash
   npm start
   ```
   Or run in development watch mode:
   ```bash
   npm run dev
   ```

5. Open your browser:
   - **Landing Page**: [http://localhost:3000](http://localhost:3000)
   - **Teacher Host Dashboard**: [http://localhost:3000/host](http://localhost:3000/host)
   - **Student Controller**: [http://localhost:3000/student](http://localhost:3000/student)

---

## 🔄 Socket.IO Events Schema

| Event Name | Direction | Description |
| :--- | :--- | :--- |
| `host:create-room` | Host ➔ Server | Creates a new classroom session & 4-char Room Code |
| `student:join-room` | Student ➔ Server | Registers student group in the specified room |
| `student:submit-input` | Student ➔ Server | Submits raw input payload (`{ money, isMember, productId }`) |
| `server:processing-start` | Server ➔ Host/Student | Triggers processing scanner animation |
| `server:machine-result` | Server ➔ Host | Sends complete condition trace & output payload to Host Dashboard |
| `student:result` | Server ➔ Student | Sends outcome summary back to submitting student device |
| `host:set-challenge` | Host ➔ Server | Broadcasts active classroom challenge |
| `host:trigger-demo` | Host ➔ Server | Triggers a demo preset transaction |
| `host:reset-round` | Host ➔ Server | Resets active round output and vending machine visual state |

---

## 🧠 Logic Engine Rules

### 1. Orange Juice (น้ำส้ม) — 15฿
```text
IF [สินค้า == น้ำส้ม] AND [เงิน >= 15]
THEN จ่ายน้ำส้ม + ทอนเงิน (เงิน - 15)
```

### 2. Bubble Tea (ชามุก) — 20฿
```text
IF [สินค้า == ชามุก] AND [เงิน >= 20]
THEN จ่ายชามุก + ทอนเงิน (เงิน - 20)
IF [สมาชิก == TRUE] THEN แสตมป์ +1
```

### 3. Coffee (กาแฟ) — 25฿
```text
IF [สินค้า == กาแฟ] AND [เงิน >= 25]
THEN จ่ายกาแฟ + ทอนเงิน (เงิน - 25)
```

### 4. Insufficient Money (เงินไม่เพียงพอ)
```text
IF [เงิน < ราคาสินค้า]
THEN ไม่จ่ายสินค้า + แสดงไฟสีแดง + "จำนวนเงินไม่เพียงพอ"
```

---

## 🌐 Deployment (Railway / Render / VPS)

The app reads port configuration automatically from `process.env.PORT`:

```javascript
const PORT = process.env.PORT || 3000;
```

Deploying to Railway / Render:
1. Connect repository.
2. Set build command: `npm install`
3. Set start command: `npm start`
4. The QR Code generated on the Host Dashboard will automatically resolve to your public URL!

---

## 📄 License

MIT License. Designed for Educational & Teaching Purposes.
