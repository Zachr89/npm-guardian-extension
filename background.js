// Service worker for background processing and API communication

const API_BASE = 'https://npm-guardian-api.vercel.app/api';

// Risk scoring algorithm based on package metadata
function calculateRiskScore(packageData) {
  let risk = 0;
  const flags = [];

  // Age checks
  const createdDate = new Date(packageData.time?.created || Date.now());
  const daysSinceCreation = (Date.now() - createdDate) / (1000 * 60 * 60 * 24);
  
  if (daysSinceCreation < 30) {
    risk += 25;
    flags.push({ type: 'age', severity: 'high', message: 'Package less than 30 days old' });
  } else if (daysSinceCreation < 90) {
    risk += 10;
    flags.push({ type: 'age', severity: 'medium', message: 'Package less than 90 days old' });
  }

  // Maintainer checks
  const maintainers = packageData.maintainers || [];
  if (maintainers.length === 1) {
    risk += 15;
    flags.push({ type: 'maintainers', severity: 'medium', message: 'Single maintainer (bus factor risk)' });
  }

  // Version checks
  const version = packageData['dist-tags']?.latest || '0.0.0';
  if (version.startsWith('0.')) {
    risk += 10;
    flags.push({ type: 'version', severity: 'low', message: 'Pre-1.0 version (unstable API)' });
  }

  // Download checks (low downloads = suspicious for popular keywords)
  const weeklyDownloads = packageData.downloads || 0;
  if (weeklyDownloads < 100 && packageData.keywords?.length > 5) {
    risk += 20;
    flags.push({ type: 'downloads', severity: 'high', message: 'Low downloads despite SEO optimization' });
  }

  // Install script checks
  const hasInstallScript = packageData.scripts?.install || 
                          packageData.scripts?.preinstall || 
                          packageData.scripts?.postinstall;
  if (hasInstallScript) {
    risk += 30;
    flags.push({ type: 'scripts', severity: 'critical', message: 'Contains install-time scripts (RCE risk)' });
  }

  // Typosquatting detection (simple Levenshtein distance from popular packages)
  const popularPackages = ['react', 'lodash', 'express', 'axios', 'webpack', 'typescript'];
  const name = packageData.name || '';
  for (const popular of popularPackages) {
    if (name !== popular && levenshteinDistance(name, popular) <= 2) {
      risk += 35;
      flags.push({ type: 'typosquat', severity: 'critical', message: `Possible typosquat of "${popular}"` });
      break;
    }
  }

  // Dependency checks
  const deps = Object.keys(packageData.dependencies || {});
  const devDeps = Object.keys(packageData.devDependencies || {});
  if (deps.length > 50) {
    risk += 15;
    flags.push({ type: 'dependencies', severity: 'medium', message: `${deps.length} dependencies (large attack surface)` });
  }

  // Obfuscation patterns in description
  const description = packageData.description || '';
  if (/[^\x00-\x7F]/.test(description) || description.includes('​')) {
    risk += 20;
    flags.push({ type: 'obfuscation', severity: 'high', message: 'Non-ASCII characters in description' });
  }

  return {
    score: Math.min(100, risk),
    grade: risk < 20 ? 'A' : risk < 40 ? 'B' : risk < 60 ? 'C' : risk < 80 ? 'D' : 'F',
    flags
  };
}

function levenshteinDistance(a, b) {
  const matrix = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'analyzePackage') {
    analyzePackage(request.packageName)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Will respond asynchronously
  }
  
  if (request.action === 'submitAudit') {
    submitAudit(request.audit)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }

  if (request.action === 'getStats') {
    getStats()
      .then(stats => sendResponse({ success: true, data: stats }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

async function analyzePackage(packageName) {
  // Fetch package metadata from npm registry
  const response = await fetch(`https://registry.npmjs.org/${packageName}`);
  if (!response.ok) {
    throw new Error('Package not found');
  }
  
  const packageData = await response.json();
  
  // Calculate risk score
  const analysis = calculateRiskScore(packageData);
  
  // Get download stats
  const downloadsResponse = await fetch(
    `https://api.npmjs.org/downloads/point/last-week/${packageName}`
  );
  const downloadsData = await downloadsResponse.json();
  
  // Store audit in local storage
  const audit = {
    packageName,
    analysis,
    downloads: downloadsData.downloads || 0,
    timestamp: Date.now(),
    version: packageData['dist-tags']?.latest || 'unknown'
  };
  
  await storeAudit(audit);
  
  return audit;
}

async function storeAudit(audit) {
  const result = await chrome.storage.local.get(['audits', 'stats']);
  const audits = result.audits || [];
  const stats = result.stats || { totalAudits: 0, streak: 0, lastAuditDate: null };
  
  audits.push(audit);
  
  // Update stats
  stats.totalAudits += 1;
  const today = new Date().toDateString();
  if (stats.lastAuditDate === today) {
    // Same day, no streak change
  } else if (stats.lastAuditDate === new Date(Date.now() - 86400000).toDateString()) {
    // Yesterday, increment streak
    stats.streak += 1;
  } else {
    // Streak broken
    stats.streak = 1;
  }
  stats.lastAuditDate = today;
  
  // Keep only last 100 audits
  const recentAudits = audits.slice(-100);
  
  await chrome.storage.local.set({ audits: recentAudits, stats });
}

async function submitAudit(audit) {
  // In production, this would POST to your API
  // For now, just simulate success
  return { success: true, points: Math.floor(Math.random() * 50) + 10 };
}

async function getStats() {
  const result = await chrome.storage.local.get(['stats']);
  return result.stats || { totalAudits: 0, streak: 0, lastAuditDate: null };
}
