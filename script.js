// =====================================================
// DOM ELEMENTS
// =====================================================
const urlInput = document.getElementById('urlInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const clearBtn = document.getElementById('clearBtn');
const resultContainer = document.getElementById('urlResult');
const urlForm = document.getElementById('urlForm');
const themeToggle = document.getElementById('themeToggle');
const exampleButtons = document.querySelectorAll('.example-btn');
const urlStatus = document.getElementById('urlStatus');

// =====================================================
// THEME MANAGEMENT
// =====================================================
const initializeTheme = () => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    } else {
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    }
};

themeToggle.addEventListener('click', () => {
    const isDarkMode = document.body.classList.toggle('dark-mode');
    const theme = isDarkMode ? 'dark' : 'light';
    localStorage.setItem('theme', theme);
    themeToggle.innerHTML = isDarkMode ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';
});

// =====================================================
// URL VALIDATION
// =====================================================
const validateURL = (urlString) => {
    try {
        const url = new URL(urlString);
        return url.href;
    } catch (error) {
        return null;
    }
};

const normalizeURL = (urlString) => {
    let url = urlString.trim();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
    }
    return url;
};

urlInput.addEventListener('input', () => {
    const value = urlInput.value.trim();
    if (value === '') {
        urlStatus.className = '';
        return;
    }
    
    const normalized = normalizeURL(value);
    const isValid = validateURL(normalized) !== null;
    
    if (isValid) {
        urlStatus.className = 'input-status valid';
    } else {
        urlStatus.className = 'input-status invalid';
    }
});

// =====================================================
// EXAMPLE URLs
// =====================================================
exampleButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        const exampleUrl = btn.dataset.url;
        urlInput.value = exampleUrl;
        urlInput.focus();
        
        // Trigger input event to validate
        urlInput.dispatchEvent(new Event('input'));
    });
});

// =====================================================
// FORM SUBMISSION
// =====================================================
urlForm.addEventListener('submit', (e) => {
    e.preventDefault();
    analyzeUrl();
});

analyzeBtn.addEventListener('click', (e) => {
    e.preventDefault();
    analyzeUrl();
});

clearBtn.addEventListener('click', (e) => {
    e.preventDefault();
    urlInput.value = '';
    urlStatus.className = '';
    resultContainer.innerHTML = `
        <div class="empty-state">
            <i class="fas fa-inbox"></i>
            <p>No URL analyzed yet.</p>
            <p class="empty-subtitle">Enter a URL on the left to get started</p>
        </div>
    `;
});

