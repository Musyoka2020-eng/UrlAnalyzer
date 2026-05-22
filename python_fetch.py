import sys
import json
import requests
from urllib.parse import urlparse

def fetch_url(url):
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        
        response = requests.get(url, headers=headers, timeout=10, allow_redirects=True)
        
        result = {
            'success': True,
            'data': {
                'method': 'python',
                'status': response.status_code,
                'headers': dict(response.headers),
                'contentLength': len(response.text),
                'contentType': response.headers.get('content-type', 'unknown')
            }
        }
        
        return json.dumps(result)
    except Exception as e:
        result = {
            'success': False,
            'error': str(e)
        }
        return json.dumps(result)

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(json.dumps({'success': False, 'error': 'No URL provided'}))
        sys.exit(1)
    
    url = sys.argv[1]
    print(fetch_url(url))
