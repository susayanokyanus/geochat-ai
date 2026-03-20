# GeoChat AI 🧠📍

![GeoChat AI Mockup](file:///Users/soneratalay/.gemini/antigravity/brain/ebe1b7e5-d690-4293-8ab5-39616dbc7689/geochat_ai_mockup_1774006949283.png)

> **The next-generation location assistant powered by Google Gemini and Google Maps Platform.**

GeoChat AI seamlessly blends the advanced reasoning of **Gemini 2.5 Flash** with the precise real-time data of **Google Maps Platform**. Explore your surroundings, discover hidden gems, and get instant AI-driven insights—all within a unified, conversational interface.

---

## ✨ Key Features

- **🌐 AI-Powered Exploration:** Leverage Gemini 2.5 Flash with Search & Maps Grounding to find accurate, real-time information about any location.
- **🗺️ Dynamic Mapping:** Sophisticated "Grounding-to-Marker" system automatically places interactive markers on the map based on chat context.
- **⭐ AI Review Summaries:** One-tap "What do people like here?" feature that uses AI to distill hundreds of reviews into a concise, actionable summary.
- **🛣️ Integrated Navigation:** Real-time route drawing with distance and duration calculation directly on the map.
- **🌓 Sophisticated Dark Mode:** A premium, glassmorphism-inspired UI with persistent light/dark mode support.
- **❤️ Favorites System:** Save your favorite spots to a personalized list that persists across sessions.
- **📍 Smart Geolocation:** Automatic user location detection for hyper-local search results.

---

## 🛠️ Technology Stack

| Category | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, TypeScript |
| **Styling** | Tailwind CSS 4.0, Framer Motion |
| **AI Layer** | `@google/genai` (Gemini 2.5 Flash) |
| **Mapping** | `@vis.gl/react-google-maps`, Google Places API (Classic) |
| **Icons** | Lucide React |

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18+)
- A Google Cloud Project with the following APIs enabled:
  - Maps JavaScript API
  - Places API
  - Directions API
- A Gemini API Key from [Google AI Studio](https://aistudio.google.com/).

### 2. Setup
Clone the repository and install dependencies:
```bash
git clone https://github.com/susayanokyanus/geochat-ai.git
cd geochat-ai
npm install
```

### 3. Environment Variables
Create a `.env` file in the root directory:
```env
VITE_GOOGLE_MAPS_PLATFORM_KEY=your_google_maps_key
GEMINI_API_KEY=your_gemini_api_key
```

### 4. Run Development Server
```bash
npm run dev
```

### 5. Deployment
To deploy GeoChat AI to a platform like **Vercel** or **Netlify**:

1.  Push your code to your GitHub repository:
    ```bash
    git add .
    git commit -m "Initial commit"
    git push origin main
    ```
2.  Connect your repository to Vercel/Netlify.
3.  Add the same environment variables (`VITE_GOOGLE_MAPS_PLATFORM_KEY`, `GEMINI_API_KEY`) in the project settings.
4.  Set the build command to `npm run build` and the output directory to `dist`.

---

## 🗺️ Roadmap & Future Enhancements

- [ ] **Voice Commands:** Hands-free exploration using Gemini's multimodal capabilities.
- [ ] **Category Filters:** Quick-access buttons for "Open Now", "Top Rated", or "Budget Friendly".
- [ ] **Social Sharing:** Share your favorite routes and place summaries with friends.
- [ ] **Multi-stop Routing:** Plan full day trips with AI-optimized stop sequences.

---

## 🤝 Contributing

Contributions are welcome! Feel free to open an issue or submit a pull request if you have ideas to improve GeoChat AI.

---

*This project was built with ❤️ using Google's most advanced AI and Mapping tools.*
