/**
 * Painel Web Administrativo — Flash Engine (Autonomous B2B Web Sales Engine)
 * Interface moderna em Dark Mode inspirada no design de alta conversão.
 */
export function renderAdminDashboardHtml(apiBaseOverride = ''): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Flash Engine — Plataforma B2B Autônoma</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg-base: #0a0d14;
      --sidebar-bg: #07090e;
      --card-bg: #101522;
      --card-inner: #151c2e;
      --border-color: rgba(255, 255, 255, 0.08);
      --border-subtle: rgba(255, 255, 255, 0.05);
      --text-main: #f3f4f6;
      --text-muted: #8b98ad;
      --cyan-accent: #00e5ff;
      --cyan-glow: rgba(0, 229, 255, 0.2);
      --blue-primary: #2563eb;
      --green-status: #10b981;
      --green-glow: rgba(16, 185, 129, 0.25);
      --amber-status: #f59e0b;
      --red-status: #ef4444;
      --purple-status: #a855f7;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      background-color: var(--bg-base);
      color: var(--text-main);
      min-height: 100vh;
      display: flex;
      overflow-x: hidden;
    }

    h1, h2, h3, h4, .brand-font {
      font-family: 'Plus Jakarta Sans', sans-serif;
      letter-spacing: -0.02em;
    }

    a { color: inherit; text-decoration: none; }
    button, input, select, textarea { font-family: inherit; }
    .hidden { display: none !important; }

    /* Login Screen */
    .login-container {
      position: fixed;
      inset: 0;
      z-index: 999;
      background: radial-gradient(circle at top, #131c31 0%, #080a0f 65%);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
    }
    .login-box {
      width: 100%;
      max-width: 420px;
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 20px;
      padding: 2.2rem;
      box-shadow: 0 25px 60px rgba(0, 0, 0, 0.6);
      text-align: center;
    }

    /* Layout: Sidebar + Main App */
    .app-layout {
      display: flex;
      width: 100vw;
      min-height: 100vh;
    }

    /* Sidebar */
    .sidebar {
      width: 260px;
      background: var(--sidebar-bg);
      border-right: 1px solid var(--border-color);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      padding: 1.5rem 1rem;
      height: 100vh;
      position: sticky;
      top: 0;
    }

    .brand-header {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0 0.5rem 1.8rem;
    }
    .brand-logo-icon {
      width: 38px;
      height: 38px;
      border-radius: 12px;
      background: linear-gradient(135deg, rgba(37, 99, 235, 0.3) 0%, rgba(0, 229, 255, 0.2) 100%);
      border: 1px solid rgba(0, 229, 255, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--cyan-accent);
      box-shadow: 0 0 16px var(--cyan-glow);
    }
    .brand-title {
      font-size: 1.18rem;
      font-weight: 800;
      color: #ffffff;
      letter-spacing: -0.01em;
    }

    .nav-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
      flex: 1;
      overflow-y: auto;
    }
    .nav-item-btn {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      width: 100%;
      padding: 0.72rem 1rem;
      border-radius: 12px;
      background: transparent;
      border: 1px solid transparent;
      color: var(--text-muted);
      font-size: 0.86rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.18s ease;
      text-align: left;
    }
    .nav-item-btn svg {
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      opacity: 0.75;
      transition: opacity 0.18s;
    }
    .nav-item-btn:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.04);
    }
    .nav-item-btn:hover svg { opacity: 1; }
    .nav-item-btn.active {
      color: #ffffff;
      background: rgba(0, 229, 255, 0.07);
      border-color: rgba(0, 229, 255, 0.45);
      box-shadow: 0 0 20px rgba(0, 229, 255, 0.12), inset 0 0 10px rgba(0, 229, 255, 0.04);
    }
    .nav-item-btn.active svg {
      color: var(--cyan-accent);
      opacity: 1;
    }

    .sidebar-footer {
      padding-top: 1rem;
      border-top: 1px solid var(--border-color);
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    .user-profile-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.4rem 0.5rem;
    }
    .user-avatar-wrap {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }
    .user-avatar-img {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: linear-gradient(135deg, #3b82f6, #06b6d4);
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 0.82rem;
      color: #fff;
    }
    .user-name-text {
      font-size: 0.84rem;
      font-weight: 600;
      color: #e2e8f0;
    }
    .logout-btn-subtle {
      background: transparent;
      border: 1px solid var(--border-color);
      color: var(--text-muted);
      border-radius: 8px;
      padding: 0.45rem;
      font-size: 0.75rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s;
    }
    .logout-btn-subtle:hover {
      background: rgba(239, 68, 68, 0.15);
      color: #fca5a5;
      border-color: rgba(239, 68, 68, 0.3);
    }

    /* Main Content Area */
    .main-viewport {
      flex: 1;
      padding: 1.8rem 2.2rem 4rem;
      overflow-y: auto;
      max-height: 100vh;
    }

    /* Top Header Bar */
    .header-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1.5rem;
      margin-bottom: 2rem;
    }
    .header-titles h1 {
      font-size: 1.65rem;
      font-weight: 800;
      color: #ffffff;
      margin-bottom: 0.25rem;
    }
    .header-titles p {
      font-size: 0.88rem;
      color: var(--text-muted);
    }

    .header-status-group {
      display: flex;
      align-items: center;
      gap: 1.5rem;
      flex-wrap: wrap;
    }

    /* Automation Switch */
    .automation-toggle-wrap {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    .automation-label-small {
      font-size: 0.72rem;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .toggle-control {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }
    .switch-ui {
      width: 44px;
      height: 24px;
      background: #1e293b;
      border-radius: 999px;
      position: relative;
      cursor: pointer;
      border: 1px solid var(--border-color);
      transition: all 0.2s ease;
    }
    .switch-ui.active {
      background: #10b981;
      box-shadow: 0 0 12px var(--green-glow);
    }
    .switch-handle {
      width: 18px;
      height: 18px;
      background: #ffffff;
      border-radius: 50%;
      position: absolute;
      top: 2px;
      left: 2px;
      transition: transform 0.2s ease;
    }
    .switch-ui.active .switch-handle {
      transform: translateX(20px);
    }
    .switch-state-text {
      font-size: 0.85rem;
      font-weight: 600;
      color: #e2e8f0;
    }

    /* Health Monitors */
    .service-health-group {
      display: flex;
      gap: 1rem;
      font-size: 0.82rem;
      color: var(--text-muted);
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      padding: 0.5rem 0.85rem;
      border-radius: 10px;
    }
    .service-indicator {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }
    .status-dot-green {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 8px rgba(16, 185, 129, 0.6);
    }
    .status-dot-amber {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #f59e0b;
      box-shadow: 0 0 8px rgba(245, 158, 11, 0.6);
    }

    .btn-mine-primary {
      display: inline-flex;
      align-items: center;
      gap: 0.55rem;
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.15);
      font-weight: 700;
      font-size: 0.88rem;
      padding: 0.65rem 1.25rem;
      border-radius: 12px;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(37, 99, 235, 0.35);
      transition: all 0.18s ease;
    }
    .btn-mine-primary:hover {
      background: linear-gradient(135deg, #3b82f6, #2563eb);
      transform: translateY(-1px);
    }

    /* KPI Row Grid */
    .kpi-row-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 1.25rem;
      margin-bottom: 2rem;
    }
    .kpi-card {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 20px;
      padding: 1.4rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.18);
    }
    .kpi-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 0.65rem;
    }
    .kpi-card-title {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--text-muted);
    }
    .kpi-badge-pill {
      font-size: 0.74rem;
      font-weight: 700;
      color: #34d399;
      background: rgba(16, 185, 129, 0.12);
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
    }
    .kpi-main-number {
      font-size: 1.95rem;
      font-weight: 800;
      color: #ffffff;
      line-height: 1.1;
      margin-bottom: 0.45rem;
    }
    .kpi-subtext-muted {
      font-size: 0.78rem;
      color: var(--text-muted);
    }
    .progress-bar-wrap {
      width: 100%;
      height: 6px;
      background: #1e293b;
      border-radius: 999px;
      overflow: hidden;
      margin-top: 0.55rem;
    }
    .progress-bar-fill {
      height: 100%;
      background: var(--cyan-accent);
      box-shadow: 0 0 10px var(--cyan-glow);
      border-radius: 999px;
    }

    /* 2 Columns: CRM Table & Live Feed */
    .dashboard-grid-columns {
      display: grid;
      grid-template-columns: 1fr;
      gap: 1.5rem;
    }
    @media (min-width: 1120px) {
      .dashboard-grid-columns {
        grid-template-columns: 1.65fr 1fr;
      }
    }

    .crm-card {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 20px;
      padding: 1.5rem;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.18);
    }
    .crm-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 1.25rem;
    }
    .crm-card-title {
      font-size: 1.15rem;
      font-weight: 700;
      color: #ffffff;
    }

    .crm-table-wrapper {
      overflow-x: auto;
    }
    .crm-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.86rem;
    }
    .crm-table th {
      padding: 0.75rem 0.85rem;
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--text-muted);
      text-transform: uppercase;
      border-bottom: 1px solid var(--border-color);
    }
    .crm-table td {
      padding: 0.85rem;
      border-bottom: 1px solid var(--border-subtle);
      color: #cbd5e1;
    }
    .crm-table tr:hover td {
      background: rgba(255, 255, 255, 0.02);
    }
    .lead-name-cell {
      font-weight: 700;
      color: #ffffff;
    }

    /* Status Badges */
    .status-badge {
      display: inline-flex;
      align-items: center;
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 700;
    }
    .badge-negociacao { background: rgba(245, 158, 11, 0.15); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.3); }
    .badge-enviado { background: rgba(59, 130, 246, 0.15); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.3); }
    .badge-fechado { background: rgba(16, 185, 129, 0.15); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.3); }
    .badge-novo { background: rgba(148, 163, 184, 0.12); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.25); }
    .badge-descartado { background: rgba(239, 68, 68, 0.12); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.25); }
    .badge-transbordo { background: rgba(168, 85, 247, 0.15); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.3); }
    .badge-ia-ativa {
      display: inline-block;
      font-size: 0.68rem;
      background: rgba(0, 229, 255, 0.12);
      color: var(--cyan-accent);
      padding: 0.15rem 0.45rem;
      border-radius: 6px;
      margin-left: 0.4rem;
      font-weight: 600;
    }

    /* Action Buttons in Table */
    .table-actions-cell {
      display: flex;
      align-items: center;
      gap: 0.45rem;
    }
    .btn-action-ghost {
      background: transparent;
      border: 1px solid var(--border-color);
      color: #e2e8f0;
      font-size: 0.78rem;
      font-weight: 600;
      padding: 0.35rem 0.75rem;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.15s;
    }
    .btn-action-ghost:hover {
      background: rgba(255, 255, 255, 0.06);
      border-color: rgba(255, 255, 255, 0.2);
    }
    .btn-action-ghost.active {
      background: rgba(0, 229, 255, 0.15);
      border-color: var(--cyan-accent);
      color: #ffffff;
      box-shadow: 0 0 10px rgba(0, 229, 255, 0.2);
    }

    /* Live Feed */
    .live-feed-card {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 20px;
      padding: 1.5rem;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.18);
      display: flex;
      flex-direction: column;
    }
    .live-feed-title {
      font-size: 1.15rem;
      font-weight: 700;
      color: #ffffff;
      margin-bottom: 1.35rem;
    }
    .live-feed-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 1.1rem;
      flex: 1;
    }
    .feed-item {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      font-size: 0.84rem;
      line-height: 1.45;
    }
    .feed-time {
      font-family: monospace;
      font-size: 0.78rem;
      color: var(--text-muted);
      flex-shrink: 0;
      padding-top: 1px;
    }
    .feed-icon { flex-shrink: 0; font-size: 0.95rem; }
    .feed-text { color: #d1d5db; }
    .feed-text strong { color: #ffffff; }

    /* Modais & Chat */
    .modal-overlay {
      position: fixed;
      inset: 0;
      z-index: 900;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1.5rem;
    }
    .modal-content-box {
      width: 100%;
      max-width: 580px;
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 20px;
      padding: 2rem;
      box-shadow: 0 25px 50px rgba(0,0,0,0.6);
      max-height: 90vh;
      overflow-y: auto;
    }

    /* Chat Drawer */
    .chat-drawer {
      position: fixed;
      top: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      max-width: 520px;
      background: var(--sidebar-bg);
      border-left: 1px solid var(--border-color);
      z-index: 950;
      display: flex;
      flex-direction: column;
      box-shadow: -15px 0 40px rgba(0,0,0,0.5);
    }
    .chat-drawer-header {
      padding: 1.25rem 1.5rem;
      border-bottom: 1px solid var(--border-color);
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .chat-messages-container {
      flex: 1;
      padding: 1.25rem;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
      background: #090c13;
    }
    .chat-bubble {
      max-width: 82%;
      padding: 0.75rem 1rem;
      border-radius: 14px;
      font-size: 0.86rem;
      line-height: 1.45;
      word-break: break-word;
    }
    .chat-bubble.outbound {
      align-self: flex-end;
      background: #14532d;
      border: 1px solid rgba(34, 197, 94, 0.35);
      color: #ecfdf5;
      border-bottom-right-radius: 2px;
    }
    .chat-bubble.inbound {
      align-self: flex-start;
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      color: #f1f5f9;
      border-bottom-left-radius: 2px;
    }
    .chat-drawer-footer {
      padding: 1rem 1.25rem;
      border-top: 1px solid var(--border-color);
      display: flex;
      gap: 0.65rem;
      background: var(--sidebar-bg);
    }
    .chat-input-text {
      flex: 1;
      background: #0d121c;
      border: 1px solid var(--border-color);
      border-radius: 10px;
      padding: 0.65rem 0.95rem;
      color: #fff;
      font-size: 0.88rem;
      outline: none;
    }
    .chat-input-text:focus { border-color: var(--cyan-accent); }

    .form-input-control {
      width: 100%;
      background: #0d121c;
      border: 1px solid var(--border-color);
      border-radius: 10px;
      padding: 0.7rem 0.95rem;
      color: #ffffff;
      font-size: 0.88rem;
      outline: none;
      margin-top: 0.35rem;
    }
    .form-input-control:focus { border-color: var(--cyan-accent); }
    .form-label {
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--text-muted);
    }

    /* Banner info */
    .info-callout {
      padding: 1.25rem;
      border-radius: 12px;
      background: rgba(0, 229, 255, 0.05);
      border: 1px solid rgba(0, 229, 255, 0.2);
      margin-bottom: 1.5rem;
    }

    /* Visual Pipeline Stepper */
    .pipeline-stepper {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1rem;
      margin-bottom: 1.75rem;
    }
    .stepper-card {
      background: linear-gradient(145deg, rgba(21, 28, 46, 0.75) 0%, rgba(16, 21, 34, 0.95) 100%);
      border: 1px solid var(--border-color);
      border-radius: 16px;
      padding: 1.15rem 1.2rem;
      display: flex;
      align-items: flex-start;
      gap: 0.9rem;
      position: relative;
      transition: all 0.2s ease;
    }
    .stepper-card:hover {
      border-color: rgba(0, 229, 255, 0.35);
      transform: translateY(-2px);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    }
    .stepper-icon-box {
      width: 42px;
      height: 42px;
      border-radius: 12px;
      background: rgba(37, 99, 235, 0.15);
      border: 1px solid rgba(0, 229, 255, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
      flex-shrink: 0;
      color: var(--cyan-accent);
    }
    .stepper-info {
      flex: 1;
    }
    .stepper-badge {
      display: inline-block;
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--cyan-accent);
      background: rgba(0, 229, 255, 0.1);
      padding: 0.15rem 0.5rem;
      border-radius: 999px;
      margin-bottom: 0.35rem;
    }
    .stepper-title {
      font-size: 0.92rem;
      font-weight: 700;
      color: #fff;
      margin-bottom: 0.25rem;
    }
    .stepper-desc {
      font-size: 0.78rem;
      color: var(--text-muted);
      line-height: 1.4;
    }

    /* Template Archetypes Grid */
    .templates-showcase-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 1rem;
      margin-top: 0.75rem;
    }
    .template-archetype-card {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 16px;
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 0.85rem;
      transition: all 0.2s ease;
      position: relative;
      overflow: hidden;
    }
    .template-archetype-card::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: var(--archetype-accent, var(--cyan-accent));
    }
    .template-archetype-card:hover {
      transform: translateY(-3px);
      border-color: rgba(255, 255, 255, 0.2);
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
    }
    .archetype-tag {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-size: 0.74rem;
      font-weight: 700;
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.06);
    }
    .archetype-title {
      font-size: 1.05rem;
      font-weight: 700;
      color: #fff;
    }
    .archetype-desc {
      font-size: 0.8rem;
      color: var(--text-muted);
      line-height: 1.4;
    }
    .btn-archetype-demo {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.4rem;
      padding: 0.55rem 0.85rem;
      border-radius: 10px;
      font-size: 0.78rem;
      font-weight: 600;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-color);
      color: #fff;
      transition: all 0.16s ease;
    }
    .btn-archetype-demo:hover {
      background: rgba(255, 255, 255, 0.12);
      border-color: var(--cyan-accent);
      color: var(--cyan-accent);
    }

    /* Pulse animation for Anti-Ban */
    .pulse-dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 10px #10b981;
      animation: pulse-ring 2s infinite;
      margin-right: 0.4rem;
    }
    @keyframes pulse-ring {
      0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
      70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
      100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
    }

    /* Preset Chips */
    .btn-preset-chip {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-color);
      color: #cbd5e1;
      border-radius: 999px;
      padding: 0.28rem 0.7rem;
      font-size: 0.75rem;
      cursor: pointer;
      transition: all 0.15s ease;
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
    }
    .btn-preset-chip:hover {
      background: rgba(0, 229, 255, 0.15);
      border-color: var(--cyan-accent);
      color: #ffffff;
      transform: translateY(-1px);
    }
  </style>
