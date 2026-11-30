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
  <title>Flash Engine — Visão Geral do Sistema</title>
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
    button, input, select { font-family: inherit; }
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
      width: 250px;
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
      font-size: 0.88rem;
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
      flex-wrap: wrap;
      align-items: center;
      gap: 1.8rem;
    }

    /* Automation Toggle */
    .automation-toggle-wrap {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    .automation-label-small {
      font-size: 0.74rem;
      color: var(--text-muted);
      font-weight: 600;
    }
    .toggle-control {
      display: flex;
      align-items: center;
      gap: 0.55rem;
    }
    .switch-ui {
      position: relative;
      width: 44px;
      height: 24px;
      background: #1e293b;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.2s;
      border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .switch-ui.active {
      background: #10b981;
    }
    .switch-handle {
      position: absolute;
      top: 2px;
      left: 2px;
      width: 18px;
      height: 18px;
      background: #ffffff;
      border-radius: 50%;
      transition: transform 0.2s;
      box-shadow: 0 1px 4px rgba(0,0,0,0.4);
    }
    .switch-ui.active .switch-handle {
      transform: translateX(20px);
    }
    .switch-state-text {
      font-size: 0.84rem;
      font-weight: 600;
      color: #e2e8f0;
    }

    /* Service Status Indicators */
    .service-health-group {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
      font-size: 0.78rem;
      color: #cbd5e1;
    }
    .service-indicator {
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }
    .status-dot-green {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 8px #10b981;
      display: inline-block;
    }
    .status-dot-amber {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #f59e0b;
      box-shadow: 0 0 8px #f59e0b;
      display: inline-block;
    }

    /* Primary Action Buttons in Header */
    .header-actions {
      display: flex;
      align-items: center;
      gap: 0.85rem;
    }
    .btn-mine-primary {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      background: linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%);
      border: 1px solid rgba(147, 197, 253, 0.35);
      color: #ffffff;
      padding: 0.68rem 1.25rem;
      border-radius: 12px;
      font-size: 0.86rem;
      font-weight: 700;
      cursor: pointer;
      box-shadow: 0 6px 18px rgba(37, 99, 235, 0.3);
      transition: all 0.18s ease;
    }
    .btn-mine-primary:hover {
      transform: translateY(-1px);
      box-shadow: 0 8px 24px rgba(37, 99, 235, 0.45);
      filter: brightness(1.08);
    }
    .user-header-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: #1e293b;
      border: 1px solid rgba(255, 255, 255, 0.15);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 0.82rem;
      color: #38bdf8;
    }

    /* Top 4 KPI Metrics Row */
    .kpi-row-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
      gap: 1.25rem;
      margin-bottom: 2rem;
    }
    .kpi-card {
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 18px;
      padding: 1.35rem 1.45rem;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      min-height: 125px;
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.18);
    }
    .kpi-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }
    .kpi-card-title {
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--text-muted);
    }
    .kpi-badge-pill {
      font-size: 0.72rem;
      font-weight: 700;
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
      background: rgba(16, 185, 129, 0.15);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.25);
    }
    .kpi-main-number {
      font-size: 2.15rem;
      font-weight: 800;
      color: #ffffff;
      margin: 0.35rem 0 0.15rem;
      letter-spacing: -0.03em;
    }
    .kpi-subtext-muted {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    /* Progress bar in Card 2 */
    .progress-bar-wrap {
      width: 100%;
      height: 6px;
      background: rgba(255, 255, 255, 0.08);
      border-radius: 999px;
      overflow: hidden;
      margin-top: 0.5rem;
    }
    .progress-bar-fill {
      height: 100%;
      background: linear-gradient(90deg, #06b6d4, #00e5ff);
      box-shadow: 0 0 10px var(--cyan-glow);
      border-radius: 999px;
      transition: width 0.3s ease;
    }

    /* Sparkline SVG in Card 1 */
    .sparkline-svg {
      width: 100%;
      height: 28px;
      overflow: visible;
      margin-top: 0.25rem;
    }

    /* Main Section: 2 Columns (CRM Table & Live Feed) */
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

    /* CRM Table Card */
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

    /* CRM Table Styling */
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
      letter-spacing: 0.04em;
      border-bottom: 1px solid var(--border-color);
    }
    .crm-table td {
      padding: 0.95rem 0.85rem;
      border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      vertical-align: middle;
      color: #e2e8f0;
    }
    .crm-table tr:hover td {
      background: rgba(255, 255, 255, 0.025);
    }
    .lead-name-cell {
      font-weight: 700;
      color: #ffffff;
    }

    /* Status Badges */
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.26rem 0.7rem;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      white-space: nowrap;
    }
    .badge-negociacao {
      background: rgba(245, 158, 11, 0.16);
      color: #fbbf24;
      border: 1px solid rgba(245, 158, 11, 0.3);
    }
    .badge-ia-ativa {
      display: inline-flex;
      align-items: center;
      padding: 0.18rem 0.5rem;
      border-radius: 6px;
      font-size: 0.68rem;
      font-weight: 700;
      background: rgba(30, 58, 138, 0.6);
      color: #93c5fd;
      border: 1px solid rgba(59, 130, 246, 0.4);
      margin-left: 0.35rem;
    }
    .badge-enviado {
      background: rgba(59, 130, 246, 0.16);
      color: #93c5fd;
      border: 1px solid rgba(59, 130, 246, 0.3);
    }
    .badge-fechado {
      background: rgba(16, 185, 129, 0.18);
      color: #6ee7b7;
      border: 1px solid rgba(16, 185, 129, 0.35);
    }
    .badge-novo {
      background: rgba(148, 163, 184, 0.14);
      color: #cbd5e1;
      border: 1px solid rgba(148, 163, 184, 0.25);
    }
    .badge-descartado {
      background: rgba(239, 68, 68, 0.15);
      color: #fca5a5;
      border: 1px solid rgba(239, 68, 68, 0.28);
    }

    /* Action Buttons in Table */
    .table-actions-cell {
      display: flex;
      align-items: center;
      gap: 0.45rem;
    }
    .btn-action-ghost {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #e2e8f0;
      padding: 0.38rem 0.78rem;
      border-radius: 8px;
      font-size: 0.78rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
      white-space: nowrap;
    }
    .btn-action-ghost:hover {
      background: rgba(255, 255, 255, 0.1);
      border-color: rgba(255, 255, 255, 0.25);
      color: #ffffff;
    }

    /* Live Feed / Chat Logs Card */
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
    .feed-icon {
      flex-shrink: 0;
      font-size: 0.95rem;
    }
    .feed-text {
      color: #d1d5db;
    }
    .feed-text strong {
      color: #ffffff;
    }

    /* Modal / Drawer for Chat & Mining */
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
      max-width: 540px;
      background: var(--card-bg);
      border: 1px solid var(--border-color);
      border-radius: 20px;
      padding: 2rem;
      box-shadow: 0 25px 50px rgba(0,0,0,0.6);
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
    .chat-input-text:focus {
      border-color: var(--cyan-accent);
    }

    /* Common Form Inputs */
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
    .form-input-control:focus {
      border-color: var(--cyan-accent);
    }

    /* Toast */
    .toast-popup {
      position: fixed;
      bottom: 1.5rem;
      right: 1.5rem;
      z-index: 1000;
      background: #1e293b;
      border: 1px solid rgba(255, 255, 255, 0.15);
      color: #ffffff;
      padding: 0.85rem 1.35rem;
      border-radius: 12px;
      font-size: 0.88rem;
      font-weight: 600;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
    }
  </style>
