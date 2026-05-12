# SpotFinder

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

A Spotlight-style find-on-page browser extension with wildcard support, exclude patterns, and page area filtering.

## Features

- **Spotlight-style UI** - Beautiful, modern search interface
- **Wildcard support** - Use `*` for pattern matching
- **Exclude patterns** - Filter out unwanted matches
- **Skip areas** - Use CSS selectors to skip specific page sections
- **Copy matches** - Copy all matches to clipboard
- **Dark mode** - Follows system preference

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd/Ctrl+F` | Open search |
| `Enter` | Next match |
| `Shift+Enter` | Previous match |
| `Esc` | Close |

## Installation

### From Source

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/finder.git
   cd finder
   ```

2. Install dependencies and build:
   ```bash
   npm install
   npm run build
   ```

3. Load in browser:
   - Open Chrome/Edge and go to `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the project directory

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run watch

# Run tests
npm test

# Package for distribution
npm run package
```

## Project Structure

```
finder/
├── src/
│   ├── main.js              # Entry point
│   ├── ui/UIManager.js      # UI management
│   ├── search/SearchEngine.js
│   ├── highlight/Highlighter.js
│   ├── navigation/Navigator.js
│   ├── storage/Preferences.js
│   └── utils/
├── content.css              # Styles
├── manifest.json            # Extension manifest
├── background.js            # Service worker
└── build.js                 # Build script
```

## Privacy

SpotFinder respects your privacy. No data collection, no analytics, no tracking. See [PRIVACY.md](PRIVACY.md) for details.

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Security

To report security vulnerabilities, please see [SECURITY.md](SECURITY.md).

## License

This project is licensed under the MIT License - see [LICENSE](LICENSE) for details.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release history.
