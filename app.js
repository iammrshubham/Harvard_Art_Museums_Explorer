// Harvard Art Museums Explorer - JavaScript

class HarvardArtExplorer {
    constructor() {
        this.apiBaseUrl = 'https://api.harvardartmuseums.org';
        this.currentCategory = 'object';
        this.currentPage = 1;
        this.pageSize = 20;
        this.totalResults = 0;
        this.totalPages = 0;
        this.searchQuery = '';
        this.sortBy = '';
        this.apiKey = '';
        this.isLoading = false;

        // API endpoints configuration
        this.endpoints = [
            {name: "Objects", endpoint: "object", description: "Artworks and artifacts", icon: "🎨"},
            {name: "People", endpoint: "person", description: "Artists and makers", icon: "👤"},
            {name: "Exhibitions", endpoint: "exhibition", description: "Past and current exhibitions", icon: "🏛️"},
            {name: "Publications", endpoint: "publication", description: "Related publications", icon: "📚"},
            {name: "Galleries", endpoint: "gallery", description: "Museum galleries", icon: "🏢"},
            {name: "Classifications", endpoint: "classification", description: "Artwork types", icon: "📋"},
            {name: "Cultures", endpoint: "culture", description: "Cultural origins", icon: "🌍"},
            {name: "Mediums", endpoint: "medium", description: "Materials used", icon: "🎭"},
            {name: "Periods", endpoint: "period", description: "Time periods", icon: "⏰"},
            {name: "Places", endpoint: "place", description: "Geographic locations", icon: "📍"},
            {name: "Techniques", endpoint: "technique", description: "Artistic techniques", icon: "🔧"}
        ];

        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderCategories();
        this.showWelcomeMessage();
    }

