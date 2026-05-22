# URL Analyzer

A web application that analyzes URLs using a hybrid fallback chain (Node.js fetch → Axios → Python) to help developers understand website structure and accessibility for web crawler development.

## Features

- **Hybrid Fallback Chain**: Automatically tries multiple methods to access URLs
  - Node.js native fetch
  - Axios (with enhanced headers and redirect handling)
  - Python requests library (final fallback)
- **Detailed Analysis**: Shows which method succeeded and why others failed
- **Response Information**: Displays status codes, content type, content length, and response headers
- **Modern UI**: Clean, responsive interface with loading states and color-coded results

## Prerequisites

- Node.js (v14 or higher)
- Python 3.x
- npm or yarn

## Installation

1. Install Node.js dependencies:
```bash
npm install
```

2. Install Python dependencies:
```bash
pip install -r requirements.txt
```

## Usage

1. Start the backend server:
```bash
npm start
```

2. Open your browser and navigate to:
```
http://localhost:3000
```

3. Enter a URL and click "Analyze URL"

## How It Works

The application uses a three-tier fallback system:

1. **First Attempt**: Node.js native fetch with standard headers
2. **Second Attempt**: Axios with enhanced headers, timeout, and redirect handling
3. **Final Attempt**: Python subprocess using the requests library

Each attempt is logged and displayed in the results, showing you exactly which method succeeded and providing insights into why certain methods might fail (useful for crawler development).

## API Endpoint

- `POST /api/analyze`
  - Body: `{ "url": "https://example.com" }`
  - Returns: Analysis results with attempt history and response details

## Future Enhancements

Potential features for web crawler development:
- Security headers analysis (CSP, HSTS, X-Frame-Options)
- Robots.txt parsing
- Sitemap.xml discovery
- SSL/TLS certificate information
- Rate limiting detection
- Anti-bot detection (Cloudflare, Akamai)
- JavaScript rendering detection
- Layout and DOM structure analysis
