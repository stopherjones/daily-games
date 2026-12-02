(function () {
  // ── Application State ──────────────────────────────────────────────────────
  let gamesData = []; // Populated asynchronously via fetch

  // ── Core Engine Init ───────────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    loadGamesDataset();
  });

  // ── Asynchronous Data Loading ──────────────────────────────────────────────
  async function loadGamesDataset() {
    const grid = document.getElementById('games-grid');
    try {
      const response = await fetch('games.json');
      if (!response.ok) {
        throw new Error(`HTTP error status code: ${response.status}`);
      }
      gamesData = await response.json();
      
      initEventListeners();
      renderGrid();
    } catch (error) {
      console.error('Failed to load games data:', error);
      if (grid) {
        grid.innerHTML = `
          <div class="empty" style="color: #ff6b6b;">
            <p><strong>Initialization Error:</strong> Could not load games data matrix.</p>
            <p style="font-size: 0.8rem; margin-top: 8px; color: var(--muted);">
              Ensure you are running a local web server environment rather than double-clicking the raw HTML file.
            </p>
          </div>`;
      }
    }
  }

  // ── Setup Event Binding ────────────────────────────────────────────────────
  function initEventListeners() {
    const grid = document.getElementById('games-grid');
    if (grid) {
      grid.addEventListener('click', event => {
        if (!(event.target instanceof Element)) return;
        const link = event.target.closest('.game-title-link');
        if (!link || !grid.contains(link)) return;

        const gameId = link.getAttribute('data-game-id');
        if (gameId) {
          window.AppEngine.trackClick(gameId);
          window.setTimeout(renderGrid, 0);
        }
      });
    }
  }

  // ── Rendering ────────────────────────────────────────────────────────────
  function renderGrid() {
    const grid = document.getElementById('games-grid');
    if (!grid) return;

    const sortedGames = [...gamesData].sort((a, b) => {
      const aPlays = parseInt(localStorage.getItem(`clicks_${a.id}`), 10) || 0;
      const bPlays = parseInt(localStorage.getItem(`clicks_${b.id}`), 10) || 0;
      return bPlays - aPlays || a.name.localeCompare(b.name);
    });

    if (sortedGames.length === 0) {
      grid.innerHTML = `<div class="empty"><p>No games are available.</p></div>`;
      return;
    }

    grid.innerHTML = sortedGames.map(game => {
      const isCompleted = localStorage.getItem(`completed_${game.id}`) === 'true';
      const clickCount = localStorage.getItem(`clicks_${game.id}`) || 0;
      const lastPlayedValue = localStorage.getItem(`lastPlayed_${game.id}`);
      const lastPlayedText = lastPlayedValue ? formatLastPlayed(lastPlayedValue) : 'Never';
      
      return `
        <article class="game-card ${isCompleted ? 'state-completed' : ''}" 
                 id="card-${game.id}">
          <div class="card-header">
            <div>
              <h3><a href="${escAttr(game.url)}" target="_blank" rel="noopener noreferrer" class="game-title-link" data-game-id="${escAttr(game.id)}">${escHtml(game.name)}</a></h3>
            </div>
          </div>
          <p class="card-desc">${escHtml(game.description)}</p>
          <div class="card-footer">
            <div class="card-stats">
              <div class="click-counter-badge">
                ⚡ Played: <span id="count-val-${game.id}">${clickCount}</span> times
              </div>
              <div class="click-counter-badge">
                🕒 Last played: ${escHtml(lastPlayedText)}
              </div>
            </div>
            <button class="btn-status-toggle ${isCompleted ? 'completed' : ''}" 
                    onclick="window.AppEngine.toggleComplete('${game.id}')">
              ${isCompleted ? 'Done ✓' : 'Mark Done'}
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  function formatLastPlayed(value) {
    try {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return '—';
      return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (err) {
      return '—';
    }
  }

  // ── Global Namespace Bridging ─────────────────────────────────────────────
  window.AppEngine = {
    toggleComplete: function(id) {
      const completedKey = `completed_${id}`;
      const currentState = localStorage.getItem(completedKey) === 'true';
      localStorage.setItem(completedKey, !currentState);

      renderGrid();
    },
    trackClick: function(id) {
      const key = `clicks_${id}`;
      let currentClicks = parseInt(localStorage.getItem(key)) || 0;
      currentClicks++;
      localStorage.setItem(key, currentClicks);
      localStorage.setItem(`lastPlayed_${id}`, new Date().toISOString());
    }
  };

  // ── Utilities ─────────────────────────────────────────────────────────────
  function escHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function escAttr(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

})();
