import React from 'react';
import { TAB_ROUTES } from '../utils/portalLogic.js';

export default function HeaderNav({
  siteName,
  lang,
  theme,
  activeTab,
  navItems,
  mobileMenuOpen,
  onToggleMobileMenu,
  onSelectLang,
  onToggleTheme,
  onSelectNav,
  onNavigateOverview
}) {
  const isVi = lang === 'vi';

  return (
    <header className="site-header">
      <div className="container header-inner">
        <a
          href={TAB_ROUTES.overview}
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            onNavigateOverview();
          }}
        >
          {siteName}
        </a>

        <nav className="header-nav" aria-label={isVi ? 'Điều hướng chính' : 'Primary navigation'}>
          {navItems.map((item) => (
            <a
              key={item.key}
              href={item.href}
              className={`nav-link-item ${activeTab === item.key ? 'active' : ''}`}
              aria-current={activeTab === item.key ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onSelectNav(item.key);
              }}
            >
              {isVi ? item.vi : item.en}
            </a>
          ))}
        </nav>

        <div className="header-controls">
          <div className="lang-segmented hide-mobile-ctrl" role="group" aria-label="Toggle language">
            <button
              type="button"
              data-lang="vi"
              aria-pressed={lang === 'vi'}
              className={`lang-seg-btn ${lang === 'vi' ? 'active' : ''}`}
              onClick={() => onSelectLang('vi')}
            >
              Tiếng Việt
            </button>
            <button
              type="button"
              data-lang="en"
              aria-pressed={lang === 'en'}
              className={`lang-seg-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => onSelectLang('en')}
            >
              English
            </button>
          </div>

          <button
            type="button"
            className="theme-icon-btn hide-mobile-ctrl"
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            title={
              theme === 'dark'
                ? (isVi ? 'Chuyển sang giao diện Sáng' : 'Switch to Light')
                : (isVi ? 'Chuyển sang giao diện Tối' : 'Switch to Dark')
            }
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={isVi ? 'Mở menu điều hướng' : 'Toggle navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={onToggleMobileMenu}
          >
            {mobileMenuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div id="mobile-nav-drawer" className="mobile-nav-drawer">
          <div className="container mobile-drawer-inner">
            <div className="mobile-drawer-links">
              {navItems.map((item) => (
                <a
                  key={item.key}
                  href={item.href}
                  className={`mobile-drawer-link ${activeTab === item.key ? 'active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onSelectNav(item.key);
                  }}
                >
                  {isVi ? item.vi : item.en}
                </a>
              ))}
            </div>

            <div className="mobile-drawer-prefs">
              <button
                type="button"
                className="ctrl-pill"
                onClick={() => onSelectLang(lang === 'vi' ? 'en' : 'vi')}
              >
                {lang === 'vi' ? 'Ngôn ngữ: Tiếng Việt → EN' : 'Language: English → VI'}
              </button>
              <button
                type="button"
                className="ctrl-pill"
                onClick={onToggleTheme}
              >
                {theme === 'dark'
                  ? (isVi ? 'Giao diện: Tối → Sáng' : 'Theme: Dark → Light')
                  : (isVi ? 'Giao diện: Sáng → Tối' : 'Theme: Light → Dark')}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
