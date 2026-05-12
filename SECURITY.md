# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.x.x   | :white_check_mark: |

## Reporting a Vulnerability

We take security seriously. If you discover a security vulnerability, please report it responsibly.

### How to Report

1. **Do not** open a public issue for security vulnerabilities
2. Open a private security advisory via GitHub's Security tab, or
3. Email the maintainers directly (if contact info is available)

### What to Include

- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

### Response Timeline

- We will acknowledge receipt within 48 hours
- We will provide an initial assessment within 7 days
- We will work on a fix and coordinate disclosure

### Scope

This security policy covers:

- The SpotFinder browser extension
- Build scripts and development tooling
- Any official distribution channels

### Out of Scope

- Third-party dependencies (report to their maintainers)
- Browser security issues (report to browser vendors)

## Security Best Practices

SpotFinder is designed with security in mind:

- **Minimal permissions**: Only requests `activeTab` and `storage` permissions
- **No external connections**: Does not make any network requests
- **Local storage only**: All data stays on your device
- **No code injection**: Does not execute remote code

Thank you for helping keep SpotFinder secure!
