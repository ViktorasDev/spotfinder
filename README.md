# SpotFinder

A Spotlight-style find-on-page browser extension with wildcard support, exclude patterns, and page area filtering.

## Features

- **Spotlight-style UI**: Beautiful, modern search interface
- **Wildcard support**: Use `*` for pattern matching
- **Exclude patterns**: Filter out unwanted matches
- **Skip areas**: Use CSS selectors to skip specific page areas
- **Keyboard shortcuts**: 
  - `Cmd/Ctrl+F` to open
  - `Enter` for next match
  - `Shift+Enter` for previous match
  - `Esc` to close

## Development

### Setup

```bash
npm install
```

### Build

```bash
npm run build
```

This will bundle the source files from `src/` into `content.js` for the browser extension.

### Watch Mode

```bash
npm run watch
```

This will watch for changes and rebuild automatically.

## Project Structure

```
finder/
├── src/
│   ├── main.js              # Main entry point
│   ├── ui/
│   │   └── UIManager.js     # UI creation and management
│   ├── search/
│   │   └── SearchEngine.js  # Search logic
│   ├── highlight/
│   │   └── Highlighter.js   # Highlighting logic
│   ├── navigation/
│   │   └── Navigator.js     # Navigation between matches
│   ├── storage/
│   │   └── Preferences.js   # Storage/preferences
│   └── utils/
│       ├── document.js      # Document utilities
│       ├── dom.js           # DOM utilities
│       └── patterns.js      # Pattern matching utilities
├── content.css              # Styles
├── manifest.json            # Extension manifest
├── background.js            # Background service worker
└── build.js                 # Build script
```

## Installation

### Manual Installation
1. Build the extension: `npm run build`
2. Open Chrome/Edge and navigate to `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked"
5. Select the `finder` directory

## Privacy

SpotFinder respects your privacy. No data collection, no analytics, no tracking. See our [Privacy Policy](PRIVACY.md) for details.

## License

MIT
