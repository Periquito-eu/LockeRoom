class LockerRoom {
    constructor() {
        this.lockerItems = JSON.parse(localStorage.getItem('lockerItems')) || [];
        this.wishlistItems = JSON.parse(localStorage.getItem('wishlistItems')) || [];
        this.outfits = JSON.parse(localStorage.getItem('outfits')) || [];
        this.currentTab = 'locker';
        this.chatHistory = [];
        this.init();
        this.initTheme();
    }

    init() {
        this.setupEventListeners();
        this.renderLockerItems();
        this.renderWishlistItems();
        this.renderOutfits();
    }

    initTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        this.setTheme(savedTheme);
        document.getElementById('theme-selector').value = savedTheme;
    }

    setTheme(theme) {
        if (theme === 'auto') {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
        } else {
            document.documentElement.setAttribute('data-theme', theme);
        }
        
        const themeIcon = document.querySelector('#theme-toggle i');
        const currentTheme = document.documentElement.getAttribute('data-theme');
        themeIcon.className = currentTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        
        localStorage.setItem('theme', theme);
    }

    setupEventListeners() {
        // Tab navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTab(e.target.closest('.tab-btn').dataset.tab);
            });
        });

        // Add item buttons
        document.getElementById('add-item-btn').addEventListener('click', () => {
            this.openModal('add-item-modal');
        });

        document.getElementById('add-wish-btn').addEventListener('click', () => {
            this.openModal('add-wish-modal');
        });

        document.getElementById('create-outfit-btn').addEventListener('click', () => {
            this.openModal('create-outfit-modal');
            this.loadAvailableItems();
        });

        // Modal close buttons
        document.querySelectorAll('.close-btn, .btn-secondary').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                this.closeModal(modal.id);
            });
        });

        // Forms
        document.getElementById('add-item-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addLockerItem();
        });

        document.getElementById('add-wish-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.addWishlistItem();
        });

        document.getElementById('create-outfit-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createOutfit();
        });

        // Image preview
        document.getElementById('item-image').addEventListener('change', (e) => {
            this.previewImage(e.target, 'item-image-preview');
        });

        document.getElementById('wish-image').addEventListener('change', (e) => {
            this.previewImage(e.target, 'wish-image-preview');
        });

        // Priority slider
        document.getElementById('wish-priority').addEventListener('input', (e) => {
            document.getElementById('priority-value').textContent = e.target.value;
        });

        // Filters
        document.getElementById('category-filter').addEventListener('change', () => {
            this.renderLockerItems();
        });

        document.getElementById('season-filter').addEventListener('change', () => {
            this.renderLockerItems();
        });

        document.getElementById('search-input').addEventListener('input', () => {
            this.renderLockerItems();
        });

        document.getElementById('wish-category-filter').addEventListener('change', () => {
            this.renderWishlistItems();
        });

        document.getElementById('priority-filter').addEventListener('change', () => {
            this.renderWishlistItems();
        });

        // Close modals on outside click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal.id);
                }
            });
        });

        // Theme toggle
        document.getElementById('theme-toggle').addEventListener('click', () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            this.setTheme(newTheme);
            document.getElementById('theme-selector').value = newTheme;
        });

        document.getElementById('theme-selector').addEventListener('change', (e) => {
            this.setTheme(e.target.value);
        });

        // AI Chat
        document.getElementById('ai-chat-btn').addEventListener('click', () => {
            this.openModal('ai-chat-modal');
        });

        document.getElementById('close-chat-modal').addEventListener('click', () => {
            this.closeModal('ai-chat-modal');
        });

        document.getElementById('chat-input').addEventListener('input', (e) => {
            const sendBtn = document.getElementById('send-message');
            sendBtn.disabled = !e.target.value.trim();
        });

        document.getElementById('chat-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendChatMessage();
            }
        });

        document.getElementById('send-message').addEventListener('click', () => {
            this.sendChatMessage();
        });

        // Data management
        document.getElementById('export-data').addEventListener('click', () => {
            this.exportData();
        });

        document.getElementById('import-data').addEventListener('click', () => {
            document.getElementById('import-file').click();
        });

        document.getElementById('import-file').addEventListener('change', (e) => {
            this.importData(e.target.files[0]);
        });

        document.getElementById('clear-data').addEventListener('click', () => {
            this.clearAllData();
        });
    }

    async sendChatMessage() {
        const input = document.getElementById('chat-input');
        const message = input.value.trim();
        
        if (!message) return;

        this.addChatMessage(message, 'user');
        input.value = '';
        document.getElementById('send-message').disabled = true;

        // Show typing indicator
        this.showTypingIndicator();

        try {
            const response = await this.getChatResponse(message);
            this.hideTypingIndicator();
            this.addChatMessage(response, 'ai');
        } catch (error) {
            this.hideTypingIndicator();
            this.addChatMessage('Lo siento, hubo un error procesando tu mensaje. Por favor intenta de nuevo.', 'ai');
        }
    }

    addChatMessage(content, sender) {
        const messagesContainer = document.getElementById('chat-messages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `${sender}-message`;
        
        messageDiv.innerHTML = `
            <div class="message-avatar">
                <i class="fas ${sender === 'user' ? 'fa-user' : 'fa-robot'}"></i>
            </div>
            <div class="message-content">
                <p>${content}</p>
            </div>
        `;

        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;

        this.chatHistory.push({ role: sender, content });
    }

    showTypingIndicator() {
        const messagesContainer = document.getElementById('chat-messages');
        const typingDiv = document.createElement('div');
        typingDiv.className = 'ai-message typing-indicator';
        typingDiv.id = 'typing-indicator';
        
        typingDiv.innerHTML = `
            <div class="message-avatar">
                <i class="fas fa-robot"></i>
            </div>
            <div class="message-content">
                <div class="typing-dots">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
            </div>
        `;

        messagesContainer.appendChild(typingDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    hideTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    async getChatResponse(message) {
        const systemPrompt = `Eres un asistente de moda especializado en ayudar con outfits y ropa. 
        Solo puedes hablar sobre temas relacionados con moda, ropa, outfits, combinaciones y estilo.
        Si te preguntan sobre otros temas, redirige amablemente la conversación hacia la moda.

        El usuario tiene acceso a su armario y wishlist con la siguiente información:

        ARMARIO (${this.lockerItems.length} prendas):
        ${this.lockerItems.map(item => 
            `- ${item.name} (${item.category}, ${item.color ? 'color: ' + item.color + ', ' : ''}${item.season ? 'estación: ' + item.season + ', ' : ''}${item.brand ? 'marca: ' + item.brand : ''})`
        ).join('\n')}

        WISHLIST (${this.wishlistItems.length} prendas deseadas):
        ${this.wishlistItems.map(item => 
            `- ${item.name} (${item.category}, prioridad: ${item.priority}/10)`
        ).join('\n')}

        Puedes sugerir outfits basándote en las prendas que tiene, recomendar qué comprar de su wishlist, 
        o dar consejos de estilo. Sé creativo y útil con tus sugerencias.`;

        const completion = await websim.chat.completions.create({
            messages: [
                { role: "system", content: systemPrompt },
                ...this.chatHistory.slice(-10).map(msg => ({
                    role: msg.role === 'user' ? 'user' : 'assistant',
                    content: msg.content
                })),
                { role: "user", content: message }
            ]
        });

        return completion.content;
    }

    exportData() {
        const data = {
            lockerItems: this.lockerItems,
            wishlistItems: this.wishlistItems,
            outfits: this.outfits,
            exportDate: new Date().toISOString(),
            version: "1.0"
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `lockerroom-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        alert('Datos exportados exitosamente');
    }

    importData(file) {
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                
                if (!data.lockerItems && !data.wishlistItems && !data.outfits) {
                    throw new Error('Formato de archivo inválido');
                }

                if (confirm('¿Estás seguro de que quieres importar estos datos? Esto reemplazará toda tu información actual.')) {
                    this.lockerItems = data.lockerItems || [];
                    this.wishlistItems = data.wishlistItems || [];
                    this.outfits = data.outfits || [];

                    localStorage.setItem('lockerItems', JSON.stringify(this.lockerItems));
                    localStorage.setItem('wishlistItems', JSON.stringify(this.wishlistItems));
                    localStorage.setItem('outfits', JSON.stringify(this.outfits));

                    this.renderLockerItems();
                    this.renderWishlistItems();
                    this.renderOutfits();

                    alert('Datos importados exitosamente');
                }
            } catch (error) {
                alert('Error al importar el archivo. Verifica que sea un archivo válido de LockerRoom.');
            }
        };
        
        reader.readAsText(file);
        document.getElementById('import-file').value = '';
    }

    clearAllData() {
        if (confirm('¿Estás completamente seguro de que quieres borrar TODOS tus datos? Esta acción no se puede deshacer.')) {
            if (confirm('Esta es tu última oportunidad. ¿Realmente quieres eliminar todo?')) {
                localStorage.clear();
                this.lockerItems = [];
                this.wishlistItems = [];
                this.outfits = [];
                this.chatHistory = [];

                this.renderLockerItems();
                this.renderWishlistItems();
                this.renderOutfits();

                alert('Todos los datos han sido eliminados');
            }
        }
    }

    switchTab(tab) {
        this.currentTab = tab;
        
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tab}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`${tab}-tab`).classList.add('active');
    }

    openModal(modalId) {
        document.getElementById(modalId).classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
        document.body.style.overflow = 'auto';
        this.resetForms();
    }

    resetForms() {
        document.querySelectorAll('form').forEach(form => form.reset());
        document.querySelectorAll('.image-preview').forEach(preview => {
            preview.innerHTML = '';
        });
        document.getElementById('priority-value').textContent = '5';
    }

    previewImage(input, previewId) {
        const file = input.files[0];
        const preview = document.getElementById(previewId);
        
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
            };
            reader.readAsDataURL(file);
        } else {
            preview.innerHTML = '';
        }
    }

    addLockerItem() {
        const form = document.getElementById('add-item-form');
        const formData = new FormData(form);
        
        const item = {
            id: Date.now(),
            name: document.getElementById('item-name').value,
            category: document.getElementById('item-category').value,
            color: document.getElementById('item-color').value,
            season: document.getElementById('item-season').value,
            brand: document.getElementById('item-brand').value,
            notes: document.getElementById('item-notes').value,
            dateAdded: new Date().toISOString()
        };

        // Handle image
        const imageFile = document.getElementById('item-image').files[0];
        if (imageFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                item.image = e.target.result;
                this.saveLockerItem(item);
            };
            reader.readAsDataURL(imageFile);
        } else {
            this.saveLockerItem(item);
        }
    }

    saveLockerItem(item) {
        this.lockerItems.push(item);
        localStorage.setItem('lockerItems', JSON.stringify(this.lockerItems));
        this.renderLockerItems();
        this.closeModal('add-item-modal');
    }

    addWishlistItem() {
        const item = {
            id: Date.now(),
            name: document.getElementById('wish-name').value,
            category: document.getElementById('wish-category').value,
            link: document.getElementById('wish-link').value,
            priority: parseInt(document.getElementById('wish-priority').value),
            notes: document.getElementById('wish-notes').value,
            dateAdded: new Date().toISOString()
        };

        // Handle image
        const imageFile = document.getElementById('wish-image').files[0];
        if (imageFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                item.image = e.target.result;
                this.saveWishlistItem(item);
            };
            reader.readAsDataURL(imageFile);
        } else {
            this.saveWishlistItem(item);
        }
    }

    saveWishlistItem(item) {
        this.wishlistItems.push(item);
        localStorage.setItem('wishlistItems', JSON.stringify(this.wishlistItems));
        this.renderWishlistItems();
        this.closeModal('add-wish-modal');
    }

    createOutfit() {
        const selectedItems = Array.from(document.querySelectorAll('.outfit-item.selected'))
            .map(item => ({
                id: item.dataset.itemId,
                name: item.querySelector('.outfit-item-name').textContent,
                category: item.dataset.category,
                image: this.lockerItems.find(i => i.id == item.dataset.itemId)?.image
            }));

        if (selectedItems.length === 0) {
            alert('Selecciona al menos una prenda para crear el outfit');
            return;
        }

        const outfit = {
            id: Date.now(),
            name: document.getElementById('outfit-name').value,
            items: selectedItems,
            dateCreated: new Date().toISOString()
        };

        this.outfits.push(outfit);
        localStorage.setItem('outfits', JSON.stringify(this.outfits));
        this.renderOutfits();
        this.closeModal('create-outfit-modal');
    }

    loadAvailableItems() {
        const categories = ['camisetas', 'pantalones', 'calzado', 'chaquetas', 'accesorios'];
        
        categories.forEach(category => {
            const container = document.getElementById(`available-${category}`);
            const items = this.lockerItems.filter(item => item.category === category);
            
            container.innerHTML = items.map(item => `
                <div class="outfit-item" data-item-id="${item.id}" data-category="${category}">
                    <div class="outfit-item-image">
                        ${item.image ? 
                            `<img src="${item.image}" alt="${item.name}">` : 
                            `<i class="fas fa-tshirt"></i>`
                        }
                    </div>
                    <span class="outfit-item-name">${item.name}</span>
                </div>
            `).join('');

            // Add click listeners
            container.querySelectorAll('.outfit-item').forEach(itemEl => {
                itemEl.addEventListener('click', () => {
                    itemEl.classList.toggle('selected');
                    this.updateOutfitPreview();
                });
            });
        });
    }

    updateOutfitPreview() {
        const selected = document.querySelectorAll('.outfit-item.selected');
        const preview = document.getElementById('outfit-preview');
        
        if (selected.length === 0) {
            preview.innerHTML = '<p class="empty-state">Selecciona prendas para crear tu outfit</p>';
        } else {
            preview.innerHTML = Array.from(selected).map(item => `
                <div class="outfit-item selected">
                    <div class="outfit-item-image">
                        ${item.querySelector('.outfit-item-image').innerHTML}
                    </div>
                    <span class="outfit-item-name">${item.querySelector('.outfit-item-name').textContent}</span>
                </div>
            `).join('');
        }
    }

    renderLockerItems() {
        const container = document.getElementById('locker-items');
        let items = [...this.lockerItems];

        // Apply filters
        const categoryFilter = document.getElementById('category-filter').value;
        const seasonFilter = document.getElementById('season-filter').value;
        const searchTerm = document.getElementById('search-input').value.toLowerCase();

        if (categoryFilter) {
            items = items.filter(item => item.category === categoryFilter);
        }

        if (seasonFilter) {
            items = items.filter(item => item.season === seasonFilter);
        }

        if (searchTerm) {
            items = items.filter(item => 
                item.name.toLowerCase().includes(searchTerm) ||
                item.brand?.toLowerCase().includes(searchTerm) ||
                item.notes?.toLowerCase().includes(searchTerm)
            );
        }

        if (items.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                    <i class="fas fa-tshirt" style="font-size: 3rem; color: var(--text-secondary); margin-bottom: 1rem;"></i>
                    <h3 style="margin-bottom: 0.5rem;">No hay prendas</h3>
                    <p style="color: var(--text-secondary);">Agrega tu primera prenda al armario</p>
                </div>
            `;
            return;
        }

        container.innerHTML = items.map(item => `
            <div class="item-card" data-id="${item.id}">
                <div class="item-image">
                    ${item.image ? 
                        `<img src="${item.image}" alt="${item.name}">` : 
                        `<i class="fas fa-tshirt"></i>`
                    }
                </div>
                <div class="item-info">
                    <h3>${item.name}</h3>
                    <div class="item-meta">
                        <div class="meta-item">
                            <i class="fas fa-tag"></i>
                            <span>${this.getCategoryName(item.category)}</span>
                        </div>
                        ${item.color ? `
                            <div class="meta-item">
                                <div class="color-swatch" style="background-color: ${item.color}"></div>
                                <span>Color</span>
                            </div>
                        ` : ''}
                        ${item.season ? `
                            <div class="meta-item">
                                <i class="fas fa-calendar"></i>
                                <span>${this.getSeasonName(item.season)}</span>
                            </div>
                        ` : ''}
                        ${item.brand ? `
                            <div class="meta-item">
                                <i class="fas fa-star"></i>
                                <span>${item.brand}</span>
                            </div>
                        ` : ''}
                    </div>
                </div>
                <div class="item-actions">
                    <button class="action-btn edit-btn" onclick="app.editItem(${item.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete-btn" onclick="app.deleteItem(${item.id}, 'locker')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    renderWishlistItems() {
        const container = document.getElementById('wishlist-items');
        let items = [...this.wishlistItems];

        // Apply filters
        const categoryFilter = document.getElementById('wish-category-filter').value;
        const priorityFilter = document.getElementById('priority-filter').value;

        if (categoryFilter) {
            items = items.filter(item => item.category === categoryFilter);
        }

        if (priorityFilter) {
            if (priorityFilter === '10') {
                items = items.filter(item => item.priority === 10);
            } else if (priorityFilter === '8-9') {
                items = items.filter(item => item.priority >= 8 && item.priority <= 9);
            } else if (priorityFilter === '6-7') {
                items = items.filter(item => item.priority >= 6 && item.priority <= 7);
            } else if (priorityFilter === '1-5') {
                items = items.filter(item => item.priority >= 1 && item.priority <= 5);
            }
        }

        // Sort by priority (highest first)
        items.sort((a, b) => b.priority - a.priority);

        if (items.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                    <i class="fas fa-heart" style="font-size: 3rem; color: var(--text-secondary); margin-bottom: 1rem;"></i>
                    <h3 style="margin-bottom: 0.5rem;">No hay deseos</h3>
                    <p style="color: var(--text-secondary);">Agrega tu primera prenda deseada</p>
                </div>
            `;
            return;
        }

        container.innerHTML = items.map(item => `
            <div class="item-card" data-id="${item.id}">
                <div class="item-image">
                    ${item.image ? 
                        `<img src="${item.image}" alt="${item.name}">` : 
                        `<i class="fas fa-heart"></i>`
                    }
                </div>
                <div class="item-info">
                    <h3>${item.name}</h3>
                    <div class="item-meta">
                        <div class="meta-item">
                            <i class="fas fa-tag"></i>
                            <span>${this.getCategoryName(item.category)}</span>
                        </div>
                        <div class="meta-item">
                            <span class="priority-badge ${this.getPriorityClass(item.priority)}">
                                <i class="fas fa-star"></i>
                                ${item.priority}/10
                            </span>
                        </div>
                        ${item.link ? `
                            <div class="meta-item">
                                <i class="fas fa-link"></i>
                                <a href="${item.link}" target="_blank" style="color: var(--primary-color);">Ver enlace</a>
                            </div>
                        ` : ''}
                    </div>
                </div>
                <div class="item-actions">
                    <button class="action-btn edit-btn" onclick="app.editWishItem(${item.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete-btn" onclick="app.deleteItem(${item.id}, 'wishlist')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    renderOutfits() {
        const container = document.getElementById('outfits-items');

        if (this.outfits.length === 0) {
            container.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                    <i class="fas fa-palette" style="font-size: 3rem; color: var(--text-secondary); margin-bottom: 1rem;"></i>
                    <h3 style="margin-bottom: 0.5rem;">No hay outfits</h3>
                    <p style="color: var(--text-secondary);">Crea tu primer outfit combinando prendas</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.outfits.map(outfit => `
            <div class="outfit-card" data-id="${outfit.id}">
                <div class="outfit-image">
                    ${outfit.items.length > 0 && outfit.items[0].image ? 
                        `<img src="${outfit.items[0].image}" alt="${outfit.name}">` : 
                        `<i class="fas fa-palette"></i>`
                    }
                    <div class="items-count">${outfit.items.length} prendas</div>
                </div>
                <div class="outfit-info">
                    <h3>${outfit.name}</h3>
                    <div class="outfit-items">
                        ${outfit.items.map(item => `
                            <span class="outfit-item-tag">${item.name}</span>
                        `).join('')}
                    </div>
                </div>
                <div class="item-actions">
                    <button class="action-btn edit-btn" onclick="app.editOutfit(${outfit.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete-btn" onclick="app.deleteItem(${outfit.id}, 'outfits')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    getCategoryName(category) {
        const names = {
            'camisetas': 'Camisetas',
            'pantalones': 'Pantalones',
            'calzado': 'Calzado',
            'chaquetas': 'Chaquetas',
            'accesorios': 'Accesorios'
        };
        return names[category] || category;
    }

    getSeasonName(season) {
        const names = {
            'primavera': 'Primavera',
            'verano': 'Verano',
            'otoño': 'Otoño',
            'invierno': 'Invierno'
        };
        return names[season] || season;
    }

    getPriorityClass(priority) {
        if (priority >= 8) return 'priority-high';
        if (priority >= 6) return 'priority-medium';
        return 'priority-low';
    }

    deleteItem(id, type) {
        if (!confirm('¿Estás seguro de que quieres eliminar este elemento?')) return;

        if (type === 'locker') {
            this.lockerItems = this.lockerItems.filter(item => item.id !== id);
            localStorage.setItem('lockerItems', JSON.stringify(this.lockerItems));
            this.renderLockerItems();
        } else if (type === 'wishlist') {
            this.wishlistItems = this.wishlistItems.filter(item => item.id !== id);
            localStorage.setItem('wishlistItems', JSON.stringify(this.wishlistItems));
            this.renderWishlistItems();
        } else if (type === 'outfits') {
            this.outfits = this.outfits.filter(outfit => outfit.id !== id);
            localStorage.setItem('outfits', JSON.stringify(this.outfits));
            this.renderOutfits();
        }
    }

    editItem(id) {
        // TODO: Implement edit functionality
        console.log('Edit item:', id);
    }

    editWishItem(id) {
        // TODO: Implement edit wishlist item functionality
        console.log('Edit wish item:', id);
    }

    editOutfit(id) {
        // TODO: Implement edit outfit functionality
        console.log('Edit outfit:', id);
    }
}

// Initialize app
const app = new LockerRoom();