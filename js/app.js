/**
 * QuantContests - Finance & Quant Competitions Dashboard
 * Main application logic
 */

class QuantContests {
    constructor() {
        this.competitions = window.COMPETITIONS || [];
        this.platforms = window.PLATFORMS || {};
        this.categories = window.CATEGORIES || {};
        this.filteredCompetitions = [...this.competitions];
        this.currentView = 'grid';
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.loadTheme();
        this.renderCompetitions();
        this.renderPlatforms();
        this.updateStats();
        this.hideLoading();
    }
    
    bindEvents() {
        // Theme toggle
        const themeToggle = document.getElementById('themeToggle');
        themeToggle?.addEventListener('click', () => this.toggleTheme());
        
        // Search
        const searchInput = document.getElementById('searchInput');
        searchInput?.addEventListener('input', (e) => this.handleSearch(e.target.value));
        
        const clearSearch = document.getElementById('clearSearch');
        clearSearch?.addEventListener('click', () => {
            searchInput.value = '';
            this.handleSearch('');
        });
        
        // Filters
        const filters = ['categoryFilter', 'platformFilter', 'statusFilter', 'prizeFilter', 'sortFilter'];
        filters.forEach(id => {
            const element = document.getElementById(id);
            element?.addEventListener('change', () => this.applyFilters());
        });
        
        // Reset filters
        const resetBtn = document.getElementById('resetFilters');
        resetBtn?.addEventListener('click', () => this.resetFilters());
        
        // View toggle
        const viewBtns = document.querySelectorAll('.view-btn');
        viewBtns.forEach(btn => {
            btn.addEventListener('click', () => this.toggleView(btn.dataset.view));
        });
        
        // Modal
        const modal = document.getElementById('competitionModal');
        const modalOverlay = modal?.querySelector('.modal-overlay');
        const modalClose = modal?.querySelector('.modal-close');
        
        modalOverlay?.addEventListener('click', () => this.closeModal());
        modalClose?.addEventListener('click', () => this.closeModal());
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') this.closeModal();
        });
        
        // Newsletter form
        const newsletterForm = document.getElementById('newsletterForm');
        newsletterForm?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleNewsletter(e.target);
        });
    }
    
    // Theme Management
    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        this.updateThemeIcon(savedTheme);
    }
    
    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        this.updateThemeIcon(newTheme);
    }
    
    updateThemeIcon(theme) {
        const icon = document.querySelector('#themeToggle i');
        if (icon) {
            icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }
    }
    
    // Search and Filtering
    handleSearch(query) {
        this.applyFilters();
    }
    
    applyFilters() {
        const searchQuery = document.getElementById('searchInput')?.value.toLowerCase() || '';
        const category = document.getElementById('categoryFilter')?.value || 'all';
        const platform = document.getElementById('platformFilter')?.value || 'all';
        const status = document.getElementById('statusFilter')?.value || 'all';
        const prize = document.getElementById('prizeFilter')?.value || 'all';
        const sort = document.getElementById('sortFilter')?.value || 'deadline';
        
        // Filter competitions
        this.filteredCompetitions = this.competitions.filter(comp => {
            // Search filter
            if (searchQuery) {
                const searchFields = [
                    comp.title,
                    comp.description,
                    comp.tags.join(' '),
                    this.platforms[comp.platform]?.name || ''
                ].join(' ').toLowerCase();
                
                if (!searchFields.includes(searchQuery)) return false;
            }
            
            // Category filter
            if (category !== 'all' && !comp.category.includes(category)) return false;
            
            // Platform filter
            if (platform !== 'all' && comp.platform !== platform) return false;
            
            // Status filter
            if (status !== 'all' && comp.status !== status) return false;
            
            // Prize filter
            if (prize !== 'all') {
                const minPrize = parseInt(prize);
                if (comp.prizeValue < minPrize) return false;
            }
            
            return true;
        });
        
        // Sort competitions
        this.sortCompetitions(sort);
        
        // Update UI
        this.renderCompetitions();
        this.updateActiveFilters();
        this.updateCompetitionCount();
    }
    
    sortCompetitions(sortBy) {
        switch (sortBy) {
            case 'deadline':
                this.filteredCompetitions.sort((a, b) => {
                    if (!a.deadline) return 1;
                    if (!b.deadline) return -1;
                    return new Date(a.deadline) - new Date(b.deadline);
                });
                break;
            case 'prize-high':
                this.filteredCompetitions.sort((a, b) => b.prizeValue - a.prizeValue);
                break;
            case 'prize-low':
                this.filteredCompetitions.sort((a, b) => a.prizeValue - b.prizeValue);
                break;
            case 'newest':
                this.filteredCompetitions.sort((a, b) => b.teams - a.teams);
                break;
        }
    }
    
    resetFilters() {
        document.getElementById('searchInput').value = '';
        document.getElementById('categoryFilter').value = 'all';
        document.getElementById('platformFilter').value = 'all';
        document.getElementById('statusFilter').value = 'all';
        document.getElementById('prizeFilter').value = 'all';
        document.getElementById('sortFilter').value = 'deadline';
        
        this.filteredCompetitions = [...this.competitions];
        this.renderCompetitions();
        this.updateActiveFilters();
        this.updateCompetitionCount();
    }
    
    updateActiveFilters() {
        const container = document.getElementById('activeFilters');
        if (!container) return;
        
        const filters = [];
        const category = document.getElementById('categoryFilter')?.value;
        const platform = document.getElementById('platformFilter')?.value;
        const status = document.getElementById('statusFilter')?.value;
        const prize = document.getElementById('prizeFilter')?.value;
        
        if (category !== 'all') {
            filters.push({ type: 'category', label: this.categories[category]?.name || category });
        }
        if (platform !== 'all') {
            filters.push({ type: 'platform', label: this.platforms[platform]?.name || platform });
        }
        if (status !== 'all') {
            filters.push({ type: 'status', label: status.charAt(0).toUpperCase() + status.slice(1) });
        }
        if (prize !== 'all') {
            filters.push({ type: 'prize', label: `$${parseInt(prize).toLocaleString()}+` });
        }
        
        container.innerHTML = filters.map(f => `
            <span class="filter-tag">
                ${f.label}
                <button onclick="app.removeFilter('${f.type}')" aria-label="Remove filter">
                    <i class="fas fa-times"></i>
                </button>
            </span>
        `).join('');
    }
    
    removeFilter(type) {
        const filterMap = {
            category: 'categoryFilter',
            platform: 'platformFilter',
            status: 'statusFilter',
            prize: 'prizeFilter'
        };
        
        const element = document.getElementById(filterMap[type]);
        if (element) {
            element.value = 'all';
            this.applyFilters();
        }
    }
    
    // View Toggle
    toggleView(view) {
        this.currentView = view;
        
        const viewBtns = document.querySelectorAll('.view-btn');
        viewBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.view === view);
        });
        
        const grid = document.getElementById('competitionsGrid');
        if (grid) {
            grid.classList.toggle('list-view', view === 'list');
        }
    }
    
    // Render Functions
    renderCompetitions() {
        const container = document.getElementById('competitionsGrid');
        if (!container) return;
        
        if (this.filteredCompetitions.length === 0) {
            container.innerHTML = '';
            document.getElementById('noResults').style.display = 'block';
            return;
        }
        
        document.getElementById('noResults').style.display = 'none';
        
        container.innerHTML = this.filteredCompetitions.map(comp => this.createCompetitionCard(comp)).join('');
    }
    
    createCompetitionCard(competition) {
        const platform = this.platforms[competition.platform] || {};
        const deadlineClass = competition.status === 'ending-soon' ? 'urgent' : '';
        const prizeClass = competition.prizeType === 'crypto' ? 'crypto' : '';
        
        return `
            <article class="competition-card" onclick="app.openModal('${competition.id}')">
                <div class="card-header">
                    <div class="platform-badge">
                        ${platform.icon?.startsWith('http') 
                            ? `<img src="${platform.icon}" alt="${platform.name}">`
                            : `<span>${platform.icon || '🏆'}</span>`
                        }
                        ${platform.name || competition.platform}
                    </div>
                    <span class="status-badge ${competition.status}">${this.formatStatus(competition.status)}</span>
                </div>
                <div class="card-body">
                    <h3 class="card-title">${competition.title}</h3>
                    <p class="card-description">${competition.description}</p>
                    <div class="card-tags">
                        ${competition.tags.slice(0, 4).map(tag => `<span class="tag">${tag}</span>`).join('')}
                    </div>
                    <div class="card-meta">
                        <div class="prize ${prizeClass}">
                            <i class="fas fa-trophy"></i>
                            ${competition.prize}
                        </div>
                        <div class="deadline ${deadlineClass}">
                            <i class="fas fa-clock"></i>
                            ${competition.deadlineText}
                        </div>
                    </div>
                </div>
            </article>
        `;
    }
    
    formatStatus(status) {
        const statusMap = {
            active: 'Active',
            upcoming: 'Upcoming',
            ongoing: 'Ongoing',
            'ending-soon': 'Ending Soon'
        };
        return statusMap[status] || status;
    }
    
    renderPlatforms() {
        const container = document.getElementById('platformsGrid');
        if (!container) return;
        
        const platformsWithCount = Object.entries(this.platforms).map(([key, platform]) => {
            const count = this.competitions.filter(c => c.platform === key).length;
            return { key, ...platform, count };
        }).filter(p => p.count > 0);
        
        container.innerHTML = platformsWithCount.map(platform => `
            <div class="platform-card">
                <div class="platform-icon" style="background: ${platform.color}">
                    ${platform.icon?.startsWith('http') 
                        ? `<img src="${platform.icon}" alt="${platform.name}" style="width: 40px; height: 40px;">`
                        : platform.icon || '🏆'
                    }
                </div>
                <h3>${platform.name}</h3>
                <p>${platform.description}</p>
                <div class="platform-stats">
                    <div class="platform-stat">
                        <span class="platform-stat-value">${platform.count}</span>
                        <span class="platform-stat-label">Competitions</span>
                    </div>
                </div>
                <a href="${platform.url}" target="_blank" class="btn btn-outline" style="margin-top: 1rem;">
                    Visit Platform
                    <i class="fas fa-external-link-alt"></i>
                </a>
            </div>
        `).join('');
    }
    
    // Statistics
    updateStats() {
        const activeComps = this.competitions.filter(c => c.status !== 'ended').length;
        const totalPrize = this.competitions.reduce((sum, c) => sum + (c.prizeValue || 0), 0);
        const platformCount = new Set(this.competitions.map(c => c.platform)).size;
        
        this.animateNumber('totalCompetitions', activeComps);
        this.animateNumber('totalPrize', totalPrize, true);
        this.animateNumber('totalPlatforms', platformCount);
    }
    
    animateNumber(elementId, target, isCurrency = false) {
        const element = document.getElementById(elementId);
        if (!element) return;
        
        const duration = 1000;
        const start = 0;
        const startTime = performance.now();
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            const easeOutQuart = 1 - Math.pow(1 - progress, 4);
            const current = Math.floor(start + (target - start) * easeOutQuart);
            
            if (isCurrency) {
                element.textContent = '$' + current.toLocaleString();
            } else {
                element.textContent = current.toLocaleString();
            }
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        requestAnimationFrame(animate);
    }
    
    updateCompetitionCount() {
        const countElement = document.getElementById('competitionCount');
        if (countElement) {
            countElement.textContent = `(${this.filteredCompetitions.length})`;
        }
    }
    
    // Modal
    openModal(competitionId) {
        const competition = this.competitions.find(c => c.id === competitionId);
        if (!competition) return;
        
        const platform = this.platforms[competition.platform] || {};
        const modalBody = document.getElementById('modalBody');
        
        modalBody.innerHTML = `
            <h2>${competition.title}</h2>
            <div class="modal-meta">
                <div class="platform-badge">
                    ${platform.icon?.startsWith('http') 
                        ? `<img src="${platform.icon}" alt="${platform.name}">`
                        : `<span>${platform.icon || '🏆'}</span>`
                    }
                    ${platform.name || competition.platform}
                </div>
                <span class="status-badge ${competition.status}">${this.formatStatus(competition.status)}</span>
            </div>
            <p class="modal-description">${competition.description}</p>
            <div class="modal-details">
                <div class="detail-row">
                    <span class="detail-label">Prize Pool</span>
                    <span class="detail-value">${competition.prize}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Deadline</span>
                    <span class="detail-value">${competition.deadlineText}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Participants</span>
                    <span class="detail-value">${competition.teams?.toLocaleString() || 'N/A'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Difficulty</span>
                    <span class="detail-value">${competition.difficulty || 'N/A'}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Categories</span>
                    <span class="detail-value">${competition.category.map(c => this.categories[c]?.name || c).join(', ')}</span>
                </div>
            </div>
            <div class="card-tags" style="margin-bottom: 1.5rem;">
                ${competition.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
            </div>
            <div class="modal-actions">
                <a href="${competition.url}" target="_blank" class="btn btn-primary">
                    <i class="fas fa-external-link-alt"></i>
                    View Competition
                </a>
                <button class="btn btn-secondary" onclick="app.closeModal()">
                    Close
                </button>
            </div>
        `;
        
        const modal = document.getElementById('competitionModal');
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
    
    closeModal() {
        const modal = document.getElementById('competitionModal');
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
    
    // Newsletter
    handleNewsletter(form) {
        const email = form.querySelector('input[type="email"]').value;
        alert(`Thanks for subscribing with ${email}! You'll receive updates about new quant competitions.`);
        form.reset();
    }
    
    // Loading
    hideLoading() {
        const loading = document.getElementById('loading');
        if (loading) {
            setTimeout(() => {
                loading.style.display = 'none';
            }, 500);
        }
    }
}

// Initialize app
let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new QuantContests();
});

// Expose for global access
window.app = app;
