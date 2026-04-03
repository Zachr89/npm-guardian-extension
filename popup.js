// Popup script for extension dashboard

document.addEventListener('DOMContentLoaded', async () => {
  await loadStats();
  await loadRecentAudits();
  
  // Event listeners
  document.getElementById('upgrade-pro').addEventListener('click', () => {
    chrome.tabs.create({ 
      url: 'https://supply-chain-security-academy.vercel.app/pricing?ref=extension' 
    });
  });

  document.getElementById('view-full-leaderboard').addEventListener('click', () => {
    chrome.tabs.create({ 
      url: 'https://npm-guardian.dev/leaderboard' 
    });
  });

  document.getElementById('settings-link').addEventListener('click', (e) => {
    e.preventDefault();
    // Open settings page (to be implemented)
    alert('Settings coming soon!');
  });

  document.getElementById('feedback-link').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ 
      url: 'https://github.com/yourusername/npm-guardian/issues/new' 
    });
  });
});

async function loadStats() {
  chrome.runtime.sendMessage({ action: 'getStats' }, (response) => {
    if (response.success) {
      const stats = response.data;
      document.getElementById('total-audits').textContent = stats.totalAudits || 0;
      document.getElementById('streak-number').textContent = stats.streak || 0;
      document.getElementById('your-score').textContent = (stats.totalAudits || 0) * 10;
    }
  });
}

async function loadRecentAudits() {
  const result = await chrome.storage.local.get(['audits']);
  const audits = result.audits || [];
  
  if (audits.length === 0) {
    return;
  }

  const recentList = document.getElementById('recent-audits');
  recentList.innerHTML = '';
  
  // Show last 5 audits
  const recentAudits = audits.slice(-5).reverse();
  
  recentAudits.forEach(audit => {
    const item = document.createElement('div');
    item.className = 'recent-item';
    
    const gradeColor = {
      'A': '#10b981',
      'B': '#3b82f6',
      'C': '#f59e0b',
      'D': '#ef4444',
      'F': '#dc2626'
    }[audit.analysis.grade];
    
    item.innerHTML = `
      <div class="recent-item-name">${audit.packageName}</div>
      <div class="recent-item-grade" style="background: ${gradeColor}">
        ${audit.analysis.grade}
      </div>
    `;
    
    item.addEventListener('click', () => {
      chrome.tabs.create({ 
        url: `https://www.npmjs.com/package/${audit.packageName}` 
      });
    });
    
    recentList.appendChild(item);
  });
}
