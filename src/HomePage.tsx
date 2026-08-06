import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Code2,
  Cpu,
  Globe2,
  Menu,
  Package,
  Play,
  Sparkles,
  Terminal,
  Users,
  X,
  Zap,
} from 'lucide-react';

const productLinks = [
  { label: 'IDE', href: '/ide' },
  { label: 'Collaboration', href: '/collaborate' },
  { label: 'AI Assistant', href: '/ide?open=ai' },
  { label: 'Packages', href: '/ide?open=packages' },
];

const features = [
  {
    icon: Code2,
    number: '01',
    title: 'Cloud IDE',
    copy: 'A focused editor with files, split views, live preview, themes, and the tools you expect.',
    href: '/ide',
    accent: 'blue',
  },
  {
    icon: Users,
    number: '02',
    title: 'Live collaboration',
    copy: 'Build in persistent password-protected rooms with cursors, permissions, chat, and activity history.',
    href: '/collaborate',
    accent: 'violet',
  },
  {
    icon: Sparkles,
    number: '03',
    title: 'Gemini inside',
    copy: 'Attach workspace files and ask Gemini to explain, repair, refactor, or create code directly.',
    href: '/ide?open=ai',
    accent: 'gold',
  },
  {
    icon: Package,
    number: '04',
    title: 'Real packages',
    copy: 'Search registries, inspect results, and install Python or Node packages only when you choose.',
    href: '/ide?open=packages',
    accent: 'cyan',
  },
];

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="home-page">
      <main className="home-shell">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-stars" aria-hidden="true" />
          <header className={`home-nav ${scrolled ? 'home-nav-scrolled' : ''}`}>
            <a href="/" className="home-brand" aria-label="CodeVerse home">CodeVerse</a>

            <nav className="home-nav-links" aria-label="Main navigation">
              {productLinks.map((link) => <a key={link.label} href={link.href}>{link.label}</a>)}
            </nav>

            <div className="home-nav-actions">
              <a href="#features" className="home-nav-quiet">Explore</a>
              <a href="/ide" className="home-pill home-pill-light">Get started</a>
              <button className="home-menu-button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label="Toggle navigation menu">
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>

            {menuOpen && <nav className="home-mobile-menu" aria-label="Mobile navigation">
              {productLinks.map((link) => <a key={link.label} href={link.href}>{link.label}<ArrowUpRight size={15} /></a>)}
              <a href="/ide" className="home-pill home-pill-light">Get started</a>
            </nav>}
          </header>

          <div className="home-hero-copy">
            <div className="home-eyebrow"><span />The complete browser coding workspace</div>
            <h1 id="home-title">Build beyond<br /><em>the ordinary.</em></h1>
            <p>Write, run, and ship code in one beautifully focused workspace—powered by AI and built for real-time teams.</p>
            <div className="home-hero-actions">
              <a href="/ide" className="home-pill home-hero-primary">Get started <ArrowRight size={16} /></a>
              <a href="/collaborate" className="home-text-link"><Users size={15} />Start a collaboration room</a>
            </div>
          </div>

          <div className="home-visual" aria-label="CodeVerse product capabilities">
            <div className="home-video-blob" aria-hidden="true">
              <video autoPlay muted loop playsInline preload="auto" disablePictureInPicture tabIndex={-1}>
                <source src="/codeverse-blob.mp4" type="video/mp4" />
              </video>
            </div>

            <a href="/ide?open=terminal" className="home-float-card home-float-left">
              <span className="home-float-label">Runtime engine</span>
              <strong>Seven languages.<br />One workspace.</strong>
              <span className="home-float-meta">07</span>
              <span className="home-float-arrow"><ArrowUpRight size={14} /></span>
            </a>

            <a href="/collaborate" className="home-float-card home-float-right">
              <span className="home-float-label">Live collaboration</span>
              <strong>Real-time</strong>
              <div className="home-live-users"><i /><i /><i /><span>+ teams</span></div>
              <span className="home-progress"><i /></span>
              <span className="home-float-arrow"><ArrowUpRight size={14} /></span>
            </a>

            <a href="/ide?open=ai" className="home-float-card home-float-ai">
              <Sparkles size={14} /> Gemini AI <span>Ready</span>
            </a>
          </div>

          <a href="#features" className="home-scroll-cue" aria-label="Scroll to product features"><span />Discover CodeVerse</a>
        </section>

        <section id="features" className="home-section home-features-section">
          <div className="home-section-intro">
            <div>
              <span className="home-kicker">Everything connected</span>
              <h2>Your ideas deserve<br />a faster path to reality.</h2>
            </div>
            <p>CodeVerse brings the editor, runtime, terminal, packages, AI, and your team into one continuous workflow.</p>
          </div>

          <div className="home-feature-grid">
            {features.map((feature) => {
              const Icon = feature.icon;
              return <a href={feature.href} key={feature.title} className={`home-feature-card home-feature-${feature.accent}`}>
                <span className="home-feature-number">{feature.number}</span>
                <span className="home-feature-icon"><Icon size={21} /></span>
                <h3>{feature.title}</h3>
                <p>{feature.copy}</p>
                <span className="home-feature-link">Open feature <ArrowUpRight size={14} /></span>
              </a>;
            })}
          </div>
        </section>

        <section className="home-section home-workspace-section">
          <div className="home-workspace-copy">
            <span className="home-kicker">A serious workspace</span>
            <h2>From blank file<br />to running software.</h2>
            <p>Stay in flow with execution, preview, packages, terminal access, and AI file operations living beside your code.</p>
            <ul>
              <li><Check size={15} />Python, JavaScript, C, C++, Java, Go, and Rust</li>
              <li><Check size={15} />Live HTML and CSS preview</li>
              <li><Check size={15} />Resizable editor, terminal, output, and side panels</li>
            </ul>
            <a href="/ide" className="home-pill home-pill-outline">Open the IDE <ArrowRight size={15} /></a>
          </div>

          <div className="home-editor-preview" aria-label="CodeVerse IDE preview">
            <div className="home-editor-topbar"><i /><i /><i /><span>CodeVerse / main.py</span><b>Run</b></div>
            <div className="home-editor-body">
              <aside><span>EXPLORER</span><b>⌄ codeverse</b><em className="active">main.py</em><em>index.js</em><em>index.html</em><em>styles.css</em><em>README.md</em></aside>
              <div className="home-code-window">
                <div className="home-code-tabs"><span>main.py</span><i>×</i></div>
                <pre><code><span className="ln">1</span><span className="pink">from</span> typing <span className="pink">import</span> Iterable{`\n`}<span className="ln">2</span>{`\n`}<span className="ln">3</span><span className="pink">def</span> <span className="blue">build_future</span>(ideas: Iterable[str]):{`\n`}<span className="ln">4</span>    <span className="muted"># Turn every idea into working code.</span>{`\n`}<span className="ln">5</span>    <span className="pink">return</span> [<span className="green">f"shipping {'{'}idea{'}'}"</span> <span className="pink">for</span> idea <span className="pink">in</span> ideas]{`\n`}<span className="ln">6</span>{`\n`}<span className="ln">7</span>print(build_future([<span className="green">"faster"</span>, <span className="green">"together"</span>]))</code></pre>
                <div className="home-terminal-preview"><span><Terminal size={13} /> TERMINAL</span><code>$ python main.py<br /><b>['shipping faster', 'shipping together']</b><br />$ <i /></code></div>
              </div>
            </div>
          </div>
        </section>

        <section className="home-section home-collab-section">
          <div className="home-collab-orbit" aria-hidden="true"><span /><span /><span /><div><Users size={31} /></div></div>
          <div className="home-collab-copy">
            <span className="home-kicker">Persistent collaboration</span>
            <h2>One room.<br />Every change in sync.</h2>
            <p>Invite teammates into password-protected rooms, control edit access, see who changed each file, and return later without losing the session.</p>
            <div className="home-collab-stats"><div><strong>Real-time</strong><span>cursor and file sync</span></div><div><strong>Host control</strong><span>edit or read-only</span></div><div><strong>Persistent</strong><span>until host terminates</span></div></div>
            <a href="/collaborate" className="home-pill home-pill-light">Start a room <ArrowUpRight size={15} /></a>
          </div>
        </section>

        <section className="home-section home-runtime-strip" aria-label="Supported runtimes">
          <span>Built to run what you build</span>
          <div><Cpu size={16} /> Python</div><div><Zap size={16} /> JavaScript</div><div>C</div><div>C++</div><div>Java</div><div>Go</div><div>Rust</div><div><Globe2 size={16} /> Web</div>
        </section>

        <section className="home-final-cta">
          <div className="home-final-glow" aria-hidden="true" />
          <span className="home-kicker">Your workspace is ready</span>
          <h2>Make something remarkable.</h2>
          <p>No signup screen. No empty promises. Open CodeVerse and start building.</p>
          <a href="/ide" className="home-pill home-hero-primary">Get started <Play size={14} fill="currentColor" /></a>
        </section>

        <footer className="home-footer">
          <a href="/" className="home-brand">CodeVerse</a>
          <p>Build together. Code smarter.</p>
          <div>{productLinks.map((link) => <a key={link.label} href={link.href}>{link.label}</a>)}</div>
        </footer>
      </main>
    </div>
  );
}
