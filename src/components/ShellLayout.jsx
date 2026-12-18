const NAV_ITEMS = [
  { id: 'planner', label: 'Connection planner', mobileLabel: 'Planner', icon: 'branch' },
  { id: 'monitor', label: 'Journey monitor', mobileLabel: 'Monitor', icon: 'pulse' },
  { id: 'alerts', label: 'Risk alerts', mobileLabel: 'Alerts', icon: 'bell' },
  { id: 'alternatives', label: 'Safer alternatives', mobileLabel: 'Options', icon: 'train' },
];

export function NavIcon({ name }) {
  if (name === 'branch') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="5.5" cy="4.5" r="2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="14.5" cy="6.5" r="2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="5.5" cy="15.5" r="2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5.5 6.5v7M5.5 11.5c0-2.5 9-1.5 9-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === 'train') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <rect x="4.5" y="2.8" width="11" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
        <path d="M4.5 9.5h11M7 15l-1.8 2.5M13 15l1.8 2.5M7.5 12.2h.01M12.5 12.2h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === 'bell') {
    return (
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M10 3.2a4.3 4.3 0 0 0-4.3 4.3v2.6l-1.3 2.2a.7.7 0 0 0 .6 1.1h10a.7.7 0 0 0 .6-1.1l-1.3-2.2V7.5A4.3 4.3 0 0 0 10 3.2ZM8.3 15.2a1.8 1.8 0 0 0 3.4 0"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M2.5 10.5h3.2l2-4.8 3.1 8.4 2.3-5.2 1.4 1.6h3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <path d="M8.5 6.5L5.5 17.5M13.5 6.5L10.5 17.5M18.5 6.5L16.2 15" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function ShellLayout({
  activeTab,
  onSelectTab,
  alertCount,
  winterWatch,
  isCustomEdited,
  children,
}) {
  const currentItem = NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="app-frame">
      <aside className="sidebar" aria-label="Primary navigation">
        <div className="sidebar-top">
          <a
            className="brand"
            href="#main-content"
            onClick={(event) => {
              event.preventDefault();
              onSelectTab('planner');
            }}
          >
            <BrandMark />
            <span className="brand-word">FOGLINE</span>
          </a>

          <div className="sidebar-section-label">PASSENGER TOOLS</div>
          <nav className="sidebar-nav">
            {NAV_ITEMS.map((item) => {
              const isActive = item.id === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-link${isActive ? ' is-active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onSelectTab(item.id)}
                >
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                  {item.id === 'alerts' && alertCount > 0 ? (
                    <span className="nav-count" aria-label={`${alertCount} active alerts`}>
                      {alertCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-demo-box" role="note">
          <div className="sidebar-demo-title">
            <span className="dot-cyan" aria-hidden="true" />
            <span>{isCustomEdited ? 'EDITED / SIMULATED' : 'DEMO MODE'}</span>
          </div>
          <p>Sample schedules, simulated events &amp; estimates only.</p>
          <p className="sidebar-demo-sub">All times in IST (+05:30)</p>
        </div>
      </aside>

      <div className="content-column">
        <header className="topbar">
          <div className="topbar-left">
            <a
              className="mobile-brand"
              href="#main-content"
              onClick={(event) => {
                event.preventDefault();
                onSelectTab('planner');
              }}
            >
              <BrandMark />
              <span className="brand-word">FOGLINE</span>
            </a>
            <div className="breadcrumb" aria-label="Breadcrumb">
              <span>FogLine</span>
              <span className="breadcrumb-sep" aria-hidden="true">›</span>
              <strong>{currentItem.label}</strong>
            </div>
          </div>

          <div className="topbar-right">
            {winterWatch ? (
              <span className="pill pill-amber">
                <span className="pill-dot" aria-hidden="true" />
                WINTER FOG WATCH
              </span>
            ) : null}
            <span className="pill pill-demo">
              SAMPLE / SIMULATED · NOT LIVE
            </span>
            <button
              type="button"
              className="icon-button"
              onClick={() => onSelectTab('alerts')}
              aria-label={`View risk alerts (${alertCount} active)`}
              title="Risk alerts"
            >
              <NavIcon name="bell" />
              {alertCount > 0 ? <span className="icon-badge">{alertCount}</span> : null}
            </button>
          </div>
        </header>

        <nav className="mobile-tabs" aria-label="Mobile sections">
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeTab;
            return (
              <button
                key={item.id}
                type="button"
                className={`mobile-tab${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
              >
                <NavIcon name={item.icon} />
                <span>{item.mobileLabel}</span>
                {item.id === 'alerts' && alertCount > 0 ? (
                  <span className="nav-count">{alertCount}</span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <main id="main-content" className="main-content">
          {children}
        </main>

        <footer className="footer">
          <div className="footer-note">
            <span className="footer-info-badge" aria-hidden="true">i</span>
            <span>
              Illustrative schedules, simulated monitoring events, and passenger estimates only. No live railway API, platform assignment, or guaranteed hold is assumed. Always confirm with Indian Railways / NTES.
            </span>
          </div>
          <span className="footer-right">FOGLINE · PASSENGER PLANNER · IST</span>
        </footer>
      </div>
    </div>
  );
}
