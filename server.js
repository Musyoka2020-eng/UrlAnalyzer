const express = require('express');
const axios = require('axios');
const cors = require('cors');
const { spawn } = require('child_process');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Fallback chain: fetch -> axios -> Python
async function fetchWithFallback(url) {
    const results = {
        url: url,
        attempts: [],
        success: false,
        data: null,
        error: null
    };

    // Attempt 1: Node.js native fetch
    try {
        console.log('Attempt 1: Using Node.js native fetch');
        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });
        
        if (response.ok) {
            const text = await response.text();
            results.success = true;
            results.data = {
                method: 'fetch',
                status: response.status,
                headers: Object.fromEntries(response.headers.entries()),
                contentLength: text.length,
                contentType: response.headers.get('content-type')
            };
            results.attempts.push({ method: 'fetch', status: 'success' });
            return results;
        }
        results.attempts.push({ method: 'fetch', status: 'failed', reason: `Status ${response.status}` });
    } catch (error) {
        results.attempts.push({ method: 'fetch', status: 'failed', reason: error.message });
    }

    // Attempt 2: Axios
    try {
        console.log('Attempt 2: Using Axios');
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            timeout: 10000,
            maxRedirects: 5
        });
        
        results.success = true;
        results.data = {
            method: 'axios',
            status: response.status,
            headers: response.headers,
            contentLength: response.data.length,
            contentType: response.headers['content-type']
        };
        results.attempts.push({ method: 'axios', status: 'success' });
        return results;
    } catch (error) {
        results.attempts.push({ method: 'axios', status: 'failed', reason: error.message });
    }

    // Attempt 3: Python subprocess
    try {
        console.log('Attempt 3: Using Python');
        const pythonResult = await fetchWithPython(url);
        if (pythonResult.success) {
            results.success = true;
            results.data = pythonResult.data;
            results.attempts.push({ method: 'python', status: 'success' });
            return results;
        }
        results.attempts.push({ method: 'python', status: 'failed', reason: pythonResult.error });
    } catch (error) {
        results.attempts.push({ method: 'python', status: 'failed', reason: error.message });
    }

    results.error = 'All attempts failed';
    return results;
}

function fetchWithPython(url) {
    return new Promise((resolve, reject) => {
        const pythonProcess = spawn('python', ['python_fetch.py', url]);
        
        let output = '';
        let errorOutput = '';

        pythonProcess.stdout.on('data', (data) => {
            output += data.toString();
        });

        pythonProcess.stderr.on('data', (data) => {
            errorOutput += data.toString();
        });

        pythonProcess.on('close', (code) => {
            if (code === 0) {
                try {
                    const result = JSON.parse(output);
                    resolve(result);
                } catch (e) {
                    reject(new Error('Failed to parse Python output'));
                }
            } else {
                reject(new Error(errorOutput || 'Python script failed'));
            }
        });

        pythonProcess.on('error', (error) => {
            reject(new Error(`Python process error: ${error.message}`));
        });
    });
}

// API endpoint for URL analysis
app.post('/api/analyze', async (req, res) => {
    const { url } = req.body;
    
    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    try {
        const result = await fetchWithFallback(url);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