</head>
<body>

  <!-- TELA DE LOGIN / AUTENTICAÇÃO (Oculta por padrão no localhost) -->
  <div id="login-modal" class="login-container hidden">
    <div class="login-box">
      <div class="brand-logo-icon" style="margin: 0 auto 1.25rem; width: 48px; height: 48px;">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
          <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
        </svg>
      </div>
      <h2 style="font-size: 1.45rem; font-weight: 800; color: #fff; margin-bottom: 0.4rem;">Flash Engine</h2>
      <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1.5rem;">
        Insira a chave de acesso do administrador para gerenciar as 3 etapas autônomas.
      </p>
      <form id="login-form">
        <input
          id="admin-key-input"
          type="text"
          class="form-input-control"
          placeholder="Chave de Acesso (ADMIN_API_KEY)"
          value="34f297201953e2f33e1dfc6541dc362289cb212a7692a59c"
          required
          style="text-align: center; font-size: 0.82rem; padding: 0.8rem; margin-bottom: 0.6rem; letter-spacing: 0.05em;"
        />
        <p style="font-size: 0.78rem; color: var(--cyan-accent); margin-bottom: 1.1rem; opacity: 0.9;">
          ⚡ Chave local padrão pré-configurada automaticamente
        </p>
        <button type="submit" class="btn-mine-primary" style="width: 100%; justify-content: center; padding: 0.85rem; font-size: 0.95rem;">
          Acessar Plataforma
        </button>
      </form>
    </div>
  </div>

  <!-- APP VIEWPORT (Visível por padrão) -->
  <div id="main-app" class="app-layout">

    <!-- LEFT SIDEBAR -->
    <aside class="sidebar">
      <div class="brand-header">
        <div class="brand-logo-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
          </svg>
        </div>
        <span class="brand-title">Flash Engine</span>
      </div>

      <ul class="nav-list">
        <li>
          <button class="nav-item-btn active" data-tab="tab-overview">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
              <polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
            Visão Geral
          </button>
        </li>
        <li>
          <button class="nav-item-btn" data-tab="tab-stage1">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            Etapa 1: Mineração &amp; Safras
          </button>
        </li>
        <li>
          <button class="nav-item-btn" data-tab="tab-stage2">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="12 2 2 7 12 12 22 7 12 2"/>
              <polyline points="2 17 12 22 22 17"/>
              <polyline points="2 12 12 17 22 12"/>
            </svg>
            Etapa 2: Sites Demonstrativos
          </button>
        </li>
        <li>
          <button class="nav-item-btn" data-tab="tab-stage3">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="22" y1="2" x2="11" y2="13"/>
              <polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
            Etapa 3: Disparos &amp; Vendas
          </button>
        </li>
        <li>
          <button class="nav-item-btn" data-tab="tab-governance">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
            Governança da IA
          </button>
        </li>
        <li>
          <button class="nav-item-btn" data-tab="tab-sandbox">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/>
              <line x1="8" y1="21" x2="16" y2="21"/>
              <line x1="12" y1="17" x2="12" y2="21"/>
            </svg>
            Sandbox de Simulação
          </button>
        </li>
        <li>
          <button class="nav-item-btn" data-tab="tab-logs">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
            Histórico &amp; Auditoria
          </button>
        </li>
      </ul>

      <div class="sidebar-footer">
        <div class="user-profile-bar">
          <div class="user-avatar-wrap">
            <div class="user-avatar-img">W</div>
            <span class="user-name-text">Wallison (Admin)</span>
          </div>
          <button id="logout-trigger" class="logout-btn-subtle" title="Sair do painel">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </div>
    </aside>

    <!-- MAIN VIEWPORT -->
    <main class="main-viewport">

      <!-- TOP HEADER BAR -->
      <header class="header-bar">
        <div class="header-titles">
          <h1 id="page-main-title">Visão Geral do Sistema</h1>
          <p id="page-main-subtitle">Acompanhamento em tempo real da operação autônoma</p>
        </div>

        <div class="header-status-group">
          <!-- Automation Switch -->
          <div class="automation-toggle-wrap">
            <span class="automation-label-small">Status da Automação</span>
            <div class="toggle-control">
              <div id="automation-switch" class="switch-ui active">
                <div class="switch-handle"></div>
              </div>
              <span id="automation-state-label" class="switch-state-text">Ativa</span>
            </div>
          </div>

          <!-- Service Health Monitors -->
          <div class="service-health-group">
            <div class="service-indicator">
              <span>Postgres:</span> <span id="health-pg" style="font-weight:600;color:#10b981;">Online</span>
              <span id="dot-pg" class="status-dot-green"></span>
            </div>
            <div class="service-indicator">
              <span>Evolution API:</span> <span id="health-evo" style="font-weight:600;color:#10b981;">Conectado</span>
              <span id="dot-evo" class="status-dot-green"></span>
            </div>
            <div class="service-indicator">
              <span>DeepSeek-Flash:</span> <span id="health-ds" style="font-weight:600;color:#10b981;">Verificando...</span>
              <span id="dot-ds" class="status-dot-green"></span>
            </div>
          </div>

          <!-- Right Actions -->
          <div class="header-actions">
            <button id="btn-force-mine" class="btn-mine-primary">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <circle cx="11" cy="11" r="8"/>
                <line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              Forçar Mineração
            </button>
          </div>
        </div>
      </header>

      <!-- TAB 1: VISÃO GERAL -->
      <div id="tab-overview" class="tab-pane">

        <!-- 4 KPI CARDS -->
        <section class="kpi-row-grid">
          <!-- Card 1 -->
          <div class="kpi-card">
            <div class="kpi-card-head">
              <span class="kpi-card-title">Total de Leads</span>
              <span id="kpi-leads-today" class="kpi-badge-pill">0 hoje</span>
            </div>
            <div class="kpi-main-number" id="kpi-total-leads">0</div>
            <div class="kpi-subtext-muted">Empresas qualificadas na base</div>
          </div>

          <!-- Card 2 -->
          <div class="kpi-card">
            <div class="kpi-card-head">
              <span class="kpi-card-title">Fila de Disparos</span>
            </div>
            <div class="kpi-main-number" id="kpi-disparos-ratio">0 / 20</div>
            <div>
              <div class="kpi-subtext-muted" id="kpi-disparos-sub">Lote fechado do dia (anti-ban)</div>
              <div class="progress-bar-wrap">
                <div id="kpi-disparos-bar" class="progress-bar-fill" style="width: 0%;"></div>
              </div>
            </div>
          </div>

          <!-- Card 3 -->
          <div class="kpi-card">
            <div class="kpi-card-head">
              <span class="kpi-card-title">Negociações Ativas</span>
            </div>
            <div class="kpi-main-number" id="kpi-negociacoes">0</div>
            <div class="kpi-subtext-muted" id="kpi-negociacoes-sub">Leads em atendimento consultivo</div>
          </div>

          <!-- Card 4 -->
          <div class="kpi-card">
            <div class="kpi-card-head">
              <span class="kpi-card-title">Vendas Fechadas</span>
            </div>
            <div class="kpi-main-number" id="kpi-vendas-valor" style="color: #34d399;">R$ 0,00</div>
            <div class="kpi-subtext-muted" id="kpi-vendas-sub">0 conversões de R$ 297</div>
          </div>
        </section>

        <!-- 2 Columns: CRM Table & Live Feed -->
        <section class="dashboard-grid-columns">

          <!-- Left Column: CRM Funnel Table -->
          <div class="crm-card">
            <div class="crm-card-header">
              <h2 class="crm-card-title">Funil &amp; CRM de Leads</h2>
              <div style="display:flex; gap:0.5rem;">
                <input id="crm-search" type="text" class="form-input-control" placeholder="Buscar por nome ou cidade..." style="margin-top:0; width:220px; font-size:0.78rem; padding:0.4rem 0.65rem;" />
              </div>
            </div>

            <div class="crm-table-wrapper">
              <table class="crm-table">
                <thead>
                  <tr>
                    <th>Empresa</th>
                    <th>Nicho</th>
                    <th>Localização</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody id="crm-table-body">
                  <tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:2.5rem 1rem;">Nenhum lead encontrado no banco de dados.</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Right Column: Live Feed & Chat Logs -->
          <div class="live-feed-card">
            <h2 class="live-feed-title">Atividade ao Vivo &amp; Chat Logs</h2>
            <ul class="live-feed-list" id="live-feed-container">
              <li style="text-align:center;color:var(--text-muted);padding:2rem 1rem;font-size:0.84rem;">Nenhuma atividade recente registrada.</li>
            </ul>
          </div>

        </section>
      </div>

      <!-- TAB 2: ETAPA 1 (MINERAÇÃO & SAFRAS) -->
      <div id="tab-stage1" class="tab-pane hidden">
        <div class="info-callout">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; flex-wrap:wrap;">
            <div>
              <h3 style="font-size: 1.1rem; font-weight: 800; color: #fff; margin-bottom: 0.35rem; display:flex; align-items:center; gap:0.55rem;">
                <span>🎯</span> Etapa 1: Mineração Inteligente &amp; Formação de Safras
              </h3>
              <p style="font-size: 0.86rem; color: #cbd5e1; line-height: 1.5; max-width:860px;">
                Estrategista autônomo DeepSeek com quarentena (45-60 dias) para alternância de nichos e cidades do Brasil. A varredura SerpApi extrai o Google Maps com paginação contínua (start = 0, 20, 40...) até esgotar, aplica o filtro determinístico (celular DDD móvel 9 + nota Google >= 3.5), executa o pente fino IA (sem site ou só redes sociais) e enfileira em safras estritas de 20 leads diários.
              </p>
            </div>
            <div style="display:flex; gap:0.5rem; align-items:center;">
              <span class="kpi-badge-pill" style="font-size:0.75rem; padding:0.35rem 0.75rem;">Proteção Anti-Ban: 20 Leads/Dia</span>
            </div>
          </div>
        </div>

        <!-- Visual Pipeline Stepper Etapa 1 -->
        <div class="pipeline-stepper">
          <div class="stepper-card">
            <div class="stepper-icon-box">🧠</div>
            <div class="stepper-info">
              <span class="stepper-badge">Etapa 1.1 • Estrategista</span>
              <div class="stepper-title">Inteligência de Mercado</div>
              <div class="stepper-desc">DeepSeek analisa pares de nicho + cidade sem saturação com quarentena de 45-60 dias.</div>
            </div>
          </div>
          <div class="stepper-card">
            <div class="stepper-icon-box">🗺️</div>
            <div class="stepper-info">
              <span class="stepper-badge">Etapa 1.1 • SerpApi</span>
              <div class="stepper-title">Varredura Google Maps</div>
              <div class="stepper-desc">Extração completa e contínua (start = 0, 20, 40...) com geocoding até esgotar a cidade.</div>
            </div>
          </div>
          <div class="stepper-card">
            <div class="stepper-icon-box">🔍</div>
            <div class="stepper-info">
              <span class="stepper-badge">Etapa 1.2 • Pente Fino</span>
              <div class="stepper-title">Filtro Determinístico &amp; IA</div>
              <div class="stepper-desc">Validação de celular (DDD móvel 9), nota >= 3.5 e triagem de empresas sem site ou só redes.</div>
            </div>
          </div>
          <div class="stepper-card">
            <div class="stepper-icon-box">📦</div>
            <div class="stepper-info">
              <span class="stepper-badge">Etapa 1.3 • Safras</span>
              <div class="stepper-title">Lotes Fechados de 20</div>
              <div class="stepper-desc">Agrupamento estrito de 20 leads por safra diária para blindagem e aquecimento do WhatsApp.</div>
            </div>
          </div>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
          <!-- Estrategista IA -->
          <div class="crm-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.85rem;">
              <h2 class="crm-card-title">1.1 Estrategista de Mercado IA</h2>
              <span style="font-size:0.72rem; color:var(--cyan-accent); font-weight:700; background:rgba(0,229,255,0.1); padding:0.2rem 0.55rem; border-radius:999px;">
                DeepSeek Autônomo
              </span>
            </div>
            <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 1rem; line-height:1.45;">
              Solicite à IA a indicação do próximo par de Nicho + Cidade com maior potencial de conversão no Brasil respeitando o histórico de quarentena.
            </p>
            <div id="estrategista-result" style="padding: 1rem 1.15rem; border-radius: 12px; background: rgba(255,255,255,0.03); border: 1px solid var(--border-color); margin-bottom: 1.15rem; font-size: 0.86rem; min-height: 85px; display:flex; flex-direction:column; justify-content:center;">
              <em style="color:var(--text-muted);">Clique no botão abaixo para consultar a recomendação do Estrategista IA.</em>
            </div>
            <button id="btn-consultar-estrategista" class="btn-mine-primary" style="width: 100%; justify-content: center;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              Consultar Próximo Nicho + Cidade
            </button>
          </div>

          <!-- Varredura Manual ou Automática -->
          <div class="crm-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.85rem;">
              <h2 class="crm-card-title">1.1 Executar Varredura SerpApi Google Maps</h2>
              <span style="font-size:0.72rem; color:#10b981; font-weight:700; background:rgba(16,185,129,0.1); padding:0.2rem 0.55rem; border-radius:999px;">
                Google Maps API
              </span>
            </div>
            
            <!-- Quick Chips -->
            <div style="margin-bottom:0.85rem;">
              <div style="font-size:0.72rem; color:var(--text-muted); margin-bottom:0.4rem; text-transform:uppercase; font-weight:600;">Sugestões Rápidas de Nichos:</div>
              <div style="display:flex; flex-wrap:wrap; gap:0.4rem;">
                <button type="button" class="btn-preset-chip" data-nicho="barbearia" data-cidade="Campina Grande, PB">✂️ Barbearia</button>
                <button type="button" class="btn-preset-chip" data-nicho="clinica estetica" data-cidade="Londrina, PR">✨ Estética</button>
                <button type="button" class="btn-preset-chip" data-nicho="oficina mecanica" data-cidade="Maringá, PR">🚗 Oficina</button>
                <button type="button" class="btn-preset-chip" data-nicho="consultorio odontologico" data-cidade="Joinville, SC">🩺 Odonto / Clínica</button>
                <button type="button" class="btn-preset-chip" data-nicho="restaurante bistro" data-cidade="Blumenau, SC">🍽️ Bistrô</button>
              </div>
            </div>

            <form id="form-varredura-manual">
              <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.75rem; margin-bottom: 0.95rem;">
                <div>
                  <label class="form-label">Nicho / Segmento</label>
                  <input id="input-varredura-nicho" type="text" class="form-input-control" placeholder="barbearia | estetica | oficina..." required />
                </div>
                <div>
                  <label class="form-label">Cidade / Região (UF)</label>
                  <input id="input-varredura-cidade" type="text" class="form-input-control" placeholder="Campina Grande, PB" required />
                </div>
              </div>
              <button type="submit" id="btn-executar-varredura" class="btn-mine-primary" style="width: 100%; justify-content: center;">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                Iniciar Varredura SerpApi (start = 0, 20, 40...)
              </button>
            </form>
          </div>
        </div>

        <!-- Pipeline de Processamento e Lotes -->
        <div class="crm-card" style="margin-bottom: 1.5rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.85rem; flex-wrap:wrap; gap:0.75rem;">
            <div>
              <h2 class="crm-card-title">1.2 e 1.3: Pipeline de Qualificação &amp; Agendamento de Safras</h2>
              <p style="font-size:0.82rem; color:var(--text-muted); margin-top:0.2rem;">
                Execute os passos de qualificação sequencialmente para refinar a base bruta de mineração até a formação de lotes fechados:
              </p>
            </div>
            <div style="display:flex; gap:0.5rem;">
              <span class="archetype-tag" style="color:#10b981;">✓ Celular DDD 9</span>
              <span class="archetype-tag" style="color:#38bdf8;">✓ Google >= 3.5★</span>
              <span class="archetype-tag" style="color:#f59e0b;">✓ Sem Site / Redes</span>
            </div>
          </div>

          <div style="display:flex; flex-wrap:wrap; gap: 0.85rem; padding: 1rem; border-radius: 12px; background: rgba(0,0,0,0.25); border: 1px solid var(--border-subtle);">
            <button id="btn-filtro-deterministico" class="btn-action-ghost" style="padding:0.7rem 1.15rem; font-weight:700;">
              <span>1️⃣</span> 1.2 Filtro Determinístico (Celular + Nota)
            </button>
            <button id="btn-limpeza-lote" class="btn-action-ghost" style="padding:0.7rem 1.15rem; font-weight:700;">
              <span>2️⃣</span> 1.2 Pente Fino IA (Sem Site / Redes)
            </button>
            <button id="btn-agendar-lotes" class="btn-mine-primary" style="padding:0.7rem 1.25rem;">
              <span>3️⃣</span> 1.3 Agendar Lotes Fechados de 20 Leads
            </button>
          </div>
        </div>

        <!-- TABELA DE LEADS DA ETAPA 1 -->
        <div class="crm-card" style="margin-bottom: 1.5rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 1rem; flex-wrap:wrap; gap:0.75rem;">
            <div>
              <h2 class="crm-card-title" style="display:flex; align-items:center; gap:0.5rem;">
                <span>📋</span> Leads Minerados &amp; Qualificados (Etapa 1)
              </h2>
              <p style="font-size:0.82rem; color:var(--text-muted); margin-top:0.2rem;">
                Acompanhe a triagem individual de cada empresa minerada via SerpApi até a qualificação em lotes:
              </p>
            </div>

            <!-- Mini KPIs de Status da Etapa 1 -->
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <span id="badge-total-minerados" class="archetype-tag" style="color:#38bdf8;">📥 0 Minerados</span>
              <span id="badge-total-qualificados" class="archetype-tag" style="color:#10b981;">✨ 0 Qualificados</span>
              <span id="badge-total-agendados" class="archetype-tag" style="color:#a855f7;">📦 0 Agendados</span>
              <span id="badge-total-descartados" class="archetype-tag" style="color:#f87171;">🚫 0 Descartados</span>
            </div>
          </div>

          <!-- Filtros de Status e Busca de Leads -->
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 1rem; flex-wrap:wrap; gap:0.75rem;">
            <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
              <button type="button" class="btn-action-ghost stage1-filter-btn active" data-status="todos" style="font-size:0.76rem; padding:0.35rem 0.75rem;">Todos</button>
              <button type="button" class="btn-action-ghost stage1-filter-btn" data-status="minerado" style="font-size:0.76rem; padding:0.35rem 0.75rem;">📥 Minerados (Novos)</button>
              <button type="button" class="btn-action-ghost stage1-filter-btn" data-status="aprovado_qualificado" style="font-size:0.76rem; padding:0.35rem 0.75rem;">✨ Qualificados (Aptos)</button>
              <button type="button" class="btn-action-ghost stage1-filter-btn" data-status="agendado_lote" style="font-size:0.76rem; padding:0.35rem 0.75rem;">📦 Agendados em Lote</button>
              <button type="button" class="btn-action-ghost stage1-filter-btn" data-status="descartado_filtro" style="font-size:0.76rem; padding:0.35rem 0.75rem;">🚫 Descartados no Filtro</button>
            </div>

            <div style="display:flex; gap:0.5rem; align-items:center;">
              <input id="input-search-stage1-leads" type="text" class="form-input-control" placeholder="Buscar por empresa, cidade, nicho..." style="margin-top:0; width:240px; font-size:0.78rem; padding:0.4rem 0.65rem;" />
              <button id="btn-refresh-stage1-leads" class="btn-action-ghost" title="Atualizar tabela de leads" style="padding:0.4rem 0.65rem;">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
              </button>
            </div>
          </div>

          <!-- Tabela de Leads da Etapa 1 -->
          <div class="crm-table-wrapper">
            <table class="crm-table">
              <thead>
                <tr>
                  <th>Empresa</th>
                  <th>Nicho &amp; Cidade</th>
                  <th>Telefone</th>
                  <th>Nota Google</th>
                  <th>Presença Web / Site</th>
                  <th>Status na Etapa 1</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody id="table-stage1-leads-body">
                <tr><td colspan="7" style="text-align:center;padding:2.5rem;color:var(--text-muted);">Carregando leads da Etapa 1...</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Tabela de Lotes Agendados -->
        <div class="crm-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 1rem;">
            <h2 class="crm-card-title">Lotes de Safras Enfileirados (20 Leads por Dia)</h2>
            <span style="font-size:0.8rem; color:var(--text-muted);">
              Agendamentos para os próximos dias úteis
            </span>
          </div>
          <div class="crm-table-wrapper">
            <table class="crm-table">
              <thead>
                <tr>
                  <th>Código do Lote</th>
                  <th>Data Agendada</th>
                  <th>Total de Leads</th>
                  <th>Disparos Feitos</th>
                  <th>Status</th>
                  <th>Healthcheck</th>
                </tr>
              </thead>
              <tbody id="table-lotes-body">
                <tr><td colspan="6" style="text-align:center;padding:2.5rem;color:var(--text-muted);">Nenhum lote criado ainda. Realize a mineração e execute o agendador acima.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 3: ETAPA 2 (SITES DEMONSTRATIVOS) -->
      <div id="tab-stage2" class="tab-pane hidden">
        <div class="info-callout">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; flex-wrap:wrap;">
            <div>
              <h3 style="font-size: 1.1rem; font-weight: 800; color: #fff; margin-bottom: 0.35rem; display:flex; align-items:center; gap:0.55rem;">
                <span>⚡</span> Etapa 2: Geração Dinâmica de Sites Demonstrativos &amp; Healthcheck
              </h3>
              <p style="font-size: 0.86rem; color: #cbd5e1; line-height: 1.5; max-width:880px;">
                Para o lote de 20 leads agendado, a IA via DeepSeek elabora o payload JSON ultra-personalizado (headline de impacto, proposta única, sobre nós, 3 serviços com destaques, FAQ e paleta de cores hexadecimais). A engine Astro SSR renderiza o site na borda (&lt;100ms) e o healthcheck automatizado testa todos os 20 links antes de liberar para disparo.
              </p>
            </div>
            <div style="display:flex; gap:0.5rem; align-items:center;">
              <span class="kpi-badge-pill" style="font-size:0.75rem; padding:0.35rem 0.75rem;">Trava: 100% dos Links Válidos</span>
            </div>
          </div>
        </div>

        <!-- Visual Pipeline Stepper Etapa 2 -->
        <div class="pipeline-stepper">
          <div class="stepper-card">
            <div class="stepper-icon-box">⚡</div>
            <div class="stepper-info">
              <span class="stepper-badge">Etapa 2.1 • JSON IA</span>
              <div class="stepper-title">Enriquecimento Estruturado</div>
              <div class="stepper-desc">DeepSeek gera copy de alta conversão: headline magnética, sobre nós, 3 serviços, FAQ e paleta hex.</div>
            </div>
          </div>
          <div class="stepper-card">
            <div class="stepper-icon-box">🎨</div>
            <div class="stepper-info">
              <span class="stepper-badge">Etapa 2.2 • 5 Arquétipos</span>
              <div class="stepper-title">Astro SSR Mobile-First</div>
              <div class="stepper-desc">Templates customizados para Barbearia, Estética, Oficina, Clínica e Restaurante em &lt;100ms.</div>
            </div>
          </div>
          <div class="stepper-card">
            <div class="stepper-icon-box">🛡️</div>
            <div class="stepper-info">
              <span class="stepper-badge">Etapa 2.3 • Borda</span>
              <div class="stepper-title">Healthcheck dos 20 Links</div>
              <div class="stepper-desc">Validação automática HTTP 200, checagem do nome da empresa e link direto wa.me antes do envio.</div>
            </div>
          </div>
        </div>

        <!-- Galeria dos 5 Arquétipos Demonstrativos -->
        <div class="crm-card" style="margin-bottom: 1.5rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.5rem; flex-wrap:wrap; gap:0.5rem;">
            <h2 class="crm-card-title">Galeria de Demonstração dos 5 Arquétipos Industriais</h2>
            <span style="font-size:0.75rem; color:var(--cyan-accent); font-weight:700; background:rgba(0,229,255,0.1); padding:0.25rem 0.65rem; border-radius:999px;">
              ⚡ Renderizado em Astro SSR (&lt;100ms)
            </span>
          </div>
          <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 1.25rem;">
            Cada empresa minerada recebe instantaneamente o arquétipo visual correspondente ao seu segmento de atuação, adaptando títulos, serviços e fotos em alta resolução:
          </p>

          <div class="templates-showcase-grid">
            <!-- 1. Barbearia -->
            <div class="template-archetype-card" style="--archetype-accent: #d4a359;">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem;">
                  <span class="archetype-tag" style="color: #d4a359; border: 1px solid rgba(212,163,89,0.3);">✂️ Barbearia</span>
                  <span style="font-size:0.72rem; color:var(--text-muted);">Dark Industrial</span>
                </div>
                <div class="archetype-title">Barbearia &amp; Estilo Masculino</div>
                <div class="archetype-desc">Visual escuro premium, navalha clássica, serviços de barba, corte degradê e agendamento sem fila.</div>
              </div>
              <a href="http://localhost:4321/demo-barbearia" target="_blank" class="btn-archetype-demo">
                <span>Visualizar Demonstração</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              </a>
            </div>

            <!-- 2. Estética -->
            <div class="template-archetype-card" style="--archetype-accent: #ec4899;">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem;">
                  <span class="archetype-tag" style="color: #f472b6; border: 1px solid rgba(236,72,153,0.3);">✨ Estética &amp; Spa</span>
                  <span style="font-size:0.72rem; color:var(--text-muted);">Clean &amp; Elegance</span>
                </div>
                <div class="archetype-title">Clínica de Estética &amp; Beleza</div>
                <div class="archetype-desc">Design sofisticado em tons rose gold, procedimentos faciais, corporais, harmonização e spa.</div>
              </div>
              <a href="http://localhost:4321/demo-estetica" target="_blank" class="btn-archetype-demo">
                <span>Visualizar Demonstração</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              </a>
            </div>

            <!-- 3. Oficina -->
            <div class="template-archetype-card" style="--archetype-accent: #ef4444;">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem;">
                  <span class="archetype-tag" style="color: #f87171; border: 1px solid rgba(239,68,68,0.3);">🚗 Auto Detailing</span>
                  <span style="font-size:0.72rem; color:var(--text-muted);">High Performance</span>
                </div>
                <div class="archetype-title">Oficina &amp; Centro Automotivo</div>
                <div class="archetype-desc">Linhas esportivas de alta precisão, serviços de mecânica, revisão, polimento técnico e vitrificação.</div>
              </div>
              <a href="http://localhost:4321/demo-oficina" target="_blank" class="btn-archetype-demo">
                <span>Visualizar Demonstração</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              </a>
            </div>

            <!-- 4. Clínica Médica -->
            <div class="template-archetype-card" style="--archetype-accent: #06b6d4;">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem;">
                  <span class="archetype-tag" style="color: #22d3ee; border: 1px solid rgba(6,182,212,0.3);">🩺 Saúde &amp; Dental</span>
                  <span style="font-size:0.72rem; color:var(--text-muted);">Clinical Authority</span>
                </div>
                <div class="archetype-title">Consultório &amp; Clínica Médica</div>
                <div class="archetype-desc">Autoridade e confiança médica em tons azuis, corpo clínico, especialidades e triagem de consultas.</div>
              </div>
              <a href="http://localhost:4321/demo-clinica" target="_blank" class="btn-archetype-demo">
                <span>Visualizar Demonstração</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              </a>
            </div>

            <!-- 5. Restaurante -->
            <div class="template-archetype-card" style="--archetype-accent: #f97316;">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem;">
                  <span class="archetype-tag" style="color: #fb923c; border: 1px solid rgba(249,115,22,0.3);">🍽️ Gastronomia</span>
                  <span style="font-size:0.72rem; color:var(--text-muted);">Warm &amp; Gourmet</span>
                </div>
                <div class="archetype-title">Restaurante, Bistrô &amp; Delivery</div>
                <div class="archetype-desc">Atmosfera gastronômica acolhedora, cardápio digital visual em alta definição e botão de reserva.</div>
              </div>
              <a href="http://localhost:4321/demo-restaurante" target="_blank" class="btn-archetype-demo">
                <span>Visualizar Demonstração</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
              </a>
            </div>
          </div>
        </div>

        <div class="crm-card" style="margin-bottom: 1.5rem;">
          <h2 class="crm-card-title" style="margin-bottom: 1rem;">Lotes Prontos para Geração de Sites &amp; Healthcheck</h2>
          <div class="crm-table-wrapper">
            <table class="crm-table">
              <thead>
                <tr>
                  <th>Lote</th>
                  <th>Data</th>
                  <th>Leads</th>
                  <th>Status Atual</th>
                  <th>Ações de Processamento</th>
                </tr>
              </thead>
              <tbody id="stage2-lotes-body">
                <tr><td colspan="5" style="text-align:center;padding:2.5rem;color:var(--text-muted);">Nenhum lote pendente de processamento.</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div id="healthcheck-results-box" class="crm-card hidden">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.75rem;">
            <h2 class="crm-card-title">Relatório de Healthcheck dos 20 Links na Borda</h2>
            <span style="font-size:0.75rem; color:#10b981; font-weight:700;">Auditoria HTTP 200 &amp; Validação wa.me</span>
          </div>
          <div id="healthcheck-summary-text" style="font-size: 0.86rem; color: #cbd5e1; margin-bottom: 1rem; background:rgba(255,255,255,0.03); padding:0.85rem; border-radius:10px; border:1px solid var(--border-color);"></div>
          <div class="crm-table-wrapper">
            <table class="crm-table">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>URL</th>
                  <th>Status HTTP</th>
                  <th>Nome Renderizado</th>
                  <th>WhatsApp Válido</th>
                  <th>Resultado</th>
                </tr>
              </thead>
              <tbody id="healthcheck-table-body"></tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 4: ETAPA 3 (DISPAROS & VENDAS) -->
      <div id="tab-stage3" class="tab-pane hidden">
        <div class="info-callout">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; flex-wrap:wrap;">
            <div>
              <h3 style="font-size: 1.1rem; font-weight: 800; color: #fff; margin-bottom: 0.35rem; display:flex; align-items:center; gap:0.55rem;">
                <span>📬</span> Etapa 3: Abordagem Consultiva, Negociação RAG &amp; Fechamento Pix
              </h3>
              <p style="font-size: 0.86rem; color: #cbd5e1; line-height: 1.5; max-width:880px;">
                Disparos automatizados estritamente dentro da janela comercial (09h às 18h) com jitter aleatório entre 12 e 22 minutos por envio e simulação de presença humana (composing de 3-5s). Respostas do lead agrupadas com debounce de 7 a 10s, RAG na matriz de objeções via pgvector (Xenova 384d), 1 único follow-up leve após 24h e conferência multimodal de comprovante Pix de R$ 297.
              </p>
            </div>
            <div style="display:flex; gap:0.5rem; align-items:center;">
              <span class="kpi-badge-pill" style="font-size:0.75rem; padding:0.35rem 0.75rem;">Ticket: R$ 297 à vista</span>
            </div>
          </div>
        </div>

        <!-- Visual Pipeline Stepper Etapa 3 -->
        <div class="pipeline-stepper">
          <div class="stepper-card">
            <div class="stepper-icon-box">📬</div>
            <div class="stepper-info">
              <span class="stepper-badge">Etapa 3.1 • Anti-Ban</span>
              <div class="stepper-title">Disparo 09h às 18h</div>
              <div class="stepper-desc">Janela comercial com jitter aleatório de 12 a 22 min e cota estrita de 20 disparos diários.</div>
            </div>
          </div>
          <div class="stepper-card">
            <div class="stepper-icon-box">⏳</div>
            <div class="stepper-info">
              <span class="stepper-badge">Etapa 3.2 • Humanização</span>
              <div class="stepper-title">Debounce &amp; Composing</div>
              <div class="stepper-desc">Presença 'digitando...' (3-5s) e agrupador de respostas do lead com debounce de 7 a 10s.</div>
            </div>
          </div>
          <div class="stepper-card">
            <div class="stepper-icon-box">🎯</div>
            <div class="stepper-info">
              <span class="stepper-badge">Etapa 3.3 • RAG 384d</span>
              <div class="stepper-title">Negociação Consultiva</div>
              <div class="stepper-desc">Busca semântica no pgvector. Foco no valor do site demonstrativo sem quebra de preço.</div>
            </div>
          </div>
          <div class="stepper-card">
            <div class="stepper-icon-box">💰</div>
            <div class="stepper-info">
              <span class="stepper-badge">Etapa 3.4 • Fechamento</span>
              <div class="stepper-title">Pix R$ 297 &amp; Transbordo</div>
              <div class="stepper-desc">Chave Pix dinâmica, validação multimodal de comprovante e alerta para transbordo humano.</div>
            </div>
          </div>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; margin-bottom: 1.5rem;">
          <!-- Lote de Hoje -->
          <div class="crm-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.75rem;">
              <h2 class="crm-card-title">Fila Ativa de Hoje (Lote do Dia)</h2>
              <span class="kpi-badge-pill">Meta: 20 Envios</span>
            </div>
            <div id="stage3-lote-info" style="font-size: 0.86rem; color: #cbd5e1; margin-bottom: 1.25rem; background:rgba(255,255,255,0.03); padding:0.85rem; border-radius:10px; border:1px solid var(--border-color);">
              Carregando lote do dia...
            </div>
            <div style="display:flex; gap:0.65rem; flex-wrap:wrap;">
              <button id="btn-disparar-proximo" class="btn-mine-primary">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                Disparar Próximo Lead Agora
              </button>
              <button id="btn-followup-manual" class="btn-action-ghost">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                Executar Follow-up 24h
              </button>
            </div>
          </div>

          <!-- Blindagem Anti-Ban ao Vivo -->
          <div class="crm-card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 0.75rem;">
              <h2 class="crm-card-title">Blindagem &amp; Proteção de Chip WhatsApp</h2>
              <span style="display:inline-flex; align-items:center; font-size:0.75rem; color:#10b981; font-weight:700;">
                <span class="pulse-dot"></span> Monitor Ativo
              </span>
            </div>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.75rem; margin-top:0.5rem;">
              <div style="background:rgba(255,255,255,0.02); border:1px solid var(--border-subtle); border-radius:10px; padding:0.7rem 0.85rem;">
                <div style="font-size:0.72rem; color:var(--text-muted); text-transform:uppercase;">Janela de Horário</div>
                <div style="font-size:0.88rem; font-weight:700; color:#fff; margin-top:0.2rem;">09:00 às 18:00 (DF)</div>
                <div style="font-size:0.72rem; color:#10b981; margin-top:0.15rem;">✓ Fora de horário dorme</div>
              </div>
              <div style="background:rgba(255,255,255,0.02); border:1px solid var(--border-subtle); border-radius:10px; padding:0.7rem 0.85rem;">
                <div style="font-size:0.72rem; color:var(--text-muted); text-transform:uppercase;">Jitter Aleatório</div>
                <div style="font-size:0.88rem; font-weight:700; color:#fff; margin-top:0.2rem;">12 a 22 minutos</div>
                <div style="font-size:0.72rem; color:#10b981; margin-top:0.15rem;">✓ Imprevisibilidade total</div>
              </div>
              <div style="background:rgba(255,255,255,0.02); border:1px solid var(--border-subtle); border-radius:10px; padding:0.7rem 0.85rem;">
                <div style="font-size:0.72rem; color:var(--text-muted); text-transform:uppercase;">Presença Humana</div>
                <div style="font-size:0.88rem; font-weight:700; color:#fff; margin-top:0.2rem;">Composing 3-5s</div>
                <div style="font-size:0.72rem; color:#10b981; margin-top:0.15rem;">✓ Simula digitação real</div>
              </div>
              <div style="background:rgba(255,255,255,0.02); border:1px solid var(--border-subtle); border-radius:10px; padding:0.7rem 0.85rem;">
                <div style="font-size:0.72rem; color:var(--text-muted); text-transform:uppercase;">Cota Diária</div>
                <div style="font-size:0.88rem; font-weight:700; color:#fff; margin-top:0.2rem;">Máx 20 envios</div>
                <div style="font-size:0.72rem; color:#10b981; margin-top:0.15rem;">✓ Chip sempre aquecido</div>
              </div>
            </div>
          </div>
        </div>

        <div class="crm-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 1rem;">
            <h2 class="crm-card-title">Leads do Lote de Hoje</h2>
            <span style="font-size:0.8rem; color:var(--text-muted);">Acompanhamento da abordagem e conversão</span>
          </div>
          <div class="crm-table-wrapper">
            <table class="crm-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>Nicho</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody id="stage3-leads-table">
                <tr><td colspan="5" style="text-align:center;padding:2.5rem;color:var(--text-muted);">Nenhum lead na fila de hoje.</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 5: GOVERNANÇA DA IA -->
      <div id="tab-governance" class="tab-pane hidden">
        <div class="info-callout">
          <h3 style="font-size: 1.05rem; font-weight: 800; color: #fff; margin-bottom: 0.35rem;">Módulo de Governança e Configurações Rígidas da IA</h3>
          <p style="font-size: 0.86rem; color: #cbd5e1; line-height: 1.5;">
            Todas as regras comerciais, travas negativas, gatilhos de transbordo e a Matriz de Objeções são persistidas no PostgreSQL e consultadas em tempo real pela IA.
          </p>
        </div>

        <!-- Formulário de Parâmetros Comerciais Rígidos -->
        <div class="crm-card" style="margin-bottom: 1.5rem;">
          <h2 class="crm-card-title" style="margin-bottom: 1rem;">1. Parâmetros Comerciais Rígidos &amp; Pix</h2>
          <form id="governance-form" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem;">
            <div>
              <label class="form-label">Nome do Atendente IA</label>
              <input id="gov-nome-atendente" type="text" class="form-input-control" required />
            </div>
            <div>
              <label class="form-label">Nome da Marca</label>
              <input id="gov-nome-marca" type="text" class="form-input-control" required />
            </div>
            <div>
              <label class="form-label">Preço Cheio do Site (R$)</label>
              <input id="gov-preco-cheio" type="number" step="0.01" class="form-input-control" required />
            </div>
            <div>
              <label class="form-label">Renovação Anual Opcional (R$)</label>
              <input id="gov-renovacao" type="number" step="0.01" class="form-input-control" required />
            </div>
            <div>
              <label class="form-label">Prazo de Entrega</label>
              <input id="gov-prazo" type="text" class="form-input-control" required />
            </div>
            <div>
              <label class="form-label">Chave Pix</label>
              <input id="gov-pix-chave" type="text" class="form-input-control" required />
            </div>
            <div>
              <label class="form-label">Titular Pix</label>
              <input id="gov-pix-titular" type="text" class="form-input-control" required />
            </div>
            <div>
              <label class="form-label">Instituição Bancária</label>
              <input id="gov-pix-banco" type="text" class="form-input-control" required />
            </div>
            <div style="grid-column: 1 / -1;">
              <label class="form-label">Regra Máxima de Flexibilidade</label>
              <textarea id="gov-regra-flex" class="form-input-control" rows="2" required></textarea>
            </div>
            <div style="grid-column: 1 / -1;">
              <label class="form-label">Gatilhos de Transbordo Humano (separados por vírgula)</label>
              <input id="gov-transbordo" type="text" class="form-input-control" required />
            </div>
            <div style="grid-column: 1 / -1; display:flex; justify-content:flex-end;">
              <button type="submit" class="btn-mine-primary" style="padding:0.75rem 1.5rem;">
                Salvar Parâmetros de Governança
              </button>
            </div>
          </form>
        </div>

        <!-- Matriz de Objeções (CRUD + Re-vetorização) -->
        <div class="crm-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 1.25rem;">
            <h2 class="crm-card-title">2. Matriz de Objeções &amp; Diretrizes (pgvector 384d)</h2>
            <div style="display:flex; gap:0.65rem;">
              <button id="btn-revectorize" class="btn-action-ghost">
                Re-vetorizar Tudo (pgvector)
              </button>
              <button id="btn-nova-objecao" class="btn-mine-primary">
                + Nova Objeção
              </button>
            </div>
          </div>

          <div class="crm-table-wrapper">
            <table class="crm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Categoria</th>
                  <th>Objeção / Gatilho</th>
                  <th>Diretriz de Resposta</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody id="table-objecoes-body"></tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 6: SANDBOX DE SIMULAÇÃO -->
      <div id="tab-sandbox" class="tab-pane hidden">
        <div class="info-callout">
          <h3 style="font-size: 1.05rem; font-weight: 800; color: #fff; margin-bottom: 0.35rem;">Sandbox de Simulação Interativa</h3>
          <p style="font-size: 0.86rem; color: #cbd5e1; line-height: 1.5;">
            Teste o comportamento da IA, a recuperação da Matriz de Objeções (RAG) e os gatilhos de transbordo em um ambiente seguro sem enviar nenhuma mensagem ao WhatsApp.
          </p>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 1.5rem;">
          <!-- Chat Sandbox -->
          <div class="crm-card" style="display:flex; flex-direction:column; height: 580px;">
            <h2 class="crm-card-title" style="margin-bottom: 0.75rem;">Simulador de Conversa</h2>
            <div id="sandbox-chat-box" class="chat-messages-container" style="flex:1; border-radius:12px; margin-bottom: 0.75rem;">
              <div style="text-align:center; color:var(--text-muted); font-size:0.84rem; padding:1.5rem;">
                Envie uma mensagem simulando o cliente para testar o atendimento da IA e a busca RAG.
              </div>
            </div>
            <form id="sandbox-form" style="display:flex; gap:0.5rem;">
              <input id="sandbox-input" type="text" class="chat-input-text" placeholder="Digite uma objeção ou pergunta de cliente..." required />
              <button type="submit" class="btn-mine-primary">Enviar</button>
            </form>
          </div>

          <!-- Painel de Inspeção do RAG e Transbordo -->
          <div class="crm-card" style="overflow-y:auto; max-height: 580px;">
            <h2 class="crm-card-title" style="margin-bottom: 0.75rem;">Inspeção em Tempo Real (RAG + Governança)</h2>
            <div id="sandbox-inspection-result">
              <p style="color:var(--text-muted); font-size:0.86rem;">
                Envie uma mensagem no chat ao lado para ver os trechos recuperados da Matriz de Objeções via pgvector, o cálculo de similaridade e a validação de transbordo.
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- TAB 7: HISTÓRICO & AUDITORIA -->
      <div id="tab-logs" class="tab-pane hidden">
        <div class="crm-card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 1.25rem;">
            <h2 class="crm-card-title">Histórico de Auditoria &amp; Logs Operacionais</h2>
            <select id="select-log-etapa" class="form-input-control" style="width: 200px; margin-top:0;">
              <option value="todas">Todas as Etapas</option>
              <option value="etapa_1">Etapa 1: Mineração</option>
              <option value="etapa_2">Etapa 2: Sites</option>
              <option value="etapa_3">Etapa 3: Disparos</option>
              <option value="governanca">Governança da IA</option>
              <option value="sistema">Sistema</option>
            </select>
          </div>
          <div class="crm-table-wrapper">
            <table class="crm-table">
              <thead>
                <tr>
                  <th>Data/Hora</th>
                  <th>Etapa</th>
                  <th>Tipo</th>
                  <th>Mensagem</th>
                </tr>
              </thead>
              <tbody id="table-logs-body"></tbody>
            </table>
          </div>
        </div>
      </div>

    </main>
  </div>

  <!-- MODAL: NOVA OBJEÇÃO -->
  <div id="modal-objecao" class="modal-overlay hidden">
    <div class="modal-content-box">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 1.25rem;">
        <h2 style="font-size: 1.25rem; font-weight: 800; color: #fff;">Cadastrar Objeção no RAG</h2>
        <button id="modal-objecao-close" class="btn-action-ghost" style="padding: 0.25rem 0.6rem;">✕</button>
      </div>
      <form id="form-salvar-objecao" style="display:flex; flex-direction:column; gap:1rem;">
        <input type="hidden" id="objecao-id" />
        <div>
          <label class="form-label">Categoria</label>
          <input id="objecao-categoria" type="text" class="form-input-control" placeholder="Ex: preco, confianca, linktree, sem_tempo" required />
        </div>
        <div>
          <label class="form-label">Gatilho / O que o cliente diz</label>
          <input id="objecao-gatilho" type="text" class="form-input-control" placeholder="Ex: achei muito caro / não tenho dinheiro" required />
        </div>
        <div>
          <label class="form-label">Diretriz de Resposta para a IA</label>
          <textarea id="objecao-diretriz" class="form-input-control" rows="3" placeholder="Ex: Defender os R$ 297 explicando que inclui domínio próprio e hospedagem sem mensalidade..." required></textarea>
        </div>
        <button type="submit" class="btn-mine-primary" style="justify-content:center; padding:0.8rem; margin-top:0.5rem;">
          Salvar e Vetorizar no pgvector
        </button>
      </form>
    </div>
  </div>

  <!-- CHAT DRAWER (ASSUMIR / HISTÓRICO) -->
  <div id="chat-drawer" class="chat-drawer hidden">
    <div class="chat-drawer-header">
      <div>
        <h3 id="chat-lead-name" style="font-size: 1.05rem; font-weight: 700; color: #fff;">Lead</h3>
        <p id="chat-lead-meta" style="font-size: 0.76rem; color: var(--text-muted);"></p>
      </div>
      <button id="chat-drawer-close" class="btn-action-ghost" style="padding: 0.3rem 0.65rem;">Fechar</button>
    </div>
    <div id="chat-messages-box" class="chat-messages-container"></div>
    <form id="chat-form" class="chat-drawer-footer">
      <input id="chat-text-input" type="text" class="chat-input-text" placeholder="Digitar mensagem manual pelo WhatsApp..." required />
      <button type="submit" class="btn-mine-primary">Enviar</button>
    </form>
  </div>

  <div id="toast-message" style="position:fixed; bottom:1.5rem; right:1.5rem; z-index:9999; background:#0284c7; color:#fff; padding:0.75rem 1.25rem; border-radius:10px; font-weight:600; font-size:0.86rem; box-shadow:0 10px 25px rgba(0,0,0,0.4);" class="hidden"></div>

  <script>
    const API_BASE = '${apiBaseOverride}';
    const STORAGE_KEY = 'flash_admin_token';
    const DEFAULT_ADMIN_KEY = '34f297201953e2f33e1dfc6541dc362289cb212a7692a59c';
    let currentAdminKey = localStorage.getItem(STORAGE_KEY) || DEFAULT_ADMIN_KEY;
    let previewBaseDomain = 'preview.siteflash.pro';
    let currentOpenLeadId = null;
    let sandboxHistory = [];

    const $ = (id) => document.getElementById(id);

    function showToast(msg) {
      const t = $('toast-message');
      t.textContent = msg;
      t.classList.remove('hidden');
      setTimeout(() => t.classList.add('hidden'), 3500);
    }

    async function apiRequest(path, opts = {}) {
      const headers = Object.assign({ 'x-api-key': currentAdminKey }, opts.headers || {});
      const method = (opts.method || 'GET').toUpperCase();
      if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
        if (!headers['Content-Type']) {
          headers['Content-Type'] = 'application/json';
        }
        if (!opts.body) {
          opts.body = '{}';
        }
      }
      const res = await fetch(API_BASE + path, Object.assign({}, opts, { headers }));
      if (res.status === 401) {
        localStorage.removeItem(STORAGE_KEY);
        $('main-app').classList.add('hidden');
        $('login-modal').classList.remove('hidden');
        throw new Error('Chave de acesso inválida.');
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || ('Erro HTTP ' + res.status));
      }
      return json;
    }

    function formatCurrency(val) {
      return (Number(val) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    function renderStatusPill(status) {
      switch (status) {
        case 'em_negociacao':
          return '<span class="status-badge badge-negociacao">Em Negociação</span><span class="badge-ia-ativa">IA Ativa</span>';
        case 'enviado':
          return '<span class="status-badge badge-enviado">Enviado</span>';
        case 'fechado':
          return '<span class="status-badge badge-fechado">Fechado (Pix Recebido)</span>';
        case 'minerado':
          return '<span class="status-badge badge-novo">Minerado</span>';
        case 'aprovado_qualificado':
          return '<span class="status-badge badge-enviado">Qualificado</span>';
        case 'agendado_lote':
          return '<span class="status-badge badge-negociacao">Agendado em Lote</span>';
        case 'site_gerado':
          return '<span class="status-badge badge-negociacao">Site Gerado</span>';
        case 'pronto_para_disparo':
          return '<span class="status-badge badge-enviado">Pronto p/ Disparo</span>';
        case 'followup_enviado':
          return '<span class="status-badge badge-negociacao">Follow-up Enviado</span>';
        case 'transbordo_humano':
          return '<span class="status-badge badge-transbordo">Transbordo Humano</span>';
        case 'descartado_filtro':
        case 'descartado':
          return '<span class="status-badge badge-descartado">Descartado</span>';
        default:
          return '<span class="status-badge badge-novo">' + (status || 'Novo') + '</span>';
      }
    }

    // Inicialização da interface
    async function init() {
      if (!currentAdminKey) {
        currentAdminKey = DEFAULT_ADMIN_KEY;
      }
      localStorage.setItem(STORAGE_KEY, currentAdminKey);
      if ($('admin-key-input')) {
        $('admin-key-input').value = currentAdminKey;
      }

      // Exibe a plataforma imediatamente no ambiente local
      $('login-modal').classList.add('hidden');
      $('main-app').classList.remove('hidden');

      try {
        await refreshOverview();
      } catch (err) {
        console.warn('Aviso ao carregar visão geral:', err);
      }
    }

    // Navegação por abas
    document.querySelectorAll('.nav-item-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-item-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach((p) => p.classList.add('hidden'));

        btn.classList.add('active');
        const targetTab = btn.getAttribute('data-tab');
        const pane = $(targetTab);
        if (pane) pane.classList.remove('hidden');

        // Atualiza títulos do header
        if (targetTab === 'tab-overview') {
          $('page-main-title').textContent = 'Visão Geral do Sistema';
          $('page-main-subtitle').textContent = 'Acompanhamento em tempo real da operação autônoma';
          refreshOverview();
        } else if (targetTab === 'tab-stage1') {
          $('page-main-title').textContent = 'Etapa 1: Mineração & Safras';
          $('page-main-subtitle').textContent = 'Inteligência de Mercado, SerpApi e Agendamento em Lotes de 20';
          loadStage1();
        } else if (targetTab === 'tab-stage2') {
          $('page-main-title').textContent = 'Etapa 2: Sites Demonstrativos';
          $('page-main-subtitle').textContent = 'Geração de JSON IA, Ativos Visuais e Healthcheck dos 20 Links';
          loadStage2();
        } else if (targetTab === 'tab-stage3') {
          $('page-main-title').textContent = 'Etapa 3: Disparos & Vendas';
          $('page-main-subtitle').textContent = 'Disparo Anti-Ban com Jitter, Atendimento Consultivo e Fechamento Pix';
          loadStage3();
        } else if (targetTab === 'tab-governance') {
          $('page-main-title').textContent = 'Módulo de Governança da IA';
          $('page-main-subtitle').textContent = 'Parâmetros Rígidos, Travas Negativas e Matriz de Objeções';
          loadGovernance();
        } else if (targetTab === 'tab-sandbox') {
          $('page-main-title').textContent = 'Sandbox de Simulação';
          $('page-main-subtitle').textContent = 'Teste e valide respostas da IA e RAG local em tempo real';
        } else if (targetTab === 'tab-logs') {
          $('page-main-title').textContent = 'Histórico & Auditoria';
          $('page-main-subtitle').textContent = 'Logs centrais de auditoria de todas as etapas';
          loadLogs();
        }
      });
    });

    // Login
    $('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      currentAdminKey = $('admin-key-input').value.trim() || DEFAULT_ADMIN_KEY;
      localStorage.setItem(STORAGE_KEY, currentAdminKey);
      try {
        await refreshOverview();
        $('login-modal').classList.add('hidden');
        $('main-app').classList.remove('hidden');
        showToast('Acesso concedido com sucesso!');
      } catch (err) {
        alert('Falha na autenticação: ' + (err.message || 'Chave inválida'));
      }
    });

    $('logout-trigger').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    });

    // Toggle de Automação
    $('automation-switch').addEventListener('click', async () => {
      const sw = $('automation-switch');
      const newState = !sw.classList.contains('active');
      const res = await apiRequest('/api/system/toggle-automation', {
        method: 'POST',
        body: JSON.stringify({ active: newState }),
      });
      if (res.active) {
        sw.classList.add('active');
        $('automation-state-label').textContent = 'Ativa';
      } else {
        sw.classList.remove('active');
        $('automation-state-label').textContent = 'Pausada';
      }
    });

    // Visão Geral: Carrega KPIs, CRM e Logs
    async function refreshOverview() {
      try {
        const [kpis, health] = await Promise.all([
          apiRequest('/api/kpis'),
          apiRequest('/api/system/health'),
        ]);

        $('kpi-total-leads').textContent = (kpis.total_leads || 0).toLocaleString('pt-BR');
        $('kpi-leads-today').textContent = '+' + (kpis.leads_hoje || 0) + ' hoje';
        $('kpi-disparos-ratio').textContent = (kpis.disparos_hoje || 0) + ' / ' + (kpis.limite_diario || 20);
        const pct = Math.min(Math.round(((kpis.disparos_hoje || 0) / (kpis.limite_diario || 20)) * 100), 100);
        $('kpi-disparos-bar').style.width = pct + '%';
        $('kpi-negociacoes').textContent = kpis.negociacoes_ativas || 0;
        $('kpi-vendas-valor').textContent = formatCurrency(kpis.faturamento_total || 0);
        $('kpi-vendas-sub').textContent = (kpis.total_fechados || 0) + ' conversões de R$ ' + (kpis.preco_unitario || 297);
        if (kpis.preview_domain) previewBaseDomain = kpis.preview_domain;

        // Status monitors
        $('health-pg').textContent = health.postgres === 'online' ? 'Online' : 'Offline';
        $('health-evo').textContent = health.evolution === 'open' ? 'Conectado' : health.evolution;
        $('health-ds').textContent = health.deepseek === 'operacional' ? 'Operacional' : 'Sem Chave';

        await Promise.all([loadCrmLeads(), loadLiveFeed()]);
      } catch (err) {
        console.error('Falha ao atualizar visão geral:', err);
      }
    }

    async function loadCrmLeads() {
      const search = $('crm-search').value.trim();
      const url = search ? '/api/leads?search=' + encodeURIComponent(search) : '/api/leads';
      const leads = await apiRequest(url);
      const tbody = $('crm-table-body');

      if (!leads || leads.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:2.5rem 1rem;">Nenhum lead encontrado no banco de dados.</td></tr>';
        return;
      }

      tbody.innerHTML = leads.slice(0, 50).map((l) => {
        const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const demoUrl = isLocal
          ? 'http://localhost:4321/' + encodeURIComponent(l.slug)
          : 'https://' + previewBaseDomain.replace('http://', '').replace('https://', '') + '/' + encodeURIComponent(l.slug);
        const actionLabel = l.status === 'em_negociacao' || l.status === 'enviado' ? '💬 Assumir' : 'Chat';

        return \`<tr>
          <td class="lead-name-cell">\${escapeHtml(l.nome_limpo || l.nome)}</td>
          <td>\${capitalize(escapeHtml(l.niche || 'Geral'))}</td>
          <td>\${escapeHtml(l.cidade || 'Local')}</td>
          <td>\${renderStatusPill(l.status)}</td>
          <td>
            <div class="table-actions-cell">
              <a href="\${demoUrl}" target="_blank" class="btn-action-ghost">Ver Demo</a>
              <button class="btn-action-ghost open-chat-trigger" data-id="\${l.id}">\${actionLabel}</button>
            </div>
          </td>
        </tr>\`;
      }).join('');

      tbody.querySelectorAll('.open-chat-trigger').forEach((btn) => {
        btn.addEventListener('click', () => openChatDrawer(btn.getAttribute('data-id')));
      });
    }

    $('crm-search').addEventListener('input', () => {
      loadCrmLeads();
    });

    async function loadLiveFeed() {
      const container = $('live-feed-container');
      const logs = await apiRequest('/api/logs');

      if (!logs || logs.length === 0) {
        container.innerHTML = '<li style="text-align:center;color:var(--text-muted);padding:2rem 1rem;font-size:0.84rem;">Nenhuma atividade recente registrada.</li>';
        return;
      }

      container.innerHTML = logs.slice(0, 8).map((log) => {
        const time = new Date(log.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        let icon = '🔹';
        if (log.tipo.includes('pix') || log.tipo.includes('fechad')) icon = '💰';
        else if (log.tipo.includes('outreach') || log.tipo.includes('disparo')) icon = '📬';
        else if (log.tipo.includes('transbordo')) icon = '⚠️';
        else if (log.tipo.includes('varredura') || log.tipo.includes('miner')) icon = '🔍';
        else if (log.tipo.includes('healthcheck')) icon = '🩺';

        return \`<li class="feed-item">
          <span class="feed-time">\${time}</span>
          <span class="feed-icon">\${icon}</span>
          <span class="feed-text">\${escapeHtml(log.mensagem)}</span>
        </li>\`;
      }).join('');
    }

    // ETAPA 1: Mineração e Safras
    let stage1CurrentFilter = 'todos';

    async function loadStage1() {
      await Promise.all([loadStage1Lotes(), loadStage1Leads()]);
    }

    async function loadStage1Lotes() {
      const lotes = await apiRequest('/api/stage1/lotes');
      const tbody = $('table-lotes-body');
      if (!tbody) return;
      if (!lotes || lotes.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:2rem;">Nenhum lote agendado ainda. Execute o agendador após minerar e qualificar leads.</td></tr>';
        return;
      }

      tbody.innerHTML = lotes.map((lote) => \`
        <tr>
          <td style="font-weight:700; color:#fff;">\${escapeHtml(lote.codigo)}</td>
          <td>\${lote.data_agendada}</td>
          <td>\${lote.total_leads} leads</td>
          <td>\${lote.disparos_concluidos} / \${lote.total_leads}</td>
          <td><span class="status-badge badge-negociacao">\${lote.status}</span></td>
          <td>\${lote.healthcheck_ok ? '<span style="color:#10b981;font-weight:700;">✓ 100% Válido</span>' : '<span style="color:#f59e0b;">Pendente</span>'}</td>
        </tr>
      \`).join('');
    }

    async function loadStage1Leads() {
      const search = ($('input-search-stage1-leads') ? $('input-search-stage1-leads').value.trim() : '');
      let url = '/api/stage1/leads?';
      if (stage1CurrentFilter && stage1CurrentFilter !== 'todos') {
        url += 'status=' + encodeURIComponent(stage1CurrentFilter) + '&';
      }
      if (search) {
        url += 'search=' + encodeURIComponent(search) + '&';
      }

      const res = await apiRequest(url).catch(() => ({ counts: {}, leads: [] }));
      const counts = res.counts || {};
      const leads = res.leads || [];

      // Atualiza mini KPIs
      if ($('badge-total-minerados')) $('badge-total-minerados').textContent = '📥 ' + (counts.minerado || 0) + ' Minerados';
      if ($('badge-total-qualificados')) $('badge-total-qualificados').textContent = '✨ ' + (counts.aprovado_qualificado || 0) + ' Qualificados';
      if ($('badge-total-agendados')) $('badge-total-agendados').textContent = '📦 ' + ((counts.agendado_lote || 0) + (counts.site_gerado || 0)) + ' Agendados';
      if ($('badge-total-descartados')) $('badge-total-descartados').textContent = '🚫 ' + (counts.descartado_filtro || 0) + ' Descartados';

      const tbody = $('table-stage1-leads-body');
      if (!tbody) return;

      if (leads.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:2.5rem;color:var(--text-muted);">Nenhum lead encontrado com o filtro selecionado.</td></tr>';
        return;
      }

      tbody.innerHTML = leads.slice(0, 100).map((l) => {
        let webBadge = '<span class="status-badge badge-descartado" style="font-size:0.7rem;">Sem Site</span>';
        if (l.tipo_presenca_web === 'rede_social') {
          webBadge = '<span class="status-badge badge-negociacao" style="font-size:0.7rem;">Instagram / Redes</span>';
        } else if (l.tipo_presenca_web === 'agregador') {
          webBadge = '<span class="status-badge badge-negociacao" style="font-size:0.7rem;">Linktree / Catálogo</span>';
        } else if (l.tipo_presenca_web === 'site_proprio' || l.website_raw) {
          const rawUrl = l.website_raw ? escapeHtml(l.website_raw.replace('http://', '').replace('https://', '').slice(0, 24)) : 'Site Próprio';
          webBadge = '<span class="status-badge badge-enviado" style="font-size:0.7rem;">' + rawUrl + '</span>';
        }

        const ratingText = l.rating
          ? '⭐ ' + Number(l.rating).toFixed(1) + ' (' + (l.total_avaliacoes || 0) + ')'
          : '<span style="color:var(--text-muted);font-size:0.76rem;">Sem avaliações</span>';

        return \`<tr>
          <td class="lead-name-cell">
            \${escapeHtml(l.nome_limpo || l.nome)}
            \${l.sub_nicho ? '<div style="font-size:0.72rem;color:var(--text-muted);font-weight:400;">' + escapeHtml(l.sub_nicho) + '</div>' : ''}
          </td>
          <td>
            <div>\${capitalize(escapeHtml(l.niche || 'Geral'))}</div>
            <div style="font-size:0.72rem;color:var(--text-muted);">\${escapeHtml(l.cidade || 'Local')}</div>
          </td>
          <td style="font-family:monospace;font-size:0.82rem;">\${escapeHtml(l.telefone || '-')}</td>
          <td>\${ratingText}</td>
          <td>\${webBadge}</td>
          <td>\${renderStatusPill(l.status)}</td>
          <td>
            <div class="table-actions-cell">
              <button class="btn-action-ghost open-chat-trigger" data-id="\${l.id}">Detalhes</button>
            </div>
          </td>
        </tr>\`;
      }).join('');

      tbody.querySelectorAll('.open-chat-trigger').forEach((btn) => {
        btn.addEventListener('click', () => openChatDrawer(btn.getAttribute('data-id')));
      });
    }

    $('btn-consultar-estrategista').addEventListener('click', async () => {
      $('btn-consultar-estrategista').disabled = true;
      $('btn-consultar-estrategista').textContent = 'Analisando histórico de varreduras...';
      try {
        const rec = await apiRequest('/api/stage1/estrategista', { method: 'POST' });
        $('estrategista-result').innerHTML = \`
          <strong>Nicho Recomendado:</strong> <span style="color:var(--cyan-accent);">\${rec.nicho}</span><br />
          <strong>Cidade/Região:</strong> \${rec.cidade}<br />
          <strong>Justificativa Técnica:</strong> \${escapeHtml(rec.justificativa)}
        \`;
        $('input-varredura-nicho').value = rec.nicho;
        $('input-varredura-cidade').value = rec.cidade;
        showToast('Estrategista IA definiu: ' + rec.nicho + ' em ' + rec.cidade);
      } catch (err) {
        alert(err.message);
      } finally {
        $('btn-consultar-estrategista').disabled = false;
        $('btn-consultar-estrategista').textContent = 'Consultar Próximo Nicho + Cidade';
      }
    });

    $('form-varredura-manual').addEventListener('submit', async (e) => {
      e.preventDefault();
      const nicho = $('input-varredura-nicho').value.trim();
      const cidade = $('input-varredura-cidade').value.trim();
      const btn = $('btn-executar-varredura');
      btn.disabled = true;
      btn.textContent = 'Executando varredura SerpApi...';
      try {
        const res = await apiRequest('/api/stage1/varredura', {
          method: 'POST',
          body: JSON.stringify({ nicho, cidade }),
        });
        showToast(\`Varredura concluída! \${res.totalCapturado} novos leads inseridos em \${res.paginasProcessadas} páginas.\`);
        loadStage1();
      } catch (err) {
        alert(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Iniciar Varredura (start = 0, 20, 40...)';
      }
    });

    // Preset chips para preenchimento rápido
    document.querySelectorAll('.btn-preset-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const nicho = chip.getAttribute('data-nicho');
        const cidade = chip.getAttribute('data-cidade');
        if ($('input-varredura-nicho')) $('input-varredura-nicho').value = nicho;
        if ($('input-varredura-cidade')) $('input-varredura-cidade').value = cidade;
        showToast('Nicho selecionado: ' + nicho);
      });
    });

    $('btn-filtro-deterministico').addEventListener('click', async () => {
      const res = await apiRequest('/api/stage1/filtro-deterministico', { method: 'POST' });
      showToast(\`Filtro determinístico: \${res.processados} processados, \${res.descartados} descartados, \${res.candidatosRestantes} aptos.\`);
      loadStage1();
    });

    $('btn-limpeza-lote').addEventListener('click', async () => {
      const res = await apiRequest('/api/stage1/limpeza-lote', { method: 'POST', body: JSON.stringify({ batchSize: 20 }) });
      showToast(\`Pente fino IA: \${res.analisados} analisados, \${res.qualificados} qualificados, \${res.descartados} descartados.\`);
      loadStage1();
    });

    $('btn-agendar-lotes').addEventListener('click', async () => {
      const res = await apiRequest('/api/stage1/agendar-lotes', { method: 'POST' });
      showToast(\`\${res.lotesCriados} lotes fechados de 20 leads agendados (\${res.totalLeadsAgendados} leads)!\`);
      loadStage1();
    });

    // Filtros de status da Etapa 1
    document.querySelectorAll('.stage1-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.stage1-filter-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        stage1CurrentFilter = btn.getAttribute('data-status') || 'todos';
        loadStage1Leads();
      });
    });

    if ($('input-search-stage1-leads')) {
      $('input-search-stage1-leads').addEventListener('input', () => {
        loadStage1Leads();
      });
    }

    if ($('btn-refresh-stage1-leads')) {
      $('btn-refresh-stage1-leads').addEventListener('click', () => {
        loadStage1Leads();
      });
    }

    // ETAPA 2: Sites Demonstrativos
    async function loadStage2() {
      const lotes = await apiRequest('/api/stage1/lotes');
      const tbody = $('stage2-lotes-body');
      if (!lotes || lotes.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem;">Nenhum lote disponível.</td></tr>';
        return;
      }

      tbody.innerHTML = lotes.map((lote) => \`
        <tr>
          <td style="font-weight:700;color:#fff;">\${escapeHtml(lote.codigo)}</td>
          <td>\${lote.data_agendada}</td>
          <td>\${lote.total_leads} leads</td>
          <td><span class="status-badge badge-negociacao">\${lote.status}</span></td>
          <td>
            <div class="table-actions-cell">
              <button class="btn-action-ghost btn-gerar-sites" data-id="\${lote.id}">1. Gerar Sites com IA</button>
              <button class="btn-action-ghost btn-testar-healthcheck" data-id="\${lote.id}">2. Testar 20 Links</button>
            </div>
          </td>
        </tr>
      \`).join('');

      tbody.querySelectorAll('.btn-gerar-sites').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          btn.disabled = true;
          btn.textContent = 'Gerando JSONs...';
          try {
            const res = await apiRequest('/api/stage2/gerar-sites/' + id, { method: 'POST' });
            showToast(\`Sites gerados com sucesso para \${res.sucesso}/\${res.processados} leads do lote #\${id}!\`);
            loadStage2();
          } catch (err) {
            alert(err.message);
          } finally {
            btn.disabled = false;
            btn.textContent = '1. Gerar Sites com IA';
          }
        });
      });

      tbody.querySelectorAll('.btn-testar-healthcheck').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          btn.disabled = true;
          btn.textContent = 'Testando links...';
          try {
            const res = await apiRequest('/api/stage2/healthcheck/' + id, { method: 'POST' });
            $('healthcheck-results-box').classList.remove('hidden');
            $('healthcheck-summary-text').innerHTML = \`
              Lote #\${res.loteId} — <strong>\${res.aprovados}/\${res.totalTestados}</strong> links 100% validados na borda.<br />
              Status de liberação para disparo: \${res.loteLiberado ? '<span style="color:#10b981;font-weight:700;">✓ LIBERADO (pronto_para_disparo)</span>' : '<span style="color:#f59e0b;">Aguardando correções</span>'}
            \`;

            $('healthcheck-table-body').innerHTML = res.resultados.map((r) => \`
              <tr>
                <td>Lead #\${r.leadId}</td>
                <td><a href="\${r.url}" target="_blank" style="color:var(--cyan-accent);text-decoration:underline;">/\${escapeHtml(r.slug)}</a></td>
                <td>\${r.statusHttp}</td>
                <td>\${r.nomeOk ? '✓ Sim' : '✕ Não'}</td>
                <td>\${r.whatsappOk ? '✓ Sim' : '✕ Não'}</td>
                <td>\${r.aprovado ? '<span style="color:#10b981;font-weight:700;">Aprovado</span>' : '<span style="color:#ef4444;">Falha</span>'}</td>
              </tr>
            \`).join('');

            showToast(\`Healthcheck: \${res.aprovados}/\${res.totalTestados} links validados!\`);
            loadStage2();
          } catch (err) {
            alert(err.message);
          } finally {
            btn.disabled = false;
            btn.textContent = '2. Testar 20 Links';
          }
        });
      });
    }

    // ETAPA 3: Disparos & Vendas
    async function loadStage3() {
      const data = await apiRequest('/api/stage3/fila-dia');
      const lote = data.lote;
      const leads = data.leads || [];

      if (!lote) {
        $('stage3-lote-info').innerHTML = '<em>Nenhum lote de 20 leads agendado para a data de hoje.</em>';
        $('stage3-leads-table').innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem;">Nenhum lead pronto para disparo hoje.</td></tr>';
        return;
      }

      $('stage3-lote-info').innerHTML = \`
        <strong>Lote do Dia:</strong> \${escapeHtml(lote.codigo)} (Data: \${lote.data_agendada})<br />
        <strong>Status:</strong> \${lote.status} | <strong>Disparos:</strong> \${lote.disparos_concluidos} / \${lote.total_leads}<br />
        <strong>Healthcheck 100%:</strong> \${lote.healthcheck_ok ? '✓ Sim' : '✕ Pendente'}
      \`;

      $('stage3-leads-table').innerHTML = leads.map((l) => \`
        <tr>
          <td class="lead-name-cell">\${escapeHtml(l.nome_limpo || l.nome)}</td>
          <td>\${escapeHtml(l.telefone)}</td>
          <td>\${capitalize(escapeHtml(l.niche))}</td>
          <td>\${renderStatusPill(l.status)}</td>
          <td>
            <button class="btn-action-ghost open-chat-trigger" data-id="\${l.id}">Chat / Assumir</button>
          </td>
        </tr>
      \`).join('');

      $('stage3-leads-table').querySelectorAll('.open-chat-trigger').forEach((btn) => {
        btn.addEventListener('click', () => openChatDrawer(btn.getAttribute('data-id')));
      });
    }

    $('btn-disparar-proximo').addEventListener('click', async () => {
      try {
        const res = await apiRequest('/api/stage3/disparar-proximo', { method: 'POST' });
        if (res.disparado) {
          showToast(\`Disparo enviado para o lead #\${res.leadId} (\${res.telefone})!\`);
        } else {
          showToast(res.motivo || 'Nenhum lead elegível para disparo no momento.');
        }
        loadStage3();
      } catch (err) {
        alert(err.message);
      }
    });

    $('btn-followup-manual').addEventListener('click', async () => {
      try {
        const res = await apiRequest('/api/stage3/followup-24h', { method: 'POST' });
        showToast(\`Follow-up 24h: \${res.followupsEnviados} mensagens enviadas para leads inativos.\`);
        loadStage3();
      } catch (err) {
        alert(err.message);
      }
    });

    // GOVERNANÇA DA IA
    async function loadGovernance() {
      const config = await apiRequest('/api/governance/config');
      $('gov-nome-atendente').value = config.nome_atendente || '';
      $('gov-nome-marca').value = config.nome_marca || '';
      $('gov-preco-cheio').value = config.preco_cheio || 297;
      $('gov-renovacao').value = config.valor_renovacao_anual || 147;
      $('gov-prazo').value = config.prazo_entrega || 'até 24 horas';
      $('gov-pix-chave').value = config.pix_chave || '';
      $('gov-pix-titular').value = config.pix_titular || '';
      $('gov-pix-banco').value = config.pix_instituicao || '';
      $('gov-regra-flex').value = config.regra_flexibilidade || '';
      $('gov-transbordo').value = (config.gatilhos_transbordo || []).join(', ');

      await loadObjections();
    }

    $('governance-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const updates = {
        nome_atendente: $('gov-nome-atendente').value.trim(),
        nome_marca: $('gov-nome-marca').value.trim(),
        preco_cheio: Number($('gov-preco-cheio').value),
        valor_renovacao_anual: Number($('gov-renovacao').value),
        prazo_entrega: $('gov-prazo').value.trim(),
        pix_chave: $('gov-pix-chave').value.trim(),
        pix_titular: $('gov-pix-titular').value.trim(),
        pix_instituicao: $('gov-pix-banco').value.trim(),
        regra_flexibilidade: $('gov-regra-flex').value.trim(),
        gatilhos_transbordo: $('gov-transbordo').value.split(',').map((s) => s.trim()).filter(Boolean),
      };

      try {
        await apiRequest('/api/governance/config', {
          method: 'PUT',
          body: JSON.stringify(updates),
        });
        showToast('Parâmetros de Governança salvos com sucesso!');
      } catch (err) {
        alert(err.message);
      }
    });

    async function loadObjections() {
      const list = await apiRequest('/api/governance/objections');
      const tbody = $('table-objecoes-body');
      if (!list || list.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:2rem;">Nenhuma objeção cadastrada na matriz.</td></tr>';
        return;
      }

      tbody.innerHTML = list.map((item) => \`
        <tr>
          <td>#\${item.id}</td>
          <td><span style="color:var(--cyan-accent);font-weight:700;">\${escapeHtml(item.categoria)}</span></td>
          <td>\${escapeHtml(item.objecao_gatilho)}</td>
          <td>\${escapeHtml(item.diretriz_resposta)}</td>
          <td>
            <button class="btn-action-ghost btn-del-obj" data-id="\${item.id}" style="color:#ef4444;">Excluir</button>
          </td>
        </tr>
      \`).join('');

      tbody.querySelectorAll('.btn-del-obj').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (confirm('Tem certeza que deseja excluir esta objeção?')) {
            const id = btn.getAttribute('data-id');
            await apiRequest('/api/governance/objections/' + id, { method: 'DELETE' });
            showToast('Objeção #' + id + ' removida.');
            loadObjections();
          }
        });
      });
    }

    $('btn-revectorize').addEventListener('click', async () => {
      $('btn-revectorize').disabled = true;
      $('btn-revectorize').textContent = 'Re-vetorizando via Xenova...';
      try {
        const res = await apiRequest('/api/governance/revectorize', { method: 'POST' });
        showToast(\`Re-vetorização concluída: \${res.atualizadas} registros vetorizados no pgvector!\`);
      } catch (err) {
        alert(err.message);
      } finally {
        $('btn-revectorize').disabled = false;
        $('btn-revectorize').textContent = 'Re-vetorizar Tudo (pgvector)';
      }
    });

    $('btn-nova-objecao').addEventListener('click', () => {
      $('form-salvar-objecao').reset();
      $('objecao-id').value = '';
      $('modal-objecao').classList.remove('hidden');
    });

    $('modal-objecao-close').addEventListener('click', () => {
      $('modal-objecao').classList.add('hidden');
    });

    $('form-salvar-objecao').addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        categoria: $('objecao-categoria').value.trim(),
        objecao_gatilho: $('objecao-gatilho').value.trim(),
        diretriz_resposta: $('objecao-diretriz').value.trim(),
      };
      const idVal = $('objecao-id').value;
      if (idVal) payload.id = Number(idVal);

      try {
        await apiRequest('/api/governance/objections', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        $('modal-objecao').classList.add('hidden');
        showToast('Objeção cadastrada e vetorizada com sucesso!');
        loadObjections();
      } catch (err) {
        alert(err.message);
      }
    });

    // SANDBOX DE SIMULAÇÃO
    $('sandbox-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = $('sandbox-input');
      const userMsg = input.value.trim();
      if (!userMsg) return;

      input.value = '';
      const chatBox = $('sandbox-chat-box');

      // Adiciona mensagem do usuário
      chatBox.innerHTML += \`<div class="chat-bubble inbound">\${escapeHtml(userMsg)}</div>\`;
      chatBox.scrollTop = chatBox.scrollHeight;

      try {
        const res = await apiRequest('/api/governance/sandbox', {
          method: 'POST',
          body: JSON.stringify({
            mensagemUsuario: userMsg,
            historico: sandboxHistory,
          }),
        });

        // Adiciona resposta da IA
        chatBox.innerHTML += \`<div class="chat-bubble outbound">\${escapeHtml(res.reply)}</div>\`;
        chatBox.scrollTop = chatBox.scrollHeight;

        sandboxHistory.push({ role: 'user', content: userMsg });
        sandboxHistory.push({ role: 'assistant', content: res.reply });

        // Atualiza painel de inspeção RAG
        const inspectionBox = $('sandbox-inspection-result');
        let inspectionHtml = \`
          <div style="margin-bottom:1rem; padding:0.75rem; border-radius:8px; background:rgba(255,255,255,0.03); border:1px solid var(--border-color);">
            <strong>Status da Ação:</strong> <span style="color:var(--cyan-accent); font-weight:700;">\${res.statusAcao}</span><br />
            <strong>Gatilho de Transbordo:</strong> \${res.gatilhoTransbordoAcionado ? '<span style="color:#ef4444;font-weight:700;">ACIONADO (' + res.gatilhoTransbordoAcionado + ')</span>' : '<span style="color:#10b981;">Nenhum</span>'}
          </div>
          <h4 style="font-size:0.9rem; color:#fff; margin-bottom:0.5rem;">Objeções Recuperadas via pgvector (Xenova 384d):</h4>
        \`;

        if (res.objecoesDetectadas && res.objecoesDetectadas.length > 0) {
          inspectionHtml += res.objecoesDetectadas.map((obj, i) => \`
            <div style="padding:0.75rem; border-radius:8px; background:rgba(0,229,255,0.04); border:1px solid rgba(0,229,255,0.2); margin-bottom:0.5rem; font-size:0.84rem;">
              <strong>#\${i + 1} [\${escapeHtml(obj.categoria)}]</strong> — Similaridade: <strong>\${(obj.similarity * 100).toFixed(1)}%</strong><br />
              <em>Gatilho:</em> "\${escapeHtml(obj.objecao)}"
            </div>
          \`).join('');
        } else {
          inspectionHtml += '<p style="font-size:0.84rem; color:var(--text-muted);">Nenhum match com pontuação suficiente na matriz.</p>';
        }

        inspectionBox.innerHTML = inspectionHtml;
      } catch (err) {
        alert(err.message);
      }
    });

    // LOGS DE AUDITORIA
    async function loadLogs() {
      const etapa = $('select-log-etapa').value;
      const url = etapa === 'todas' ? '/api/logs' : '/api/logs?etapa=' + encodeURIComponent(etapa);
      const logs = await apiRequest(url);
      const tbody = $('table-logs-body');

      if (!logs || logs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;padding:2rem;">Nenhum log registrado para este filtro.</td></tr>';
        return;
      }

      tbody.innerHTML = logs.map((log) => \`
        <tr>
          <td style="font-family:monospace;font-size:0.78rem;">\${new Date(log.created_at).toLocaleString('pt-BR')}</td>
          <td><span style="color:var(--cyan-accent);font-weight:700;">\${escapeHtml(log.etapa)}</span></td>
          <td>\${escapeHtml(log.tipo)}</td>
          <td>\${escapeHtml(log.mensagem)}</td>
        </tr>
      \`).join('');
    }

    $('select-log-etapa').addEventListener('change', () => {
      loadLogs();
    });

    // CHAT DRAWER
    async function openChatDrawer(leadId) {
      currentOpenLeadId = leadId;
      const data = await apiRequest('/api/leads/' + leadId);
      const lead = data.lead;
      $('chat-lead-name').textContent = lead.nome_limpo || lead.nome;
      $('chat-lead-meta').textContent = lead.telefone + ' • ' + (lead.cidade || '');

      const box = $('chat-messages-box');
      const msgs = data.mensagens || [];
      if (msgs.length === 0) {
        box.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:2rem;">Nenhuma mensagem registrada com este lead.</p>';
      } else {
        box.innerHTML = msgs.map((m) => \`
          <div class="chat-bubble \${m.direcao}">
            \${escapeHtml(m.conteudo)}
            <div style="font-size:0.68rem;opacity:0.6;margin-top:0.25rem;text-align:right;">
              \${new Date(m.created_at).toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'})}
            </div>
          </div>
        \`).join('');
      }
      $('chat-drawer').classList.remove('hidden');
      box.scrollTop = box.scrollHeight;
    }

    $('chat-drawer-close').addEventListener('click', () => {
      $('chat-drawer').classList.add('hidden');
    });

    $('chat-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = $('chat-text-input');
      const text = input.value.trim();
      if (!text || !currentOpenLeadId) return;

      input.value = '';
      try {
        await apiRequest('/api/leads/' + currentOpenLeadId + '/mensagem', {
          method: 'POST',
          body: JSON.stringify({ texto: text }),
        });
        showToast('Mensagem enviada com sucesso!');
        openChatDrawer(currentOpenLeadId);
      } catch (err) {
        alert(err.message);
      }
    });

    function escapeHtml(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function capitalize(s) {
      return s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
    }

    // Inicializa
    init();
  </script>
</body>
</html>`;
}
