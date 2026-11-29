/**
 * Painel Web Administrativo completo (SPA self-contained servida em /admin).
 * Autenticação feita via header x-admin-key salvo no localStorage do navegador.
 */
export function renderAdminDashboardHtml(apiBaseOverride = ''): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Flash Prospector — Painel Administrativo</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #090b10;
      --surface: #111520;
      --surface-2: #181e2e;
      --border: rgba(255, 255, 255, 0.09);
      --text: #f3f4f6;
      --muted: #9ca3af;
      --primary: #3b82f6;
      --primary-hover: #2563eb;
      --green: #22c55e;
      --amber: #f59e0b;
      --red: #ef4444;
      --purple: #a855f7;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Inter', system-ui, sans-serif;
      background: var(--bg);
      color: var(--text);
      min-height: 100vh;
      line-height: 1.5;
    }
    h1, h2, h3 { font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; letter-spacing: -0.02em; }
    a { color: inherit; text-decoration: none; }
    button, input, select, textarea { font-family: inherit; }
    .hidden { display: none !important; }

    /* Login */
    .login-wrap {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 1.5rem;
      background: radial-gradient(circle at top, #172554 0%, #090b10 60%);
    }
    .login-card {
      width: 100%;
      max-width: 420px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 2rem;
      box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
    }
    .brand-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      font-size: 0.78rem;
      font-weight: 700;
      color: #93c5fd;
      background: rgba(59, 130, 246, 0.14);
      padding: 0.3rem 0.75rem;
      border-radius: 999px;
      margin-bottom: 1rem;
    }

    /* Layout */
    .topbar {
      position: sticky;
      top: 0;
      z-index: 30;
      background: rgba(9, 11, 16, 0.85);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border);
    }
    .topbar-inner {
      max-width: 1320px;
      margin: 0 auto;
      padding: 0.9rem 1.25rem;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }
    .logo { display: flex; align-items: center; gap: 0.65rem; font-weight: 800; font-size: 1.1rem; }
    .logo-dot { width: 10px; height: 10px; border-radius: 999px; background: var(--green); box-shadow: 0 0 12px var(--green); }
    .nav-tabs { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .tab-btn {
      background: transparent;
      border: 1px solid transparent;
      color: var(--muted);
      padding: 0.5rem 0.9rem;
      border-radius: 10px;
      font-size: 0.88rem;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.15s;
    }
    .tab-btn:hover { color: var(--text); background: var(--surface); }
    .tab-btn.active { color: #fff; background: var(--surface-2); border-color: var(--border); }

    .container { max-width: 1320px; margin: 0 auto; padding: 1.5rem 1.25rem 4rem; }

    /* Cards & Controls */
    .grid-kpi {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
      gap: 0.9rem;
      margin-bottom: 1.5rem;
    }
    .kpi {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 16px;
      padding: 1.15rem;
    }
    .kpi-label { font-size: 0.78rem; color: var(--muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; }
    .kpi-val { font-size: 1.85rem; font-weight: 800; margin-top: 0.25rem; }
    .kpi-sub { font-size: 0.78rem; color: var(--muted); margin-top: 0.15rem; }

    .grid-2 { display: grid; grid-template-columns: 1fr; gap: 1.25rem; margin-bottom: 1.5rem; }
    @media (min-width: 960px) { .grid-2 { grid-template-columns: 1.15fr 0.85fr; } }

    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 18px;
      padding: 1.35rem;
      margin-bottom: 1.25rem;
    }
    .panel-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 1rem;
    }
    .panel-title { font-size: 1.05rem; font-weight: 700; }

    .form-row { display: grid; grid-template-columns: 1fr; gap: 0.75rem; margin-bottom: 0.85rem; }
    @media (min-width: 640px) { .form-row.cols-2 { grid-template-columns: 1fr 1fr; } }
    @media (min-width: 768px) { .form-row.cols-3 { grid-template-columns: 1fr 1fr auto; } }

    label.field { display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.82rem; color: var(--muted); font-weight: 600; }
    input[type="text"], input[type="password"], select, textarea {
      width: 100%;
      background: var(--bg);
      border: 1px solid var(--border);
      color: var(--text);
      padding: 0.65rem 0.85rem;
      border-radius: 10px;
      font-size: 0.9rem;
      outline: none;
    }
    input:focus, select:focus, textarea:focus { border-color: var(--primary); }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.45rem;
      border: none;
      border-radius: 10px;
      padding: 0.65rem 1.05rem;
      font-size: 0.86rem;
      font-weight: 700;
      cursor: pointer;
      transition: opacity 0.15s, transform 0.12s;
    }
    .btn:hover { opacity: 0.92; }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-primary { background: var(--primary); color: #fff; }
    .btn-green { background: var(--green); color: #052e16; }
    .btn-ghost { background: var(--surface-2); color: var(--text); border: 1px solid var(--border); }
    .btn-danger { background: rgba(239, 68, 68, 0.16); color: #fca5a5; border: 1px solid rgba(239, 68, 68, 0.3); }
    .btn-sm { padding: 0.4rem 0.7rem; font-size: 0.78rem; border-radius: 8px; }

    /* Table */
    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
    th, td { text-align: left; padding: 0.75rem 0.65rem; border-bottom: 1px solid var(--border); vertical-align: middle; }
    th { color: var(--muted); font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; }
    tr:hover td { background: rgba(255, 255, 255, 0.02); }

    .badge {
      display: inline-block;
      padding: 0.2rem 0.55rem;
      border-radius: 999px;
      font-size: 0.73rem;
      font-weight: 700;
      text-transform: uppercase;
    }
    .st-novo { background: rgba(59, 130, 246, 0.16); color: #93c5fd; }
    .st-enviado { background: rgba(245, 158, 11, 0.16); color: #fcd34d; }
    .st-em_negociacao { background: rgba(168, 85, 247, 0.18); color: #d8b4fe; }
    .st-fechado { background: rgba(34, 197, 94, 0.18); color: #86efac; }
    .st-descartado { background: rgba(239, 68, 68, 0.15); color: #fca5a5; }

    /* Chat Drawer */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(0, 0, 0, 0.7);
      display: flex;
      justify-content: flex-end;
    }
    .drawer {
      width: 100%;
      max-width: 520px;
      background: var(--surface);
      border-left: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .drawer-head {
      padding: 1.1rem 1.25rem;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
    }
    .chat-body {
      flex: 1;
      overflow-y: auto;
      padding: 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 0.7rem;
      background: var(--bg);
    }
    .bubble {
      max-width: 85%;
      padding: 0.7rem 0.9rem;
      border-radius: 14px;
      font-size: 0.86rem;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .bubble.in { align-self: flex-start; background: var(--surface-2); border: 1px solid var(--border); }
    .bubble.out { align-self: flex-end; background: #14532d; border: 1px solid rgba(34, 197, 94, 0.35); color: #ecfdf5; }
    .bubble-time { display: block; font-size: 0.68rem; color: rgba(255, 255, 255, 0.55); margin-top: 0.3rem; }
    .drawer-foot {
      padding: 0.9rem 1.1rem;
      border-top: 1px solid var(--border);
      display: flex;
      gap: 0.6rem;
    }
    .toast {
      position: fixed;
      bottom: 1.25rem;
      right: 1.25rem;
      z-index: 80;
      background: var(--surface-2);
      border: 1px solid var(--border);
      padding: 0.8rem 1.1rem;
      border-radius: 12px;
      font-size: 0.86rem;
      font-weight: 600;
      box-shadow: 0 14px 35px rgba(0, 0, 0, 0.45);
    }
    .qr-box img { max-width: 220px; border-radius: 12px; background: #fff; padding: 8px; margin-top: 0.75rem; }
  </style>
</head>
<body>
  <div id="login-screen" class="login-wrap">
    <div class="login-card">
      <span class="brand-badge">Flash Prospector • Admin</span>
      <h1 style="font-size: 1.45rem; margin-bottom: 0.4rem;">Acessar Painel</h1>
      <p style="color: var(--muted); font-size: 0.88rem; margin-bottom: 1.35rem;">
        Informe sua <code>ADMIN_API_KEY</code> para gerenciar prospecções, leads e conversas do WhatsApp.
      </p>
      <form id="login-form" style="display: grid; gap: 0.9rem;">
        <label class="field">
          Chave Administrativa (x-admin-key)
          <input id="admin-key-input" type="password" placeholder="Cole sua ADMIN_API_KEY" required />
        </label>
        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 0.8rem;">Entrar no Painel</button>
        <p id="login-error" class="hidden" style="color: #fca5a5; font-size: 0.82rem;"></p>
      </form>
    </div>
  </div>

  <div id="app-screen" class="hidden">
    <header class="topbar">
      <div class="topbar-inner">
        <div class="logo">
          <span class="logo-dot"></span>
          <span>Flash Prospector</span>
        </div>
        <nav class="nav-tabs">
          <button class="tab-btn active" data-tab="overview">Visão Geral &amp; Leads</button>
          <button class="tab-btn" data-tab="campaigns">Campanhas &amp; Prospecção</button>
          <button class="tab-btn" data-tab="knowledge">Base RAG (Objeções)</button>
          <button class="tab-btn" data-tab="whatsapp">WhatsApp (Evolution)</button>
        </nav>
        <div style="display: flex; gap: 0.5rem;">
          <button id="btn-refresh" class="btn btn-ghost btn-sm">Atualizar</button>
          <button id="btn-logout" class="btn btn-danger btn-sm">Sair</button>
        </div>
      </div>
    </header>

    <main class="container">
      <!-- KPIs -->
      <section class="grid-kpi" id="kpi-grid">
        <div class="kpi"><div class="kpi-label">Novos (Fila)</div><div class="kpi-val" id="k-novo">-</div></div>
        <div class="kpi"><div class="kpi-label">Enviados</div><div class="kpi-val" id="k-enviado" style="color: var(--amber);">-</div></div>
        <div class="kpi"><div class="kpi-label">Em Negociação</div><div class="kpi-val" id="k-neg" style="color: var(--purple);">-</div></div>
        <div class="kpi"><div class="kpi-label">Fechados</div><div class="kpi-val" id="k-fechado" style="color: var(--green);">-</div></div>
        <div class="kpi"><div class="kpi-label">Disparos Hoje</div><div class="kpi-val" id="k-hoje">-</div><div class="kpi-sub" id="k-limite">Limite: -</div></div>
      </section>

      <!-- TAB: OVERVIEW & LEADS -->
      <section id="tab-overview">
        <div class="grid-2">
          <div class="panel">
            <div class="panel-head">
              <h2 class="panel-title">Prospecção Rápida (SerpAPI Google Maps)</h2>
            </div>
            <form id="quick-prospect-form">
              <div class="form-row cols-2">
                <label class="field">
                  Nicho / Termo
                  <input id="qp-niche" type="text" placeholder="Ex: barbearia, oficina, estética" required />
                </label>
                <label class="field">
                  Cidade / UF
                  <input id="qp-cidade" type="text" placeholder="Ex: João Pessoa - PB" required />
                </label>
              </div>
              <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem;">
                <label style="display: inline-flex; align-items: center; gap: 0.45rem; font-size: 0.84rem; color: var(--muted); cursor: pointer;">
                  <input id="qp-save" type="checkbox" checked />
                  Salvar como campanha recorrente (08h seg-sex)
                </label>
                <button type="submit" class="btn btn-primary" id="qp-submit">Buscar Leads Agora</button>
              </div>
            </form>
            <p id="qp-result" class="hidden" style="margin-top: 0.85rem; font-size: 0.84rem; color: #93c5fd;"></p>
          </div>

          <div class="panel">
            <div class="panel-head">
              <h2 class="panel-title">Disparo Manual &amp; Conexão</h2>
            </div>
            <p style="font-size: 0.86rem; color: var(--muted); margin-bottom: 1rem;">
              O robô dispara automaticamente a cada 12 min (seg–sex, 09h–18h). Você também pode testar 1 disparo imediato da fila abaixo.
            </p>
            <div style="display: flex; flex-wrap: wrap; gap: 0.65rem; align-items: center;">
              <button id="btn-run-outreach" class="btn btn-green">Disparar 1º Contato Agora</button>
              <span id="evo-pill" class="badge st-novo">Evolution: verificando...</span>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Leads Prospectados</h2>
            <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
              <input id="filter-search" type="text" placeholder="Buscar nome, cidade ou telefone..." style="width: 230px;" />
              <select id="filter-status" style="width: 170px;">
                <option value="">Todos os status</option>
                <option value="novo">Novo</option>
                <option value="enviado">Enviado</option>
                <option value="em_negociacao">Em Negociação</option>
                <option value="fechado">Fechado</option>
                <option value="descartado">Descartado</option>
              </select>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Empresa</th>
                  <th>Nicho / Cidade</th>
                  <th>Google</th>
                  <th>WhatsApp</th>
                  <th>Status</th>
                  <th>Site Preview</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody id="leads-tbody"></tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- TAB: CAMPAIGNS -->
      <section id="tab-campaigns" class="hidden">
        <div class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Campanhas Recorrentes (config_campanhas)</h2>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nicho</th>
                  <th>Cidade</th>
                  <th>Ativa</th>
                  <th>Última Execução</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody id="campaigns-tbody"></tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- TAB: KNOWLEDGE BASE -->
      <section id="tab-knowledge" class="hidden">
        <div class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Adicionar Conhecimento / Objeção ao RAG (pgvector)</h2>
          </div>
          <form id="kb-form">
            <div class="form-row cols-2">
              <label class="field">
                Categoria
                <input id="kb-cat" type="text" placeholder="Ex: objecao_prazo" required />
              </label>
              <label class="field">
                Conteúdo / Instrução para a IA
                <input id="kb-content" type="text" placeholder="Ex: Se o cliente perguntar sobre nota fiscal..." required />
              </label>
            </div>
            <button type="submit" class="btn btn-primary" id="kb-submit">Salvar e Gerar Embedding</button>
          </form>
        </div>

        <div class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Itens na Base de Conhecimento</h2>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Categoria</th>
                  <th>Conteúdo</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody id="kb-tbody"></tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- TAB: WHATSAPP -->
      <section id="tab-whatsapp" class="hidden">
        <div class="panel">
          <div class="panel-head">
            <h2 class="panel-title">Status da Instância WhatsApp (Evolution API v2)</h2>
            <button id="btn-check-evo" class="btn btn-primary btn-sm">Atualizar / Gerar QR Code</button>
          </div>
          <p id="evo-detail" style="color: var(--muted); font-size: 0.9rem;">Clique em atualizar para verificar a conexão.</p>
          <div id="evo-qr" class="qr-box"></div>
        </div>
      </section>
    </main>
  </div>

  <!-- CHAT DRAWER -->
  <div id="chat-modal" class="modal-backdrop hidden">
    <div class="drawer">
      <div class="drawer-head">
        <div>
          <h3 id="chat-lead-name" style="font-size: 1.05rem;">Lead</h3>
          <p id="chat-lead-meta" style="font-size: 0.78rem; color: var(--muted);"></p>
        </div>
        <button id="chat-close" class="btn btn-ghost btn-sm">Fechar</button>
      </div>
      <div id="chat-messages" class="chat-body"></div>
      <form id="chat-send-form" class="drawer-foot">
        <input id="chat-input" type="text" placeholder="Enviar mensagem manual pelo WhatsApp..." required />
        <button type="submit" class="btn btn-green">Enviar</button>
      </form>
    </div>
  </div>

  <div id="toast" class="toast hidden"></div>

  <script>
    const API_BASE = ${JSON.stringify(apiBaseOverride)};
    const KEY_STORAGE = 'flashprosp_admin_key';

    let adminKey = localStorage.getItem(KEY_STORAGE) || '';
    let previewDomain = 'preview.siteflash.pro';
    let currentChatLeadId = null;

    const $ = (id) => document.getElementById(id);

    function showToast(msg) {
      const el = $('toast');
      el.textContent = msg;
      el.classList.remove('hidden');
      setTimeout(() => el.classList.add('hidden'), 3600);
    }

    async function api(path, options = {}) {
      const headers = Object.assign({ 'x-admin-key': adminKey }, options.headers || {});
      if (options.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
      const res = await fetch(API_BASE + path, Object.assign({}, options, { headers }));
      if (res.status === 401) {
        localStorage.removeItem(KEY_STORAGE);
        adminKey = '';
        $('app-screen').classList.add('hidden');
        $('login-screen').classList.remove('hidden');
        throw new Error('Chave administrativa inválida.');
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || ('Erro HTTP ' + res.status));
      }
      return data;
    }

    async function loadDashboard() {
      const stats = await api('/api/admin/stats');
      previewDomain = stats.preview_domain || previewDomain;
      $('k-novo').textContent = stats.funil.novo ?? 0;
      $('k-enviado').textContent = stats.funil.enviado ?? 0;
      $('k-neg').textContent = stats.funil.em_negociacao ?? 0;
      $('k-fechado').textContent = stats.funil.fechado ?? 0;
      $('k-hoje').textContent = stats.disparos_hoje ?? 0;
      $('k-limite').textContent = 'Limite diário: ' + (stats.limite_diario ?? 28);

      await Promise.all([loadLeads(), loadEvolution(false)]);
    }

    async function loadLeads() {
      const status = $('filter-status').value;
      const search = $('filter-search').value.trim();
      const qs = new URLSearchParams();
      if (status) qs.set('status', status);
      if (search) qs.set('search', search);
      const data = await api('/api/admin/leads?' + qs.toString());

      const tbody = $('leads-tbody');
      if (!data.leads || data.leads.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="color:var(--muted);text-align:center;padding:2rem;">Nenhum lead encontrado.</td></tr>';
        return;
      }

      tbody.innerHTML = data.leads.map((l) => {
        const proto = (previewDomain.startsWith('localhost') || previewDomain.startsWith('127.0.0.1')) ? 'http://' : 'https://';
        const previewUrl = proto + previewDomain + '/' + encodeURIComponent(l.slug);
        return \`<tr>
          <td><strong>\${escapeHtml(l.nome)}</strong><br><span style="font-size:0.75rem;color:var(--muted);">\${escapeHtml(l.slug)}</span></td>
          <td>\${escapeHtml(l.niche)}<br><span style="font-size:0.75rem;color:var(--muted);">\${escapeHtml(l.cidade || '')}</span></td>
          <td>\${l.rating || '-'} ★<br><span style="font-size:0.75rem;color:var(--muted);">\${l.total_avaliacoes || 0} aval.</span></td>
          <td><code>\${escapeHtml(l.telefone)}</code></td>
          <td>
            <select class="status-sel" data-id="\${l.id}" style="padding:0.35rem 0.5rem;font-size:0.78rem;width:138px;">
              \${['novo','enviado','em_negociacao','fechado','descartado'].map(s => \`<option value="\${s}" \${l.status === s ? 'selected' : ''}>\${s}</option>\`).join('')}
            </select>
          </td>
          <td><a href="\${previewUrl}" target="_blank" class="btn btn-ghost btn-sm">Abrir Site</a></td>
          <td><button class="btn btn-primary btn-sm open-chat-btn" data-id="\${l.id}">Chat (\${l.message_count || 0})</button></td>
        </tr>\`;
      }).join('');

      tbody.querySelectorAll('.status-sel').forEach((sel) => {
        sel.addEventListener('change', async (e) => {
          const id = e.target.getAttribute('data-id');
          try {
            await api('/api/admin/leads/' + id + '/status', {
              method: 'PATCH',
              body: JSON.stringify({ status: e.target.value })
            });
            showToast('Status atualizado!');
            loadDashboard();
          } catch (err) {
            showToast(err.message);
          }
        });
      });

      tbody.querySelectorAll('.open-chat-btn').forEach((btn) => {
        btn.addEventListener('click', () => openChat(btn.getAttribute('data-id')));
      });
    }

    async function loadCampaigns() {
      const data = await api('/api/admin/campaigns');
      const tbody = $('campaigns-tbody');
      if (!data.campaigns || data.campaigns.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="color:var(--muted);text-align:center;padding:1.5rem;">Nenhuma campanha cadastrada.</td></tr>';
        return;
      }
      tbody.innerHTML = data.campaigns.map((c) => \`<tr>
        <td>#\${c.id}</td>
        <td><strong>\${escapeHtml(c.niche)}</strong></td>
        <td>\${escapeHtml(c.cidade)}</td>
        <td><span class="badge \${c.ativo ? 'st-fechado' : 'st-descartado'}">\${c.ativo ? 'Ativa' : 'Pausada'}</span></td>
        <td>\${c.ultima_execucao ? new Date(c.ultima_execucao).toLocaleString('pt-BR') : 'Nunca'}</td>
        <td style="display:flex;gap:0.4rem;">
          <button class="btn btn-ghost btn-sm toggle-camp-btn" data-id="\${c.id}" data-ativo="\${!c.ativo}">\${c.ativo ? 'Pausar' : 'Ativar'}</button>
          <button class="btn btn-primary btn-sm run-camp-btn" data-niche="\${escapeHtml(c.niche)}" data-cidade="\${escapeHtml(c.cidade)}">Rodar</button>
          <button class="btn btn-danger btn-sm del-camp-btn" data-id="\${c.id}">Excluir</button>
        </td>
      </tr>\`).join('');

      tbody.querySelectorAll('.toggle-camp-btn').forEach((b) => {
        b.addEventListener('click', async () => {
          await api('/api/admin/campaigns/' + b.dataset.id, {
            method: 'PATCH',
            body: JSON.stringify({ ativo: b.dataset.ativo === 'true' })
          });
          loadCampaigns();
        });
      });
      tbody.querySelectorAll('.run-camp-btn').forEach((b) => {
        b.addEventListener('click', async () => {
          showToast('Executando busca SerpAPI...');
          const res = await api('/api/admin/prospectar', {
            method: 'POST',
            body: JSON.stringify({ niche: b.dataset.niche, cidade: b.dataset.cidade })
          });
          showToast(res.inseridos + ' novos leads inseridos!');
          loadDashboard();
          loadCampaigns();
        });
      });
      tbody.querySelectorAll('.del-camp-btn').forEach((b) => {
        b.addEventListener('click', async () => {
          await api('/api/admin/campaigns/' + b.dataset.id, { method: 'DELETE' });
          loadCampaigns();
        });
      });
    }

    async function loadKnowledge() {
      const data = await api('/api/admin/knowledge');
      const tbody = $('kb-tbody');
      tbody.innerHTML = (data.items || []).map((k) => \`<tr>
        <td>#\${k.id}</td>
        <td><span class="badge st-novo">\${escapeHtml(k.categoria)}</span></td>
        <td>\${escapeHtml(k.conteudo)}</td>
        <td><button class="btn btn-danger btn-sm del-kb-btn" data-id="\${k.id}">Remover</button></td>
      </tr>\`).join('');

      tbody.querySelectorAll('.del-kb-btn').forEach((b) => {
        b.addEventListener('click', async () => {
          await api('/api/admin/knowledge/' + b.dataset.id, { method: 'DELETE' });
          loadKnowledge();
          showToast('Item removido da base RAG.');
        });
      });
    }

    async function loadEvolution(includeQr) {
      try {
        const evo = await api('/api/admin/evolution?qr=' + (includeQr ? '1' : '0'));
        const pill = $('evo-pill');
        const connected = evo.state === 'open';
        pill.textContent = 'WhatsApp (' + evo.instance + '): ' + evo.state;
        pill.className = 'badge ' + (connected ? 'st-fechado' : 'st-enviado');
        $('evo-detail').textContent = 'Instância "' + evo.instance + '" — Estado atual: ' + evo.state;
        const qrBox = $('evo-qr');
        if (evo.qrcodeBase64) {
          const src = evo.qrcodeBase64.startsWith('data:') ? evo.qrcodeBase64 : ('data:image/png;base64,' + evo.qrcodeBase64);
          qrBox.innerHTML = '<p style="font-size:0.84rem;color:var(--muted);margin-top:0.5rem;">Escaneie no WhatsApp (Aparelhos Conectados):</p><img src="' + src + '" alt="QR Code WhatsApp" />';
        } else if (connected) {
          qrBox.innerHTML = '<p style="color:var(--green);margin-top:0.5rem;font-weight:600;">WhatsApp conectado e pronto para operar!</p>';
        } else {
          qrBox.innerHTML = '';
        }
      } catch (err) {
        $('evo-pill').textContent = 'Evolution: erro';
        $('evo-detail').textContent = err.message;
      }
    }

    async function openChat(leadId) {
      currentChatLeadId = leadId;
      const data = await api('/api/admin/leads/' + leadId + '/messages');
      $('chat-lead-name').textContent = data.lead.nome;
      $('chat-lead-meta').textContent = data.lead.telefone + ' • ' + data.lead.status;
      const box = $('chat-messages');
      box.innerHTML = (data.messages || []).map((m) => \`<div class="bubble \${m.direcao === 'outbound' ? 'out' : 'in'}">\${escapeHtml(m.conteudo)}<span class="bubble-time">\${new Date(m.created_at).toLocaleString('pt-BR')}</span></div>\`).join('') || '<p style="color:var(--muted);text-align:center;">Sem mensagens ainda.</p>';
      $('chat-modal').classList.remove('hidden');
      box.scrollTop = box.scrollHeight;
    }

    function escapeHtml(str) {
      return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }

    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        ['overview', 'campaigns', 'knowledge', 'whatsapp'].forEach((t) => {
          $('tab-' + t).classList.toggle('hidden', btn.dataset.tab !== t);
        });
        if (btn.dataset.tab === 'campaigns') loadCampaigns();
        if (btn.dataset.tab === 'knowledge') loadKnowledge();
        if (btn.dataset.tab === 'whatsapp') loadEvolution(true);
      });
    });

    $('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      adminKey = $('admin-key-input').value.trim();
      $('login-error').classList.add('hidden');
      try {
        await loadDashboard();
        localStorage.setItem(KEY_STORAGE, adminKey);
        $('login-screen').classList.add('hidden');
        $('app-screen').classList.remove('hidden');
      } catch (err) {
        $('login-error').textContent = err.message;
        $('login-error').classList.remove('hidden');
      }
    });

    $('btn-logout').addEventListener('click', () => {
      localStorage.removeItem(KEY_STORAGE);
      location.reload();
    });

    $('btn-refresh').addEventListener('click', () => loadDashboard().then(() => showToast('Atualizado!')));
    $('filter-status').addEventListener('change', loadLeads);
    $('filter-search').addEventListener('input', () => {
      clearTimeout(window.__searchTimer);
      window.__searchTimer = setTimeout(loadLeads, 300);
    });

    $('quick-prospect-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('qp-submit');
      btn.disabled = true;
      btn.textContent = 'Buscando...';
      try {
        const res = await api('/api/admin/prospectar', {
          method: 'POST',
          body: JSON.stringify({
            niche: $('qp-niche').value.trim(),
            cidade: $('qp-cidade').value.trim(),
            salvar_campanha: $('qp-save').checked
          })
        });
        $('qp-result').textContent = \`Retornados: \${res.totalRetornados} | Novos inseridos: \${res.inseridos} | Descartados (com site: \${res.descartadosComSite}, nota: \${res.descartadosRating}, fixo/sem tel: \${res.descartadosTelefone})\`;
        $('qp-result').classList.remove('hidden');
        loadDashboard();
      } catch (err) {
        showToast(err.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Buscar Leads Agora';
      }
    });

    $('btn-run-outreach').addEventListener('click', async () => {
      const btn = $('btn-run-outreach');
      btn.disabled = true;
      try {
        const res = await api('/api/admin/outreach/run', { method: 'POST' });
        showToast(res.sent ? ('Enviado para ' + res.lead_nome) : (res.reason || 'Sem disparo'));
        loadDashboard();
      } catch (err) {
        showToast(err.message);
      } finally {
        btn.disabled = false;
      }
    });

    $('kb-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('kb-submit');
      btn.disabled = true;
      try {
        await api('/api/admin/knowledge', {
          method: 'POST',
          body: JSON.stringify({
            categoria: $('kb-cat').value.trim(),
            conteudo: $('kb-content').value.trim()
          })
        });
        $('kb-cat').value = '';
        $('kb-content').value = '';
        showToast('Item adicionado ao RAG!');
        loadKnowledge();
      } catch (err) {
        showToast(err.message);
      } finally {
        btn.disabled = false;
      }
    });

    $('btn-check-evo').addEventListener('click', () => loadEvolution(true));
    $('chat-close').addEventListener('click', () => $('chat-modal').classList.add('hidden'));

    $('chat-send-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentChatLeadId) return;
      const msg = $('chat-input').value.trim();
      if (!msg) return;
      try {
        await api('/api/admin/leads/' + currentChatLeadId + '/send', {
          method: 'POST',
          body: JSON.stringify({ message: msg })
        });
        $('chat-input').value = '';
        await openChat(currentChatLeadId);
        loadDashboard();
      } catch (err) {
        showToast(err.message);
      }
    });

    // Auto-login se já houver chave salva
    if (adminKey) {
      loadDashboard()
        .then(() => {
          $('login-screen').classList.add('hidden');
          $('app-screen').classList.remove('hidden');
        })
        .catch(() => {
          $('login-screen').classList.remove('hidden');
        });
    }
  </script>
</body>
</html>`;
}
