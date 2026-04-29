/**
 * LinkForge — Your Link-in-Bio Builder
 * Plain HTML/CSS/JS, localStorage, no frameworks
 */

(function() {
  'use strict';

  // ================================================
  // STATE & CONSTANTS
  // ================================================
  
  const STORAGE_KEY = 'linkforge_profile';
  const ANALYTICS_KEY = 'linkforge_analytics';
  
  let currentTemplate = 'dark';
  let editingLinkIndex = null;
  
  // Default demo data
  const DEFAULT_PROFILE = {
    name: 'Alexandru Munteanu',
    bio: 'Content Creator & Digital Nomad 📍 Bucharest | Tech reviews, travel vlogs & life hacks',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex&backgroundColor=c0aede',
    template: 'dark'
  };
  
  const DEFAULT_LINKS = [
    { id: 1, title: 'Latest YouTube Video', url: 'https://youtube.com', icon: '📺' },
    { id: 2, title: 'Follow on Instagram', url: 'https://instagram.com', icon: '📸' },
    { id: 3, title: 'My Twitter / X', url: 'https://twitter.com', icon: '🐦' },
    { id: 4, title: 'Join My Discord', url: 'https://discord.com', icon: '🎮' },
    { id: 5, title: 'Buy Me a Coffee', url: 'https://buymeacoffee.com', icon: '☕' }
  ];
  
  // ================================================
  // DOM ELEMENTS
  // ================================================
  
  const $ = (id) => document.getElementById(id);
  
  const elements = {
    // Editor
    editName: $('edit-name'),
    editBio: $('edit-bio'),
    editAvatar: $('edit-avatar'),
    linksList: $('links-list'),
    addLinkBtn: $('add-link-btn'),
    exportBtn: $('export-btn'),
    importBtn: $('import-btn'),
    importFile: $('import-file'),
    viewPageBtn: $('view-page-btn'),
    analyticsBadge: $('analytics-badge'),
    
    // Modal
    linkModal: $('link-modal'),
    modalTitle: $('modal-title'),
    linkTitle: $('link-title'),
    linkUrl: $('link-url'),
    linkIcon: $('link-icon'),
    modalCancel: $('modal-cancel'),
    modalSave: $('modal-save'),
    
    // Viewer
    viewerMode: $('viewer-mode'),
    editorMode: $('editor-mode'),
    viewerAvatar: $('viewer-avatar'),
    viewerName: $('viewer-name'),
    viewerBio: $('viewer-bio'),
    viewerLinks: $('viewer-links'),
    backToEditor: $('back-to-editor'),
    
    // Analytics
    analyticsPanel: $('analytics-panel'),
    analyticsList: $('analytics-list'),
    resetAnalytics: $('reset-analytics'),
    
    // Preview
    previewFrame: $('preview-frame'),
    
    // Templates
    templateBtns: document.querySelectorAll('.template-btn')
  };
  
  // ================================================
  // PROFILE MANAGEMENT
  // ================================================
  
  function loadProfile() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Failed to load profile:', e);
    }
    return { ...DEFAULT_PROFILE, links: [...DEFAULT_LINKS] };
  }
  
  function saveProfile(profile) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch (e) {
      console.warn('Failed to save profile:', e);
    }
  }
  
  function loadAnalytics() {
    try {
      const stored = localStorage.getItem(ANALYTICS_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Failed to load analytics:', e);
    }
    return {};
  }
  
  function saveAnalytics(analytics) {
    try {
      localStorage.setItem(ANALYTICS_KEY, JSON.stringify(analytics));
    } catch (e) {
      console.warn('Failed to save analytics:', e);
    }
  }
  
  // ================================================
  // RENDER FUNCTIONS
  // ================================================
  
  function renderEditor() {
    const profile = loadProfile();
    
    // Fill form
    elements.editName.value = profile.name || '';
    elements.editBio.value = profile.bio || '';
    elements.editAvatar.value = profile.avatar || '';
    currentTemplate = profile.template || 'dark';
    
    // Update template buttons
    elements.templateBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.template === currentTemplate);
    });
    
    // Render links list
    renderLinksList(profile.links || []);
    
    // Update analytics badge
    const analytics = loadAnalytics();
    const totalClicks = Object.values(analytics).reduce((sum, c) => sum + c, 0);
    elements.analyticsBadge.textContent = `📊 ${totalClicks} clicks`;
    
    // Render preview
    renderPreview(profile);
  }
  
  function renderLinksList(links) {
    elements.linksList.innerHTML = '';
    
    links.forEach((link, index) => {
      const analytics = loadAnalytics();
      const clicks = analytics[link.id] || 0;
      
      const div = document.createElement('div');
      div.className = 'link-item';
      div.innerHTML = `
        <span class="link-icon">${link.icon}</span>
        <div class="link-info">
          <div class="link-title">${escapeHtml(link.title)}</div>
          <div class="link-url">${escapeHtml(link.url)}</div>
        </div>
        ${clicks > 0 ? `<span class="link-clicks">${clicks} clicks</span>` : ''}
        <button class="link-delete" data-index="${index}" title="Delete link">✕</button>
      `;
      
      // Click to edit
      div.querySelector('.link-info').addEventListener('click', () => openLinkModal(index));
      
      // Delete button
      div.querySelector('.link-delete').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteLink(index);
      });
      
      elements.linksList.appendChild(div);
    });
  }
  
  function renderPreview(profile) {
    const links = profile.links || [];
    
    // Create preview card
    let html = `
      <div class="preview-card" data-template="${currentTemplate}">
        <div class="preview-avatar-wrap">
          <img class="preview-avatar" src="${escapeHtml(profile.avatar || '')}" alt="Avatar" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2280%22>👤</text></svg>'">
        </div>
        <h2 class="preview-name">${escapeHtml(profile.name || 'Your Name')}</h2>
        <p class="preview-bio">${escapeHtml(profile.bio || 'Your bio here...')}</p>
        <div class="preview-links">
    `;
    
    links.forEach(link => {
      html += `
        <a href="#" class="preview-link" data-url="${escapeHtml(link.url)}" data-id="${link.id}">
          <span class="preview-link-icon">${link.icon}</span>
          <span class="preview-link-text">${escapeHtml(link.title)}</span>
        </a>
      `;
    });
    
    html += '</div></div>';
    elements.previewFrame.innerHTML = html;
    
    // Add click handlers for analytics (in preview)
    elements.previewFrame.querySelectorAll('.preview-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const id = parseInt(link.dataset.id);
        trackClick(id);
        // In preview mode, don't navigate
      });
    });
  }
  
  function renderViewer(profile) {
    const links = profile.links || [];
    
    // Apply template to body
    document.body.setAttribute('data-template', currentTemplate);
    
    elements.viewerAvatar.src = profile.avatar || '';
    elements.viewerAvatar.onerror = function() {
      this.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="80">👤</text></svg>';
    };
    elements.viewerName.textContent = profile.name || 'Your Name';
    elements.viewerBio.textContent = profile.bio || 'Your bio here...';
    
    let html = '';
    links.forEach(link => {
      html += `
        <a href="${escapeHtml(link.url)}" class="viewer-link" target="_blank" rel="noopener" data-id="${link.id}">
          <span class="viewer-link-icon">${link.icon}</span>
          <span>${escapeHtml(link.title)}</span>
        </a>
      `;
    });
    elements.viewerLinks.innerHTML = html;
    
    // Add click tracking
    elements.viewerLinks.querySelectorAll('.viewer-link').forEach(link => {
      link.addEventListener('click', () => {
        const id = parseInt(link.dataset.id);
        trackClick(id);
      });
    });
  }
  
  // ================================================
  // ANALYTICS
  // ================================================
  
  function trackClick(linkId) {
    const analytics = loadAnalytics();
    analytics[linkId] = (analytics[linkId] || 0) + 1;
    saveAnalytics(analytics);
    
    // Update badge
    const totalClicks = Object.values(analytics).reduce((sum, c) => sum + c, 0);
    elements.analyticsBadge.textContent = `📊 ${totalClicks} clicks`;
    
    // Re-render links list to show updated counts
    const profile = loadProfile();
    renderLinksList(profile.links || []);
  }
  
  function renderAnalytics() {
    const profile = loadProfile();
    const analytics = loadAnalytics();
    const links = profile.links || [];
    
    let html = '';
    links.forEach(link => {
      const clicks = analytics[link.id] || 0;
      html += `
        <div class="analytics-item">
          <span class="analytics-item-icon">${link.icon}</span>
          <div class="analytics-item-info">
            <div class="analytics-item-title">${escapeHtml(link.title)}</div>
          </div>
          <span class="analytics-item-clicks">${clicks} clicks</span>
        </div>
      `;
    });
    
    elements.analyticsList.innerHTML = html || '<p style="color:var(--text-secondary)">No clicks yet</p>';
  }
  
  // ================================================
  // LINK MODAL
  // ================================================
  
  function openLinkModal(index = null) {
    editingLinkIndex = index;
    const profile = loadProfile();
    const links = profile.links || [];
    
    if (index !== null && links[index]) {
      elements.modalTitle.textContent = 'Edit Link';
      elements.linkTitle.value = links[index].title;
      elements.linkUrl.value = links[index].url;
      elements.linkIcon.value = links[index].icon;
    } else {
      elements.modalTitle.textContent = 'Add Link';
      elements.linkTitle.value = '';
      elements.linkUrl.value = '';
      elements.linkIcon.value = '🔗';
    }
    
    elements.linkModal.classList.remove('hidden');
    elements.linkTitle.focus();
  }
  
  function closeLinkModal() {
    elements.linkModal.classList.add('hidden');
    editingLinkIndex = null;
  }
  
  function saveLink() {
    const title = elements.linkTitle.value.trim();
    const url = elements.linkUrl.value.trim();
    const icon = elements.linkIcon.value.trim() || '🔗';
    
    if (!title || !url) {
      alert('Please fill in title and URL');
      return;
    }
    
    if (!isValidUrl(url)) {
      alert('Please enter a valid URL');
      return;
    }
    
    const profile = loadProfile();
    const links = profile.links || [];
    
    if (editingLinkIndex !== null) {
      links[editingLinkIndex] = { ...links[editingLinkIndex], title, url, icon };
    } else {
      links.push({
        id: Date.now(),
        title,
        url,
        icon
      });
    }
    
    profile.links = links;
    saveProfile(profile);
    
    closeLinkModal();
    renderEditor();
  }
  
  function deleteLink(index) {
    if (!confirm('Delete this link?')) return;
    
    const profile = loadProfile();
    profile.links.splice(index, 1);
    saveProfile(profile);
    renderEditor();
  }
  
  // ================================================
  // IMPORT / EXPORT
  // ================================================
  
  function exportProfile() {
    const profile = loadProfile();
    const analytics = loadAnalytics();
    
    const data = {
      profile,
      analytics,
      exportedAt: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `linkforge-backup-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
  
  function importProfile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        
        if (data.profile) {
          saveProfile(data.profile);
        }
        
        if (data.analytics) {
          saveAnalytics(data.analytics);
        }
        
        alert('Profile imported successfully!');
        renderEditor();
      } catch (err) {
        alert('Failed to import: Invalid file format');
      }
    };
    reader.readAsText(file);
  }
  
  // ================================================
  // VIEWER / EDITOR TOGGLE
  // ================================================
  
  function showViewer() {
    const profile = loadProfile();
    renderViewer(profile);
    elements.viewerMode.classList.remove('hidden');
    elements.editorMode.classList.add('hidden');
  }
  
  function showEditor() {
    elements.viewerMode.classList.add('hidden');
    elements.editorMode.classList.remove('hidden');
    document.body.removeAttribute('data-template');
    renderEditor();
  }
  
  // ================================================
  // UTILITIES
  // ================================================
  
  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
  
  function isValidUrl(string) {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  }
  
  // ================================================
  // EVENT LISTENERS
  // ================================================
  
  function initEventListeners() {
    // Profile fields auto-save
    elements.editName.addEventListener('input', debounce(saveProfileFromForm, 500));
    elements.editBio.addEventListener('input', debounce(saveProfileFromForm, 500));
    elements.editAvatar.addEventListener('input', debounce(saveProfileFromForm, 500));
    
    // Add link button
    elements.addLinkBtn.addEventListener('click', () => openLinkModal());
    
    // Modal controls
    elements.modalCancel.addEventListener('click', closeLinkModal);
    elements.modalSave.addEventListener('click', saveLink);
    
    // Close modal on backdrop click
    elements.linkModal.addEventListener('click', (e) => {
      if (e.target === elements.linkModal) closeLinkModal();
    });
    
    // Template buttons
    elements.templateBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        currentTemplate = btn.dataset.template;
        elements.templateBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const profile = loadProfile();
        profile.template = currentTemplate;
        saveProfile(profile);
        
        renderPreview(profile);
      });
    });
    
    // Import / Export
    elements.exportBtn.addEventListener('click', exportProfile);
    elements.importBtn.addEventListener('click', () => elements.importFile.click());
    elements.importFile.addEventListener('change', (e) => {
      if (e.target.files[0]) {
        importProfile(e.target.files[0]);
        e.target.value = '';
      }
    });
    
    // View page button
    elements.viewPageBtn.addEventListener('click', showViewer);
    
    // Back to editor
    elements.backToEditor.addEventListener('click', showEditor);
    
    // Analytics panel toggle
    elements.analyticsBadge.addEventListener('click', () => {
      elements.analyticsPanel.classList.toggle('hidden');
      if (!elements.analyticsPanel.classList.contains('hidden')) {
        renderAnalytics();
      }
    });
    
    // Reset analytics
    elements.resetAnalytics.addEventListener('click', () => {
      if (confirm('Reset all analytics data?')) {
        saveAnalytics({});
        renderAnalytics();
        elements.analyticsBadge.textContent = '📊 0 clicks';
        renderEditor();
      }
    });
    
    // Close analytics panel
    elements.analyticsPanel.addEventListener('click', (e) => {
      if (e.target === elements.analyticsPanel) {
        elements.analyticsPanel.classList.add('hidden');
      }
    });
    
    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeLinkModal();
        elements.analyticsPanel.classList.add('hidden');
      }
    });
  }
  
  function saveProfileFromForm() {
    const profile = loadProfile();
    profile.name = elements.editName.value;
    profile.bio = elements.editBio.value;
    profile.avatar = elements.editAvatar.value;
    saveProfile(profile);
    renderPreview(profile);
  }
  
  function debounce(fn, delay) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => fn.apply(this, args), delay);
    };
  }
  
  // ================================================
  // INIT
  // ================================================
  
  function init() {
    initEventListeners();
    renderEditor();
  }
  
  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();