    setupEventListeners() {
        // API Key management
        const apiKeyInput = document.getElementById('apiKey');
        const toggleApiKey = document.getElementById('toggleApiKey');
        
        apiKeyInput.addEventListener('input', (e) => {
            this.apiKey = e.target.value.trim();
            if (this.apiKey) {
                this.hideWelcomeMessage();
                this.loadData();
            }
        });

        toggleApiKey.addEventListener('click', () => {
            const input = document.getElementById('apiKey');
            if (input.type === 'password') {
                input.type = 'text';
                toggleApiKey.textContent = 'Hide';
            } else {
                input.type = 'password';
                toggleApiKey.textContent = 'Show';
            }
        });

        // Search functionality
        const searchInput = document.getElementById('searchInput');
        const searchBtn = document.getElementById('searchBtn');
        
        searchBtn.addEventListener('click', () => this.performSearch());
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.performSearch();
            }
        });

        // Filters
        document.getElementById('sortBy').addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.currentPage = 1;
            this.loadData();
        });

        document.getElementById('pageSize').addEventListener('change', (e) => {
            this.pageSize = parseInt(e.target.value);
            this.currentPage = 1;
            this.loadData();
        });

        // Pagination
        document.getElementById('prevBtn').addEventListener('click', () => this.goToPreviousPage());
        document.getElementById('nextBtn').addEventListener('click', () => this.goToNextPage());

        // Modal
        const modal = document.getElementById('detailModal');
        const modalClose = document.getElementById('modalClose');
        const modalBackdrop = modal.querySelector('.modal__backdrop');

        modalClose.addEventListener('click', () => this.closeModal());
        modalBackdrop.addEventListener('click', () => this.closeModal());

        // Retry button
        document.getElementById('retryBtn').addEventListener('click', () => this.loadData());

        // Escape key to close modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }

    renderCategories() {
        const categoryList = document.getElementById('categoryList');
        categoryList.innerHTML = '';

        this.endpoints.forEach((endpoint, index) => {
            const li = document.createElement('li');
            li.className = 'category-item';

            const link = document.createElement('a');
            link.href = '#';
            link.className = `category-link ${index === 0 ? 'active' : ''}`;
            link.dataset.endpoint = endpoint.endpoint;

            link.innerHTML = `
                <span class="category-icon">${endpoint.icon}</span>
                <div class="category-info">
                    <h4>${endpoint.name}</h4>
                    <p>${endpoint.description}</p>
                </div>
            `;

            link.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchCategory(endpoint.endpoint, endpoint.name, endpoint.description);
            });

            li.appendChild(link);
            categoryList.appendChild(li);
        });
    }

    switchCategory(endpoint, name, description) {
        // Update active category
        document.querySelectorAll('.category-link').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[data-endpoint="${endpoint}"]`).classList.add('active');

        // Update current category
        this.currentCategory = endpoint;
        this.currentPage = 1;
        this.searchQuery = '';

        // Update UI
        document.getElementById('currentCategory').textContent = name;
        document.getElementById('categoryDescription').textContent = description;
        document.getElementById('searchInput').value = '';

        // Clear results and load new data
        this.clearResults();
        if (this.apiKey) {
            this.loadData();
        }
    }

    performSearch() {
        this.searchQuery = document.getElementById('searchInput').value.trim();
        this.currentPage = 1;
        this.loadData();
    }

    async loadData() {
        if (!this.apiKey) {
            this.showWelcomeMessage();
            return;
        }

        if (this.isLoading) return;

        this.showLoading();
        this.hideError();

        try {
            const url = this.buildApiUrl();
            console.log('Making API request to:', url);

            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            console.log('API response:', data);

            this.handleApiResponse(data);
        } catch (error) {
            console.error('API Error:', error);
            this.showError(error.message);
        } finally {
            this.hideLoading();
        }
    }

    buildApiUrl() {
        let url = `${this.apiBaseUrl}/${this.currentCategory}?apikey=${this.apiKey}`;
        
        // Add pagination
        url += `&page=${this.currentPage}&size=${this.pageSize}`;

        // Add search query
        if (this.searchQuery) {
            // For objects, search in title and artist fields
            if (this.currentCategory === 'object') {
                url += `&title=${encodeURIComponent(this.searchQuery)}`;
            } else {
                // For other endpoints, use a generic search
                url += `&q=${encodeURIComponent(this.searchQuery)}`;
            }
        }

        // Add sorting
        if (this.sortBy) {
            url += `&sort=${this.sortBy}`;
        }

        return url;
    }

    handleApiResponse(data) {
        if (!data || !data.records) {
            throw new Error('Invalid API response format');
        }

        this.totalResults = data.info?.totalrecords || 0;
        this.totalPages = data.info?.pages || 0;

        this.renderResults(data.records);
        this.updatePagination(data.info);
    }

    renderResults(records) {
        const resultsGrid = document.getElementById('resultsGrid');
        resultsGrid.innerHTML = '';

        if (records.length === 0) {
            resultsGrid.innerHTML = `
                <div class="no-results" style="grid-column: 1 / -1; text-align: center; padding: var(--space-32);">
                    <h3>No results found</h3>
                    <p>Try adjusting your search terms or browse a different category.</p>
                </div>
            `;
            return;
        }

        records.forEach(record => {
            const card = this.createResultCard(record);
            resultsGrid.appendChild(card);
        });
    }

    createResultCard(record) {
        const card = document.createElement('div');
        card.className = 'result-card';

        // Get image URL
        let imageUrl = '';
        let imageAlt = 'No image available';
        
        if (record.primaryimageurl) {
            imageUrl = `${record.primaryimageurl}?height=200&width=300`;
            imageAlt = record.title || 'Artwork';
        } else if (record.images && record.images.length > 0) {
            const image = record.images[0];
            if (image.baseimageurl) {
                imageUrl = `${image.baseimageurl}?height=200&width=300`;
            }
        }

        // Create card content
        const title = this.getRecordTitle(record);
        const metadata = this.getRecordMetadata(record);

        card.innerHTML = `
            ${imageUrl ? 
                `<img src="${imageUrl}" alt="${imageAlt}" class="result-image" loading="lazy">` :
                `<div class="result-placeholder">${this.getRecordIcon()}</div>`
            }
            <div class="result-content">
                <h3 class="result-title">${title}</h3>
                <div class="result-meta">
                    ${metadata.map(item => `<span><strong>${item.label}:</strong> ${item.value}</span>`).join('')}
                </div>
            </div>
        `;

        // Add click handler to show modal
        card.addEventListener('click', () => this.showDetailModal(record));

        return card;
    }

    getRecordTitle(record) {
        switch (this.currentCategory) {
            case 'object':
                return record.title || 'Untitled Artwork';
            case 'person':
                return record.displayname || record.name || 'Unknown Person';
            case 'exhibition':
                return record.title || 'Untitled Exhibition';
            case 'publication':
                return record.title || 'Untitled Publication';
            case 'gallery':
                return record.name || 'Unnamed Gallery';
            default:
                return record.name || record.title || 'Untitled';
        }
    }

    getRecordMetadata(record) {
        const metadata = [];

        switch (this.currentCategory) {
            case 'object':
                if (record.people && record.people.length > 0) {
                    metadata.push({label: 'Artist', value: record.people[0].displayname});
                }
                if (record.dated) {
                    metadata.push({label: 'Date', value: record.dated});
                }
                if (record.culture) {
                    metadata.push({label: 'Culture', value: record.culture});
                }
                if (record.medium) {
                    metadata.push({label: 'Medium', value: record.medium});
                }
                break;
            case 'person':
                if (record.culture) {
                    metadata.push({label: 'Culture', value: record.culture});
                }
                if (record.birthplace) {
                    metadata.push({label: 'Birthplace', value: record.birthplace});
                }
                if (record.datebegin && record.dateend) {
                    metadata.push({label: 'Dates', value: `${record.datebegin} - ${record.dateend}`});
                }
                break;
            case 'exhibition':
                if (record.begindate && record.enddate) {
                    metadata.push({label: 'Dates', value: `${record.begindate} - ${record.enddate}`});
                }
                if (record.venues && record.venues.length > 0) {
                    metadata.push({label: 'Venue', value: record.venues[0].name});
                }
                break;
            default:
                if (record.lastupdate) {
                    metadata.push({label: 'Last Updated', value: new Date(record.lastupdate).toLocaleDateString()});
                }
        }

        return metadata;
    }

    getRecordIcon() {
        const endpoint = this.endpoints.find(e => e.endpoint === this.currentCategory);
        return endpoint ? endpoint.icon : '📄';
    }

    showDetailModal(record) {
        const modal = document.getElementById('detailModal');
        const modalBody = document.getElementById('modalBody');

        // Create modal content
        const title = this.getRecordTitle(record);
        let imageHtml = '';

        if (record.primaryimageurl) {
            imageHtml = `<img src="${record.primaryimageurl}?height=400&width=600" alt="${title}" class="modal-image">`;
        } else if (record.images && record.images.length > 0 && record.images[0].baseimageurl) {
            imageHtml = `<img src="${record.images[0].baseimageurl}?height=400&width=600" alt="${title}" class="modal-image">`;
        }

        const details = this.getDetailedMetadata(record);

        modalBody.innerHTML = `
            <div class="modal-content">
                ${imageHtml}
                <h3>${title}</h3>
                <div class="modal-details">
                    ${details.map(detail => `
                        <div class="modal-detail">
                            <strong>${detail.label}:</strong>
                            <span>${detail.value}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;

        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    getDetailedMetadata(record) {
        const details = [];

        // Common fields
        if (record.objectnumber) details.push({label: 'Object Number', value: record.objectnumber});
        if (record.accessionyear) details.push({label: 'Accession Year', value: record.accessionyear});
        if (record.classification) details.push({label: 'Classification', value: record.classification});
        if (record.culture) details.push({label: 'Culture', value: record.culture});
        if (record.period) details.push({label: 'Period', value: record.period});
        if (record.dated) details.push({label: 'Date', value: record.dated});
        if (record.medium) details.push({label: 'Medium', value: record.medium});
        if (record.dimensions) details.push({label: 'Dimensions', value: record.dimensions});
        if (record.creditline) details.push({label: 'Credit Line', value: record.creditline});

        // People (for objects)
        if (record.people && record.people.length > 0) {
            const artists = record.people.map(p => p.displayname).join(', ');
            details.push({label: 'Artist(s)', value: artists});
        }

        // Description
        if (record.description) {
            details.push({label: 'Description', value: record.description});
        }

        // Techniques
        if (record.technique) {
            details.push({label: 'Technique', value: record.technique});
        }

        // For exhibitions
        if (record.begindate && record.enddate) {
            details.push({label: 'Exhibition Dates', value: `${record.begindate} - ${record.enddate}`});
        }

        // For people
        if (record.birthplace) details.push({label: 'Birthplace', value: record.birthplace});
        if (record.deathplace) details.push({label: 'Deathplace', value: record.deathplace});

        // URL for more info
        if (record.url) {
            details.push({label: 'More Info', value: `<a href="${record.url}" target="_blank">View on Harvard Art Museums website</a>`});
        }

        return details;
    }

    closeModal() {
        const modal = document.getElementById('detailModal');
        modal.classList.add('hidden');
        document.body.style.overflow = '';
    }

    updatePagination(info) {
        const container = document.getElementById('paginationContainer');
        const resultsInfo = document.getElementById('resultsInfo');
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const pageNumbers = document.getElementById('pageNumbers');

        if (!info || info.totalrecords === 0) {
            container.classList.add('hidden');
            return;
        }

        container.classList.remove('hidden');

        // Update results info
        const start = (this.currentPage - 1) * this.pageSize + 1;
        const end = Math.min(this.currentPage * this.pageSize, info.totalrecords);
        resultsInfo.textContent = `Showing ${start}-${end} of ${info.totalrecords.toLocaleString()} results`;

        // Update buttons
        prevBtn.disabled = this.currentPage <= 1;
        nextBtn.disabled = this.currentPage >= info.pages;

        // Update page numbers
        this.renderPageNumbers(pageNumbers, info.pages);
    }

    renderPageNumbers(container, totalPages) {
        container.innerHTML = '';
        
        const maxVisiblePages = 5;
        let startPage = Math.max(1, this.currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
        
        if (endPage - startPage + 1 < maxVisiblePages) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        // First page
        if (startPage > 1) {
            container.appendChild(this.createPageNumber(1));
            if (startPage > 2) {
                const ellipsis = document.createElement('span');
                ellipsis.textContent = '...';
                ellipsis.className = 'page-ellipsis';
                container.appendChild(ellipsis);
            }
        }

        // Visible pages
        for (let i = startPage; i <= endPage; i++) {
            container.appendChild(this.createPageNumber(i));
        }

        // Last page
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
                const ellipsis = document.createElement('span');
                ellipsis.textContent = '...';
                ellipsis.className = 'page-ellipsis';
                container.appendChild(ellipsis);
            }
            container.appendChild(this.createPageNumber(totalPages));
        }
    }

    createPageNumber(pageNum) {
        const link = document.createElement('a');
        link.href = '#';
        link.className = `page-number ${pageNum === this.currentPage ? 'active' : ''}`;
        link.textContent = pageNum;
        
        link.addEventListener('click', (e) => {
            e.preventDefault();
            this.goToPage(pageNum);
        });
        
        return link;
    }

    goToPage(pageNum) {
        this.currentPage = pageNum;
        this.loadData();
    }

    goToPreviousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.loadData();
        }
    }

    goToNextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.loadData();
        }
    }

    showLoading() {
        this.isLoading = true;
        document.getElementById('loadingContainer').classList.remove('hidden');
        document.getElementById('resultsGrid').style.opacity = '0.5';
    }

    hideLoading() {
        this.isLoading = false;
        document.getElementById('loadingContainer').classList.add('hidden');
        document.getElementById('resultsGrid').style.opacity = '1';
    }

    showError(message) {
        const container = document.getElementById('errorContainer');
        const messageElement = document.getElementById('errorMessage');
        
        messageElement.textContent = message || 'An error occurred while fetching data.';
        container.classList.remove('hidden');
    }

    hideError() {
        document.getElementById('errorContainer').classList.add('hidden');
    }

    clearResults() {
        document.getElementById('resultsGrid').innerHTML = '';
        document.getElementById('paginationContainer').classList.add('hidden');
    }

    showWelcomeMessage() {
        document.getElementById('welcomeMessage').style.display = 'block';
        this.clearResults();
    }

    hideWelcomeMessage() {
        document.getElementById('welcomeMessage').style.display = 'none';
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new HarvardArtExplorer();
});