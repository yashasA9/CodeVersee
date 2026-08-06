import { FileNode } from '../types';

export const initialWorkspaceFiles: FileNode[] = [
  {
    id: 'f-1',
    name: 'main.py',
    path: '/main.py',
    type: 'file',
    content: `# CodeVerse Python Execution Demo
import math
import time

def fibonacci(n):
    if n <= 0:
        return []
    elif n == 1:
        return [0]
    
    sequence = [0, 1]
    while len(sequence) < n:
        sequence.append(sequence[-1] + sequence[-2])
    return sequence

def main():
    print(" Welcome to CodeVerse Cloud IDE!")
    print("-------------------------------------")
    
    # Calculate Fibonacci numbers
    count = 10
    fibs = fibonacci(count)
    print(f"First {count} Fibonacci numbers: {fibs}")
    
    # Prime numbers calculation
    primes = [x for x in range(2, 50) if all(x % d != 0 for d in range(2, int(math.sqrt(x)) + 1))]
    print(f"Primes below 50: {primes}")
    
    print("  Python code executed successfully in CodeVerse container!")

if __name__ == "__main__":
    main()
`,
  },
  {
    id: 'f-2',
    name: 'index.js',
    path: '/index.js',
    type: 'file',
    content: `// CodeVerse JavaScript / Node.js Engine
console.log(" Running JavaScript in CodeVerse Serverless Engine");

const developers = [
  { name: "Ada Lovelace", role: "Pioneer", language: "Algorithmic" },
  { name: "Alan Turing", role: "Architect", language: "Logic & Crypto" },
  { name: "Grace Hopper", role: "Innovator", language: "COBOL & Compilers" },
  { name: "Linus Torvalds", role: "Creator", language: "C & Linux" }
];

console.log(" Developer Profiles:");
developers.forEach((dev, idx) => {
  console.log(\` [\${idx + 1}] \${dev.name.padEnd(16)} | \${dev.role.padEnd(10)} | Specialist in \${dev.language}\`);
});

// Async Data Processing simulation
async function fetchSystemStats() {
  console.log(" Fetching system telemetry...");
  const stats = {
    status: "Healthy",
    cpuUsage: "12.4%",
    memoryUsed: "256 MB",
    activeSessions: 1024
  };
  return stats;
}

fetchSystemStats().then(stats => {
  console.log(" System Telemetry Received:", JSON.stringify(stats, null, 2));
  console.log(" Execution Completed!");
});
`,
  },
  {
    id: 'f-3',
    name: 'main.c',
    path: '/main.c',
    type: 'file',
    content: `/* CodeVerse C Programming Engine (GCC C11) */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct {
    int id;
    char name[32];
    double rating;
} Language;

void print_language(const Language *lang) {
    printf("Language #%d: %-12s | Rating: %.1f/10.0 ", lang->id, lang->name, lang->rating);
}

int main() {
    printf("=========================================");
    printf("   CodeVerse C Compilation & Execution   ");
    printf("=========================================");

    Language langs[3] = {
        {1, "Python", 9.8},
        {2, "C Language", 9.5},
        {3, "JavaScript", 9.7}
    };

    for (int i = 0; i < 3; i++) {
        print_language(&langs[i]);
    }

    printf(" Pointer arithmetic memory offset check:");
    int numbers[] = {10, 20, 30, 40, 50};
    int *ptr = numbers;
    
    for (int i = 0; i < 5; i++) {
        printf("Address %p -> Value %d", (void*)(ptr + i), *(ptr + i));
    }

    printf(" GCC Compilation succeeded without errors! ");
    return 0;
}
`,
  },
  {
    id: 'f-4',
    name: 'index.html',
    path: '/index.html',
    type: 'file',
    content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CodeVerse Interactive Web App</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div class="app-card">
    <div class="badge">Live Web Sandbox</div>
    <h1>Build Together. <br/><span class="highlight">Code Smarter.</span></h1>
    <p class="subtitle">Experience high-performance browser IDE with live hot preview and instant code compilation.</p>
    
    <div class="metrics-grid">
      <div class="metric-box">
        <span class="value" id="counter">0</span>
        <span class="label">Live Clicks</span>
      </div>
      <div class="metric-box">
        <span class="value">5</span>
        <span class="label">Languages</span>
      </div>
      <div class="metric-box">
        <span class="value">100%</span>
        <span class="label">Interactive</span>
      </div>
    </div>

    <div class="actions">
      <button id="btn-count" class="btn primary">Click Counter</button>
      <button id="btn-theme" class="btn secondary">Toggle Palette</button>
    </div>

    <div class="status-indicator">
      <div class="dot"></div>
      <span id="status-text">Ready for live interactions...</span>
    </div>
  </div>

  <script src="script.js"></script>
</body>
</html>
`,
  },
  {
    id: 'f-5',
    name: 'styles.css',
    path: '/styles.css',
    type: 'file',
    content: `/* CodeVerse Live Preview Styling */
:root {
  --bg-gradient: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
  --card-bg: rgba(30, 41, 59, 0.75);
  --text-primary: #f8fafc;
  --text-secondary: #94a3b8;
  --accent: #6366f1;
  --accent-hover: #4f46e5;
  --border: rgba(255, 255, 255, 0.1);
}

body {
  margin: 0;
  padding: 24px;
  min-height: 100vh;
  box-sizing: border-box;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: var(--bg-gradient);
  color: var(--text-primary);
  display: flex;
  align-items: center;
  justify-content: center;
}

.app-card {
  background: var(--card-bg);
  backdrop-filter: blur(16px);
  border: 1px solid var(--border);
  border-radius: 20px;
  padding: 32px;
  max-width: 480px;
  width: 100%;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
}

.badge {
  display: inline-block;
  background: rgba(99, 102, 241, 0.2);
  color: #818cf8;
  border: 1px solid rgba(99, 102, 241, 0.3);
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 16px;
}

h1 {
  margin: 0 0 12px 0;
  font-size: 1.85rem;
  line-height: 1.25;
  font-weight: 800;
}

.highlight {
  background: linear-gradient(90deg, #818cf8, #c084fc);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.subtitle {
  color: var(--text-secondary);
  font-size: 0.95rem;
  line-height: 1.5;
  margin-bottom: 24px;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin-bottom: 28px;
}

.metric-box {
  background: rgba(15, 23, 42, 0.6);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 12px;
  text-align: center;
}

.metric-box .value {
  display: block;
  font-size: 1.4rem;
  font-weight: 700;
  color: #38bdf8;
}

.metric-box .label {
  font-size: 0.7rem;
  color: var(--text-secondary);
  text-transform: uppercase;
}

.actions {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.btn {
  flex: 1;
  padding: 12px 20px;
  border-radius: 10px;
  font-weight: 600;
  font-size: 0.9rem;
  cursor: pointer;
  border: none;
  transition: all 0.2s ease;
}

.btn.primary {
  background: var(--accent);
  color: white;
}

.btn.primary:hover {
  background: var(--accent-hover);
  transform: translateY(-2px);
}

.btn.secondary {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text-primary);
  border: 1px solid var(--border);
}

.btn.secondary:hover {
  background: rgba(255, 255, 255, 0.15);
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8rem;
  color: var(--text-secondary);
}

.dot {
  width: 8px;
  height: 8px;
  background-color: #34d399;
  border-radius: 50%;
  box-shadow: 0 0 8px #34d399;
}
`,
  },
  {
    id: 'f-6',
    name: 'script.js',
    path: '/script.js',
    type: 'file',
    content: `// Live Interactive Script
let count = 0;
const counterEl = document.getElementById('counter');
const countBtn = document.getElementById('btn-count');
const themeBtn = document.getElementById('btn-theme');
const statusText = document.getElementById('status-text');

console.log("🌐 CodeVerse Live Preview Script Initialized!");

if (countBtn) {
  countBtn.addEventListener('click', () => {
    count++;
    counterEl.textContent = count;
    statusText.textContent = \`Clicked \${count} time\${count === 1 ? '' : 's'}\`;
    console.log(\`[User Event] Count button pressed. New count: \${count}\`);
  });
}

if (themeBtn) {
  themeBtn.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('light-theme');
    if (isDark) {
      document.documentElement.style.setProperty('--bg-gradient', 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)');
      document.documentElement.style.setProperty('--card-bg', 'rgba(255, 255, 255, 0.9)');
      document.documentElement.style.setProperty('--text-primary', '#0f172a');
      document.documentElement.style.setProperty('--text-secondary', '#475569');
      console.log("[Theme Event] Switched to Light Theme");
    } else {
      document.documentElement.style.setProperty('--bg-gradient', 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)');
      document.documentElement.style.setProperty('--card-bg', 'rgba(30, 41, 59, 0.75)');
      document.documentElement.style.setProperty('--text-primary', '#f8fafc');
      document.documentElement.style.setProperty('--text-secondary', '#94a3b8');
      console.log("[Theme Event] Switched to Dark Theme");
    }
  });
}
`,
  },
  {
    id: 'f-7',
    name: 'README.md',
    path: '/README.md',
    type: 'file',
    content: `# 🚀 CodeVerse - Modern Cloud IDE

> **Tagline:** Build Together. Code Smarter.

Welcome to **CodeVerse**, a full-featured browser IDE combining the power of **VS Code**, **Replit**, **Cursor**, and **GitHub Codespaces**.

---

## 🌟 Key Features

- **Multi-Language Support**:
  - Python (.py)
  - JavaScript / Node.js (.js, .ts)
  - C Language (.c)
  - HTML5 & CSS3 (.html, .css)
- **Monaco Code Editor**:
  - Full syntax highlighting, auto-complete, split views, find & replace, minimap, themes, and keyboard shortcuts (Ctrl+Enter to Run, Ctrl+Shift+P for Command Palette).
- **Working Execution Engine**:
  - Code runs on isolated containers via Piston API with stdout, stderr, execution duration, and exit codes.
- **Interactive Terminal**:
  - Embedded command line with support for python, node, gcc, ls, cat, pwd, clear, echo, and help.
- **Live Web Preview**:
  - Hot rendering for HTML, CSS, and JS with iframe console log interception.
- **AI Code Assistant**:
  - Integrated Gemini AI for step-by-step code explanation, bug fixing, and refactoring.

---

## ⌨️ Useful Keyboard Shortcuts

| Action | Shortcut |
|---|---|
| **Run Current Code** | Ctrl + Enter / Cmd + Enter |
| **Command Palette** | Ctrl + Shift + P / Cmd + Shift + P |
| **Save File** | Ctrl + S / Cmd + S |
| **Find & Replace** | Ctrl + F / Cmd + F |

---

*Happy Coding on CodeVerse!*
`,
  },
];
