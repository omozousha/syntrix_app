# Syntrix: Synchronization & Validation Matrix

Syntrix is a professional infrastructure validation suite built with React, Vite, Express, and CapacitorJS. It features a high-fidelity "Liquid Glass" UI and is designed for both web and mobile platforms.

## 🚀 Local Development Setup

### Prerequisites
- **Node.js**: v18 or later
- **npm**: v9 or later
- **Android Studio**: For Android development
- **Xcode**: For iOS development (macOS only)

### 1. Clone & Install
```bash
# Install dependencies
npm install
```

### 2. Configure Environment
Create a `.env` file in the root directory:
```env
PORT=3000
NODE_ENV=development
# Add any API keys if required by your backend integration
```

### 3. Start Development Server
This runs the Express backend and Vite frontend concurrently with HMR:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📱 Mobile Development (Capacitor)

### 1. Build the Web Project
Before syncing with native platforms, you must create a web build:
```bash
npm run build
```

### 2. Android
```bash
# Sync web assets to Android
npx cap copy android
# Open in Android Studio
npx cap open android
```

### 3. iOS (macOS only)
```bash
# Sync web assets to iOS
npx cap copy ios
# Open in Xcode
npx cap open ios
```

---

## 🛠 Project Structure
- `/src`: React frontend components and logic.
- `/server.ts`: Express backend serving as an API proxy to bypass CORS.
- `/capacitor.config.ts`: Native app configuration.
- `/dist`: Compiled production assets.

## 📡 API Integration
The app is configured to proxy requests through `/api/proxy` to `https://syntrix-backend.vercel.app/api/v1`. This ensures no CORS issues during local development.
