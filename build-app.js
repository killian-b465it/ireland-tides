const fs = require('fs');
const path = require('path');

const sourceDir = __dirname;
const targetDir = path.join(__dirname, 'www');

// Explicit allowlist of production frontend folders and files for Capacitor / static web bundle
// (Excludes server-side api/ functions, marketing mockups, ad templates, and dev scripts)
const includeItems = [
    'assets',
    'articles',
    'index.html',
    'about.html',
    'contact.html',
    'articles.html',
    'article-view.html',
    'species-hunt.html',
    'privacy.html',
    'terms.html',
    'app.js',
    'admin.js',
    'marketplace.js',
    'news.js',
    'team.js',
    'sponsors.js',
    'theme-toggle.js',
    'loading.css',
    'style.css',
    'theme-v4.css',
    'manifest.json',
    'sw.js',
    'robots.txt',
    'sitemap.xml',
    'ads.txt',
    'app-ads.txt'
];

// Recreate www/ cleanly so stale/removed files don't linger in mobile builds
if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
}
fs.mkdirSync(targetDir, { recursive: true });

function copyRecursiveSync(src, dest) {
    const exists = fs.existsSync(src);
    const stats = exists && fs.statSync(src);
    const isDirectory = exists && stats.isDirectory();
    if (isDirectory) {
        if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest, { recursive: true });
        }
        fs.readdirSync(src).forEach(function(childItemName) {
            copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
        });
    } else {
        fs.copyFileSync(src, dest);
    }
}

includeItems.forEach(item => {
    const srcPath = path.join(sourceDir, item);
    const destPath = path.join(targetDir, item);
    if (fs.existsSync(srcPath)) {
        copyRecursiveSync(srcPath, destPath);
        console.log(`Copied ${item} to www/`);
    }
});

console.log('Build complete. Production files copied cleanly to www/');