</head>
<body>

  <!-- LOGIN SCREEN -->
  <div id="login-modal" class="login-container">
    <div class="login-box">
      <div style="display:flex; justify-content:center; margin-bottom: 1.2rem;">
        <div class="brand-logo-icon" style="width:48px;height:48px;">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
          </svg>
        </div>
      </div>
      <h2 style="font-size: 1.45rem; font-weight: 800; color: #fff; margin-bottom: 0.35rem;">Flash Engine</h2>
      <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 1.5rem;">
        Plataforma Autônoma de Prospecção &amp; Fechamento Comercial
      </p>
      <form id="login-form" style="display: flex; flex-direction: column; gap: 1rem;">
        <div style="text-align: left;">
          <label style="font-size: 0.78rem; font-weight: 600; color: var(--text-muted);">Chave de Acesso (ADMIN_API_KEY)</label>
          <input id="admin-key-field" type="password" class="form-input-control" placeholder="Cole sua chave administrativa" required />
        </div>
        <button type="submit" class="btn-mine-primary" style="justify-content: center; width: 100%; padding: 0.8rem;">
          Entrar no Sistema
        </button>
        <p id="login-feedback" class="hidden" style="color: #fca5a5; font-size: 0.82rem; margin-top: 0.2rem;"></p>
      </form>
    </div>
  </div>

  <!-- APP VIEWPORT -->
  <div id="main-app" class="app-layout hidden">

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
          <button class="nav-item-btn" data-tab="tab-campaigns">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>
            </svg>
            Campanhas
          </button>
        </li>
        <li>
          <button class="nav-item-btn" data-tab="tab-crm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
            </svg>
            Funil de Leads
          </button>
        </li>
        <li>
          <button class="nav-item-btn" data-tab="tab-ai">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="3"/>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
            Configurações de IA
          </button>
        </li>
        <li>
          <button class="nav-item-btn" data-tab="tab-pix">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="1" x2="12" y2="23"/>
              <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
            </svg>
            Estatísticas &amp; Pix
          </button>
        </li>
        <li>
          <button class="nav-item-btn" data-tab="tab-logs">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
            Histórico de Logs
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
          <p id="page-main-subtitle">Acompanhamento em tempo real da operação</p>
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
              <span>DeepSeek-Flash:</span> <span style="font-weight:600;color:#10b981;">Operacional</span>
              <span class="status-dot-green"></span>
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
            <div class="user-header-avatar">W</div>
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
            <svg class="sparkline-svg" viewBox="0 0 120 28" preserveAspectRatio="none">
              <defs>
                <linearGradient id="cyanLineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stop-color="#06b6d4"/>
                  <stop offset="100%" stop-color="#00e5ff"/>
                </linearGradient>
              </defs>
              <path d="M0,22 Q30,24 50,14 T90,8 T120,4" fill="none" stroke="url(#cyanLineGrad)" stroke-width="2.5" stroke-linecap="round"/>
            </svg>
          </div>

          <!-- Card 2 -->
          <div class="kpi-card">
            <div class="kpi-card-head">
              <span class="kpi-card-title">Fila de Disparos</span>
            </div>
            <div class="kpi-main-number" id="kpi-disparos-ratio">0 / 28</div>
            <div>
              <div class="kpi-subtext-muted" id="kpi-disparos-sub">Limite de segurança diário anti-ban</div>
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
            <div style="display:flex;">
              <span class="kpi-badge-pill" id="kpi-negociacoes-sub">0 ativas</span>
            </div>
          </div>

          <!-- Card 4 -->
          <div class="kpi-card">
            <div class="kpi-card-head">
              <span class="kpi-card-title">Vendas Fechadas</span>
            </div>
            <div class="kpi-main-number" id="kpi-vendas-valor" style="color:#ffffff;">R$ 0,00</div>
            <div class="kpi-subtext-muted" id="kpi-vendas-sub">0 conversões de R$ 297</div>
          </div>
        </section>

        <!-- 2 COLUMNS: CRM & LIVE FEED -->
        <section class="dashboard-grid-columns">

          <!-- Left Column: CRM Funil Table -->
          <div class="crm-card">
            <div class="crm-card-header">
              <h2 class="crm-card-title">Funil &amp; CRM de Leads</h2>
              <button id="btn-quick-outreach" class="btn-action-ghost" style="color:#6ee7b7;border-color:rgba(16,185,129,0.3);">
                ⚡ Disparar 1 Lead da Fila
              </button>
            </div>

            <div class="crm-table-wrapper">
              <table class="crm-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Cabeçalho</th>
                    <th>Composição</th>
                    <th>Status</th>
                    <th>Ações:</th>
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
              <!-- Logs dinâmicos -->
            </ul>
          </div>

        </section>
      </div>

      <!-- TAB 2: CAMPANHAS & MINERAÇÃO -->
      <div id="tab-campaigns" class="tab-pane hidden">
        <div class="crm-card" style="margin-bottom: 1.5rem;">
          <h2 class="crm-card-title" style="margin-bottom: 1rem;">Nova Campanha de Mineração (SerpAPI Google Maps)</h2>
          <form id="campaign-new-form" style="display:grid; grid-template-columns: 1fr 1fr auto; gap: 1rem; align-items: flex-end;">
            <div>
              <label style="font-size:0.78rem;font-weight:600;color:var(--text-muted);">Nicho / Segmento</label>
              <input id="camp-input-niche" type="text" class="form-input-control" placeholder="Ex: Barbearia, Clínica, Estética" required />
            </div>
            <div>
              <label style="font-size:0.78rem;font-weight:600;color:var(--text-muted);">Cidade / Região</label>
              <input id="camp-input-city" type="text" class="form-input-control" placeholder="Ex: Campina Grande, PB" required />
            </div>
            <button type="submit" class="btn-mine-primary" style="height: 42px;">
              Minerar Agora
            </button>
          </form>
        </div>

        <div class="crm-card">
          <h2 class="crm-card-title" style="margin-bottom: 1rem;">Campanhas Recorrentes Cadastradas</h2>
          <div class="crm-table-wrapper">
            <table class="crm-table">
              <thead>
                <tr>
                  <th>Nicho</th>
                  <th>Cidade</th>
                  <th>Status</th>
                  <th>Última Execução</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody id="campaigns-table-body"></tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 3: CONFIGURAÇÕES DE IA (RAG) -->
      <div id="tab-ai" class="tab-pane hidden">
        <div class="crm-card" style="margin-bottom: 1.5rem;">
          <h2 class="crm-card-title" style="margin-bottom: 1rem;">Adicionar Regra / Objeção ao RAG (pgvector 384d)</h2>
          <form id="ai-rule-form" style="display:grid; grid-template-columns: 1fr 2fr auto; gap: 1rem; align-items: flex-end;">
            <div>
              <label style="font-size:0.78rem;font-weight:600;color:var(--text-muted);">Categoria da Objeção</label>
              <input id="ai-input-cat" type="text" class="form-input-control" placeholder="Ex: condicao_pagamento" required />
            </div>
            <div>
              <label style="font-size:0.78rem;font-weight:600;color:var(--text-muted);">Instrução para o Agente DeepSeek</label>
              <input id="ai-input-content" type="text" class="form-input-control" placeholder="Ex: Oferecer 50% de entrada (R$ 148,50) e 50% na entrega..." required />
            </div>
            <button type="submit" class="btn-mine-primary" style="height: 42px;">
              Salvar Regra
            </button>
          </form>
        </div>

        <div class="crm-card">
          <h2 class="crm-card-title" style="margin-bottom: 1rem;">Base de Conhecimento Ativa (RAG)</h2>
          <div class="crm-table-wrapper">
            <table class="crm-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Categoria</th>
                  <th>Conteúdo</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody id="ai-kb-table-body"></tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- TAB 4: ESTATÍSTICAS & PIX -->
      <div id="tab-pix" class="tab-pane hidden">
        <div class="crm-card">
          <h2 class="crm-card-title" style="margin-bottom: 1rem;">Configurações Comerciais &amp; Pix</h2>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; max-width: 680px;">
            <div>
              <label style="font-size:0.78rem;font-weight:600;color:var(--text-muted);">Chave Pix Cadastrada</label>
              <input id="pix-key-val" type="text" class="form-input-control" value="pix@siteflash.com.br" readonly />
            </div>
            <div>
              <label style="font-size:0.78rem;font-weight:600;color:var(--text-muted);">Titular da Conta</label>
              <input id="pix-owner-val" type="text" class="form-input-control" value="Wallison - SiteFlash" readonly />
            </div>
          </div>
          <div style="margin-top: 1.5rem; padding: 1.25rem; border-radius: 12px; background: rgba(0, 229, 255, 0.05); border: 1px solid rgba(0, 229, 255, 0.2);">
            <h3 style="font-size: 0.95rem; font-weight: 700; color: #fff; margin-bottom: 0.35rem;">Regra Comercial Inegociável</h3>
            <p style="font-size: 0.84rem; color: #cbd5e1; line-height: 1.5;">
              Valor de venda padrão: <strong>R$ 297 à vista</strong> (domínio .com.br por 1 ano + hospedagem de alta velocidade + botão de WhatsApp).
              Em caso de negociação firme, o agente DeepSeek oferece <strong>50% de entrada (R$ 148,50)</strong> e 50% na entrega.
            </p>
          </div>
        </div>
      </div>

    </main>
  </div>

  <!-- MINING MODAL -->
  <div id="mining-modal" class="modal-overlay hidden">
    <div class="modal-content-box">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 1.25rem;">
        <h2 style="font-size: 1.25rem; font-weight: 800; color: #fff;">Forçar Mineração de Leads</h2>
        <button id="mining-modal-close" class="btn-action-ghost" style="padding: 0.25rem 0.6rem;">✕</button>
      </div>
      <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1.25rem;">
        Busca empresas reais no Google Maps via SerpAPI filtrando apenas estabelecimentos sem site oficial, com nota ≥ 4.2 e WhatsApp válido.
      </p>
      <form id="modal-mine-form" style="display:flex; flex-direction:column; gap: 1rem;">
        <div>
          <label style="font-size:0.78rem;font-weight:600;color:var(--text-muted);">Nicho / Tipo de Estabelecimento</label>
          <input id="modal-mine-niche" type="text" class="form-input-control" placeholder="Ex: Barbearia, Lava Jato, Oficina Mecânica" required />
        </div>
        <div>
          <label style="font-size:0.78rem;font-weight:600;color:var(--text-muted);">Cidade e Estado</label>
          <input id="modal-mine-city" type="text" class="form-input-control" placeholder="Ex: Campina Grande, PB" required />
        </div>
        <button type="submit" id="modal-mine-submit" class="btn-mine-primary" style="justify-content:center; padding:0.8rem; margin-top:0.5rem;">
          Iniciar Mineração Imediata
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
      <button type="submit" class="btn-action-ghost" style="background:#16a34a;color:#fff;border-color:transparent;font-weight:700;">
        Enviar
      </button>
    </form>
  </div>

  <!-- TOAST -->
  <div id="toast-message" class="toast-popup hidden"></div>

  <script>
    const API_BASE = ${JSON.stringify(apiBaseOverride)};
    const STORAGE_KEY = 'flashprosp_admin_key';

    let currentAdminKey = localStorage.getItem(STORAGE_KEY) || '';
    let previewBaseDomain = 'localhost:4321';
    let currentOpenLeadId = null;

    const $ = (id) => document.getElementById(id);

    function showToast(msg) {
      const t = $('toast-message');
      t.textContent = msg;
      t.classList.remove('hidden');
      setTimeout(() => t.classList.add('hidden'), 3500);
    }

    async function apiRequest(path, opts = {}) {
      const headers = Object.assign({ 'x-admin-key': currentAdminKey }, opts.headers || {});
      if (opts.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
      const res = await fetch(API_BASE + path, Object.assign({}, opts, { headers }));
      if (res.status === 401) {
        localStorage.removeItem(STORAGE_KEY);
        currentAdminKey = '';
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
      return (val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    }

    function renderStatusPill(status) {
      switch (status) {
        case 'em_negociacao':
          return '<span class="status-badge badge-negociacao">Em Negociação</span><span class="badge-ia-ativa">IA Ativa</span>';
        case 'enviado':
          return '<span class="status-badge badge-enviado">Enviado</span>';
        case 'fechado':
          return '<span class="status-badge badge-fechado">Fechado (Pix Recebido)</span>';
        case 'novo':
          return '<span class="status-badge badge-novo">Novo</span>';
        case 'descartado':
          return '<span class="status-badge badge-descartado">Descartado</span>';
        default:
          return '<span class="status-badge badge-novo">' + (status || 'Novo') + '</span>';
      }
    }

    async function refreshSystemOverview() {
      try {
        const stats = await apiRequest('/api/admin/stats');
        previewBaseDomain = stats.preview_domain || previewBaseDomain;

        const totalLeads = stats.total_leads || 0;
        const fechados = stats.funil.fechado || 0;
        const negociacao = stats.funil.em_negociacao || 0;
        const disparosHoje = stats.disparos_hoje || 0;
        const limiteDiario = stats.limite_diario || 28;
        const leadsHoje = stats.leads_hoje || 0;

        $('kpi-total-leads').textContent = totalLeads.toLocaleString('pt-BR');
        $('kpi-leads-today').textContent = '+' + leadsHoje + ' hoje';
        $('kpi-disparos-ratio').textContent = disparosHoje + ' / ' + limiteDiario;
        const pct = Math.min(Math.round((disparosHoje / limiteDiario) * 100), 100);
        $('kpi-disparos-bar').style.width = pct + '%';
        $('kpi-negociacoes').textContent = negociacao;
        $('kpi-negociacoes-sub').textContent = negociacao + ' ativas';

        const faturamento = fechados * 297;
        $('kpi-vendas-valor').textContent = formatCurrency(faturamento);
        $('kpi-vendas-sub').textContent = fechados + ' conversões de R$ 297';

        if (stats.pix_key) $('pix-key-val').value = stats.pix_key;
        if (stats.pix_owner) $('pix-owner-val').value = stats.pix_owner;

        await Promise.all([loadCrmLeads(), loadLiveFeed(), checkEvolutionState()]);
      } catch (err) {
        console.error('Falha ao carregar dashboard:', err);
      }
    }

    async function loadCrmLeads() {
      const data = await apiRequest('/api/admin/leads?limit=50');
      const tbody = $('crm-table-body');
      const leads = data.leads || [];

      if (leads.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text-muted);padding:3rem 1rem;">Nenhum lead cadastrado ainda. Clique em <strong>"Forçar Mineração"</strong> acima para buscar seus primeiros leads reais.</td></tr>';
        return;
      }

      tbody.innerHTML = leads.map((l) => {
        const proto = (previewBaseDomain.startsWith('localhost') || previewBaseDomain.startsWith('127.0.0.1')) ? 'http://' : 'https://';
        const demoUrl = proto + previewBaseDomain + '/' + encodeURIComponent(l.slug);
        const actionLabel = l.status === 'em_negociacao' || l.status === 'enviado' ? '💬 Assumir' : (l.status === 'fechado' ? 'Histórico' : (l.status === 'descartado' ? 'Reabrir' : 'Iniciar'));

        return \`<tr>
          <td class="lead-name-cell">\${escapeHtml(l.nome)}</td>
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

    async function loadLiveFeed() {
      const container = $('live-feed-container');

      try {
        const data = await apiRequest('/api/admin/logs');
        const logs = [];

        for (const m of (data.messages || [])) {
          const time = formatTime(m.created_at);
          if (m.direcao === 'inbound') {
            logs.push({ time, icon: '🟢', text: 'Lead <strong>' + escapeHtml(m.lead_nome) + '</strong> respondeu no WhatsApp.' });
          } else {
            logs.push({ time, icon: '📬', text: 'Disparo enviado para <strong>' + escapeHtml(m.lead_nome) + '</strong>.' });
          }
        }

        for (const l of (data.recentLeads || [])) {
          const time = formatTime(l.created_at);
          if (l.status === 'fechado') {
            logs.push({ time, icon: '💰', text: 'Venda confirmada! <strong>' + escapeHtml(l.nome) + '</strong> (R$ 297,00 via Pix).' });
          } else if (l.status === 'novo') {
            logs.push({ time, icon: '🔍', text: 'Novo lead minerado: <strong>' + escapeHtml(l.nome) + '</strong> (' + escapeHtml(l.cidade || l.niche) + ').' });
          }
        }

        if (logs.length === 0) {
          container.innerHTML = '<li style="text-align:center;color:var(--text-muted);padding:2rem 1rem;font-size:0.84rem;">Nenhuma atividade recente registrada no sistema.</li>';
          return;
        }

        container.innerHTML = logs.slice(0, 10).map(item => \`
          <li class="feed-item">
            <span class="feed-time">\${item.time}</span>
            <span class="feed-icon">\${item.icon}</span>
            <span class="feed-text">\${item.text}</span>
          </li>
        \`).join('');
      } catch {
        container.innerHTML = '<li style="text-align:center;color:var(--text-muted);padding:2rem 1rem;font-size:0.84rem;">Aguardando eventos do sistema...</li>';
      }
    }

    async function checkEvolutionState() {
      try {
        const evo = await apiRequest('/api/admin/evolution');
        const isOnline = evo.state === 'open';
        $('health-evo').textContent = isOnline ? 'Conectado' : 'Desconectado';
        $('health-evo').style.color = isOnline ? '#10b981' : '#f59e0b';
        $('dot-evo').className = isOnline ? 'status-dot-green' : 'status-dot-amber';
      } catch {
        $('health-evo').textContent = 'Erro';
        $('health-evo').style.color = '#ef4444';
      }
    }

    async function openChatDrawer(leadId) {
      currentOpenLeadId = leadId;
      const data = await apiRequest('/api/admin/leads/' + leadId + '/messages');
      $('chat-lead-name').textContent = data.lead.nome;
      $('chat-lead-meta').textContent = data.lead.telefone + ' • ' + (data.lead.cidade || '');

      const box = $('chat-messages-box');
      const msgs = data.messages || [];
      if (msgs.length === 0) {
        box.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:2rem;">Sem mensagens gravadas ainda.</p>';
      } else {
        box.innerHTML = msgs.map(m => \`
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

    function escapeHtml(s) {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function capitalize(s) {
      return s.charAt(0).toUpperCase() + s.slice(1);
    }
    function formatTime(iso) {
      if (!iso) return '12:00:00';
      const d = new Date(iso);
      return d.toLocaleTimeString('pt-BR');
    }

    // Tab Navigation
    document.querySelectorAll('.nav-item-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.nav-item-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const target = btn.dataset.tab;
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
        if ($(target)) $(target).classList.remove('hidden');

        if (target === 'tab-overview') {
          $('page-main-title').textContent = 'Visão Geral do Sistema';
          $('page-main-subtitle').textContent = 'Acompanhamento em tempo real da operação';
          refreshSystemOverview();
        } else if (target === 'tab-campaigns') {
          $('page-main-title').textContent = 'Campanhas de Prospecção';
          $('page-main-subtitle').textContent = 'Mineração automatizada de novos leads no Google Maps';
          loadCampaigns();
        } else if (target === 'tab-crm') {
          $('page-main-title').textContent = 'Funil & CRM de Leads';
          $('page-main-subtitle').textContent = 'Gerenciamento de contatos, status e mensagens';
          refreshSystemOverview();
        } else if (target === 'tab-ai') {
          $('page-main-title').textContent = 'Configurações de IA';
          $('page-main-subtitle').textContent = 'Base de conhecimento RAG e diretrizes de atendimento';
          loadAiKnowledge();
        } else if (target === 'tab-pix') {
          $('page-main-title').textContent = 'Estatísticas & Pix';
          $('page-main-subtitle').textContent = 'Configuração da chave Pix e métricas de fechamento';
        } else if (target === 'tab-logs') {
          $('page-main-title').textContent = 'Histórico de Logs';
          $('page-main-subtitle').textContent = 'Registro de disparos, mensagens e eventos em tempo real';
        }
      });
    });

    // Automation Switch
    let isAutomationOn = true;
    $('automation-switch').addEventListener('click', () => {
      isAutomationOn = !isAutomationOn;
      $('automation-switch').classList.toggle('active', isAutomationOn);
      $('automation-state-label').textContent = isAutomationOn ? 'Ativa' : 'Pausada';
      showToast(isAutomationOn ? 'Automação de disparos ativada!' : 'Automação pausada temporariamente.');
    });

    // Forçar Mineração Modal
    $('btn-force-mine').addEventListener('click', () => $('mining-modal').classList.remove('hidden'));
    $('mining-modal-close').addEventListener('click', () => $('mining-modal').classList.add('hidden'));

    $('modal-mine-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('modal-mine-submit');
      btn.disabled = true;
      btn.textContent = 'Minerando Google Maps via SerpAPI...';
      try {
        const res = await apiRequest('/api/admin/prospectar', {
          method: 'POST',
          body: JSON.stringify({
            niche: $('modal-mine-niche').value.trim(),
            cidade: $('modal-mine-city').value.trim(),
            salvar_campanha: true
          })
        });
        showToast(res.inseridos + ' novos leads qualificados inseridos!');
        $('mining-modal').classList.add('hidden');
        refreshSystemOverview();
      } catch (err) {
        showToast(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Iniciar Mineração Imediata';
      }
    });

    // Disparo Rápido da Fila
    $('btn-quick-outreach').addEventListener('click', async () => {
      try {
        const res = await apiRequest('/api/admin/outreach/run', { method: 'POST' });
        showToast(res.sent ? ('Disparo enviado para: ' + res.lead_nome) : (res.reason || 'Nenhum lead apto na fila'));
        refreshSystemOverview();
      } catch (err) {
        showToast(err.message);
      }
    });

    // Chat Drawer
    $('chat-drawer-close').addEventListener('click', () => $('chat-drawer').classList.add('hidden'));
    $('chat-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentOpenLeadId) return;
      const text = $('chat-text-input').value.trim();
      if (!text) return;
      try {
        await apiRequest('/api/admin/leads/' + currentOpenLeadId + '/send', {
          method: 'POST',
          body: JSON.stringify({ message: text })
        });
        $('chat-text-input').value = '';
        await openChatDrawer(currentOpenLeadId);
        showToast('Mensagem enviada via WhatsApp!');
      } catch (err) {
        showToast(err.message);
      }
    });

    // Login Handling
    $('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      currentAdminKey = $('admin-key-field').value.trim();
      $('login-feedback').classList.add('hidden');
      try {
        await refreshSystemOverview();
        localStorage.setItem(STORAGE_KEY, currentAdminKey);
        $('login-modal').classList.add('hidden');
        $('main-app').classList.remove('hidden');
      } catch (err) {
        $('login-feedback').textContent = err.message;
        $('login-feedback').classList.remove('hidden');
      }
    });

    $('logout-trigger').addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    });

    // Campanhas Tab Logic
    async function loadCampaigns() {
      const data = await apiRequest('/api/admin/campaigns');
      const tbody = $('campaigns-table-body');
      tbody.innerHTML = (data.campaigns || []).map(c => \`
        <tr>
          <td><strong>\${escapeHtml(c.niche)}</strong></td>
          <td>\${escapeHtml(c.cidade)}</td>
          <td><span class="status-badge \${c.ativo ? 'badge-fechado' : 'badge-descartado'}">\${c.ativo ? 'Ativa' : 'Pausada'}</span></td>
          <td>\${c.ultima_execucao ? new Date(c.ultima_execucao).toLocaleString('pt-BR') : 'Aguardando'}</td>
          <td>
            <div class="table-actions-cell">
              <button class="btn-action-ghost run-camp-action" data-niche="\${escapeHtml(c.niche)}" data-cidade="\${escapeHtml(c.cidade)}">Executar Agora</button>
            </div>
          </td>
        </tr>
      \`).join('');

      tbody.querySelectorAll('.run-camp-action').forEach(b => {
        b.addEventListener('click', async () => {
          showToast('Minerando ' + b.dataset.niche + '...');
          const res = await apiRequest('/api/admin/prospectar', {
            method: 'POST',
            body: JSON.stringify({ niche: b.dataset.niche, cidade: b.dataset.cidade })
          });
          showToast(res.inseridos + ' novos leads minerados!');
          loadCampaigns();
        });
      });
    }

    $('campaign-new-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const niche = $('camp-input-niche').value.trim();
      const city = $('camp-input-city').value.trim();
      showToast('Iniciando busca no Google Maps...');
      try {
        const res = await apiRequest('/api/admin/prospectar', {
          method: 'POST',
          body: JSON.stringify({ niche, cidade: city, salvar_campanha: true })
        });
        showToast(res.inseridos + ' leads inseridos!');
        $('camp-input-niche').value = '';
        $('camp-input-city').value = '';
        loadCampaigns();
      } catch (err) {
        showToast(err.message);
      }
    });

    // AI Knowledge Tab Logic
    async function loadAiKnowledge() {
      const data = await apiRequest('/api/admin/knowledge');
      const tbody = $('ai-kb-table-body');
      tbody.innerHTML = (data.items || []).map(k => \`
        <tr>
          <td>#\${k.id}</td>
          <td><span class="status-badge badge-enviado">\${escapeHtml(k.categoria)}</span></td>
          <td>\${escapeHtml(k.conteudo)}</td>
          <td>
            <button class="btn-action-ghost del-kb-action" data-id="\${k.id}" style="color:#fca5a5;">Excluir</button>
          </td>
        </tr>
      \`).join('');

      tbody.querySelectorAll('.del-kb-action').forEach(b => {
        b.addEventListener('click', async () => {
          await apiRequest('/api/admin/knowledge/' + b.dataset.id, { method: 'DELETE' });
          showToast('Regra excluída da base vetorial.');
          loadAiKnowledge();
        });
      });
    }

    $('ai-rule-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const cat = $('ai-input-cat').value.trim();
      const content = $('ai-input-content').value.trim();
      try {
        await apiRequest('/api/admin/knowledge', {
          method: 'POST',
          body: JSON.stringify({ categoria: cat, conteudo: content })
        });
        showToast('Embedding gerado e salvo no pgvector!');
        $('ai-input-cat').value = '';
        $('ai-input-content').value = '';
        loadAiKnowledge();
      } catch (err) {
        showToast(err.message);
      }
    });

    // Auto-login se já possuir chave salva
    if (currentAdminKey) {
      refreshSystemOverview()
        .then(() => {
          $('login-modal').classList.add('hidden');
          $('main-app').classList.remove('hidden');
        })
        .catch(() => {
          $('login-modal').classList.remove('hidden');
        });
    }
  </script>
</body>
</html>`;
}
