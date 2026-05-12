# Contributing to SpotFinder

Thank you for your interest in contributing to SpotFinder! This document provides guidelines and instructions for contributing.

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## How to Contribute

### Reporting Bugs

Before creating a bug report, please check existing issues to avoid duplicates. When creating a bug report, include:

- Browser name and version
- Operating system
- Steps to reproduce the issue
- Expected behavior
- Actual behavior
- Screenshots if applicable

### Suggesting Features

Feature suggestions are welcome! Please open an issue with:

- A clear description of the feature
- The problem it solves
- Any alternative solutions you've considered

### Pull Requests

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run tests (`npm test`)
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

### Development Setup

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/finder.git
cd finder

# Install dependencies
npm install

# Build the extension
npm run build

# Run tests
npm test

# Watch mode for development
npm run watch
```

### Loading the Extension for Development

1. Build the extension: `npm run build`
2. Open Chrome/Edge and navigate to `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked"
5. Select the project directory

### Code Style

- Use meaningful variable and function names
- Keep functions small and focused
- Add comments for complex logic
- Follow existing code patterns in the project

### Testing

- Write tests for new functionality
- Ensure all existing tests pass before submitting a PR
- Run `npm test` to execute the test suite

### Commit Messages

- Use clear, descriptive commit messages
- Start with a verb (Add, Fix, Update, Remove, etc.)
- Keep the first line under 72 characters

Examples:
- `Add wildcard support for search patterns`
- `Fix highlight positioning on scrollable elements`
- `Update keyboard shortcut documentation`

## Questions?

Feel free to open an issue if you have questions about contributing.