// =====================================================
// MAIN ANALYSIS FUNCTION
// =====================================================
async function analyzeUrl() {
    let url = urlInput.value.trim();
    
    if (!url) {
        showError('Please enter a URL');
        return;
    }

    // Normalize and validate URL
    url = normalizeURL(url);
    
    if (!validateURL(url)) {
        showError('Invalid URL. Please enter a valid URL.');
        return;
    }

    // Show loading state
    analyzeBtn.disabled = true;
    analyzeBtn.innerHTML = '<i class="fas fa-spinner"></i> Analyzing...';
    resultContainer.innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner"></i> Analyzing URL with fallback chain (Fetch → Axios → Python)...
        </div>
    `;

    try {
        const response = await fetch('http://localhost:3000/api/analyze', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ url })
        });

        const result = await response.json();
        displayResult(result);
    } catch (error) {
        showError(`Error: ${error.message}. Make sure the backend server is running on port 3000.`);
    } finally {
        analyzeBtn.disabled = false;
        analyzeBtn.innerHTML = '<i class="fas fa-search"></i> Analyze URL';
    }
}

// =====================================================
// ERROR HANDLING
// =====================================================
const showError = (message) => {
    resultContainer.innerHTML = `
        <div class="result-section error">
            <h3><i class="fas fa-exclamation-circle"></i> Error</h3>
            <p>${message}</p>
        </div>
    `;
};

// =====================================================
// RESULT DISPLAY
// =====================================================
function displayResult(result) {
    let html = '<div class="result-container">';

    // URL Information Section
    html += `
        <div class="result-section ${result.success ? 'success' : 'error'}">
            <h3><i class="fas fa-link"></i> URL Information</h3>
            <div class="info-item">
                <span class="info-label">URL:</span>
                <span class="info-value">${escapeHtml(result.url)}</span>
            </div>
            <div class="info-item">
                <span class="info-label">Status:</span>
                <span class="status-badge ${result.success ? 'success' : 'error'}">
                    <i class="fas fa-${result.success ? 'check-circle' : 'times-circle'}"></i>
                    ${result.success ? 'Accessible' : 'Not Accessible'}
                </span>
            </div>
        </div>
    `;

    // Attempts Section
    html += '<div class="result-section">';
    html += '<h3><i class="fas fa-tasks"></i> Access Attempts</h3>';
    html += '<div class="attempts-list">';
    
    result.attempts.forEach((attempt, index) => {
        const statusClass = attempt.status === 'success' ? 'success' : 'failed';
        const icon = attempt.status === 'success' ? 'fa-check' : 'fa-times';
        const reason = attempt.reason ? `<span class="attempt-reason">${escapeHtml(attempt.reason)}</span>` : '';
        
        html += `
            <div class="attempt-item ${statusClass}">
                <span class="attempt-number">#${index + 1}</span>
                <span class="attempt-method">${escapeHtml(attempt.method)}</span>
                <span class="attempt-status">
                    <i class="fas ${icon}"></i> ${attempt.status}
                </span>
                ${reason}
            </div>
        `;
    });
    
    html += '</div></div>';

    // Success Data Section
    if (result.success && result.data) {
        html += `
            <div class="result-section">
                <h3><i class="fas fa-server"></i> Response Details</h3>
                <div class="info-item">
                    <span class="info-label">Method Used:</span>
                    <span class="info-value">${escapeHtml(result.data.method)}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Status Code:</span>
                    <span class="info-value">
                        <strong>${result.data.status}</strong>
                    </span>
                </div>
                <div class="info-item">
                    <span class="info-label">Content Type:</span>
                    <span class="info-value">${escapeHtml(result.data.contentType || 'Not specified')}</span>
                </div>
                <div class="info-item">
                    <span class="info-label">Content Length:</span>
                    <span class="info-value">${formatBytes(result.data.contentLength)}</span>
                </div>
            </div>
        `;

        // Headers Section
        if (result.data.headers && Object.keys(result.data.headers).length > 0) {
            html += '<div class="result-section">';
            html += '<h3><i class="fas fa-code"></i> Response Headers</h3>';
            html += '<div class="headers-list">';
            
            for (const [key, value] of Object.entries(result.data.headers)) {
                const headerValue = String(value);
                html += `
                    <div class="header-item">
                        <strong>${escapeHtml(key)}:</strong> 
                        <span>${escapeHtml(headerValue.substring(0, 100))}${headerValue.length > 100 ? '...' : ''}</span>
                        <button class="copy-button" data-text="${escapeHtml(headerValue)}" title="Copy header value">
                            <i class="fas fa-copy"></i> Copy
                        </button>
                    </div>
                `;
            }
            
            html += '</div></div>';
        }
    }

    // Error Section
    if (result.error) {
        html += `
            <div class="result-section error">
                <h3><i class="fas fa-exclamation-triangle"></i> Error Details</h3>
                <p>${escapeHtml(result.error)}</p>
            </div>
        `;
    }

    html += '</div>';
    resultContainer.innerHTML = html;

    // Attach copy button listeners
    attachCopyListeners();
}

// =====================================================
// UTILITY FUNCTIONS
// =====================================================
function escapeHtml(text) {
    if (typeof text !== 'string') return String(text);
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

function attachCopyListeners() {
    const copyButtons = document.querySelectorAll('.copy-button');
    copyButtons.forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.preventDefault();
            const text = btn.dataset.text;
            
            try {
                await navigator.clipboard.writeText(text);
                const originalText = btn.innerHTML;
                btn.classList.add('copied');
                btn.innerHTML = '<i class="fas fa-check"></i> Copied!';
                
                setTimeout(() => {
                    btn.classList.remove('copied');
                    btn.innerHTML = originalText;
                }, 2000);
            } catch (err) {
                console.error('Failed to copy:', err);
                alert('Failed to copy to clipboard');
            }
        });
    });
}

// =====================================================
// INITIALIZATION
// =====================================================
initializeTheme();