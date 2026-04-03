# npm-guardian-extension

Real-time security scoring for npm packages with gamified vulnerability reviews and shareable achievement badges.

## What is this?

npm-guardian-extension is a browser extension that brings security transparency to npmjs.com. It displays real-time security scores on package pages, enables one-click vulnerability reporting, and gamifies the security review process through leaderboards and achievement badges. Built to drive community engagement while collecting leads for security education initiatives.

## Features

- **Real-time Security Scoring** – Instant security grades displayed on npm package pages
- **One-Click Vulnerability Reports** – Streamlined reporting workflow for identified issues
- **Security Leaderboards** – Gamified rankings for auditors and contributors
- **Shareable Achievement Badges** – Build reputation with social-media-ready accomplishments
- **Email Lead Capture** – Integrated funnel for security academy conversions
- **Cross-Tab Communication** – Synchronized data via background worker for consistent scoring

## Quick Start

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/npm-guardian-extension.git
   cd npm-guardian-extension
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Load the extension in Chrome/Edge:
   - Open `chrome://extensions/` (or `edge://extensions/`)
   - Enable **Developer mode** (top right)
   - Click **Load unpacked** and select this project directory

### Development

Run the extension locally:
```bash
npm start
```

The extension will activate on npmjs.com package pages and inject security metadata via the content script.

## Usage

**On any npm package page:**
1. The extension automatically displays a security score in the sidebar
2. Click the icon to view detailed vulnerability information
3. Report issues via the popup interface
4. Share achievements to Twitter/LinkedIn with built-in badge cards

**Leaderboard access:**
- View top security auditors in the extension popup
- Compare your ranking against peers
- Unlock badges for milestone contributions

## Tech Stack

- **Manifest V3** – Modern Chrome extension API
- **Vanilla JavaScript** – Content, popup, and background scripts
- **CSS3** – Responsive styling for all UI components
- **Chrome Storage API** – Persistent data management
- **Message Passing** – Cross-script communication protocol

## License

MIT