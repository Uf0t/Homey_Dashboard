/**
 * Hantering av knappar, ikoner, färgcirklar, säkerhetskopior och redigeringsläge
 */
const ButtonEditor = {
    isEditMode: false,
    buttons: [],
    icons: {},
    themes: [],
    initialSignature: null,

    async init() {
        await Promise.all([this.loadIcons(), this.loadThemes()]);
        await this.loadButtons();
        this.initialSignature = this.getNormalizedSignature(this.buttons);
        this.bindHeaderControls();
        this.render();
        this.updateBackupReminder();
    },

    async loadIcons() {
        this.icons = { ...CONFIG.DEFAULT_ICONS };
        if (!window.location.protocol.startsWith('http')) return;

        try {
            const res = await fetch(CONFIG.ICONS_JSON_PATH);
            if (res.ok) {
                this.icons = await res.json();
            }
        } catch (err) {
            console.warn('Kunde inte ladda icons.json, använder standardikoner:', err);
        }
    },

    async loadThemes() {
        this.themes = [...CONFIG.DEFAULT_THEMES];
        if (!window.location.protocol.startsWith('http')) return;

        try {
            const res = await fetch(CONFIG.THEMES_JSON_PATH);
            if (res.ok) {
                this.themes = await res.json();
            }
        } catch (err) {
            console.warn('Kunde inte ladda themes.json, använder standardfärger:', err);
        }
    },

    async loadButtons() {
        const saved = localStorage.getItem(CONFIG.STORAGE_KEY);
        if (saved) {
            try {
                this.buttons = JSON.parse(saved);
                return;
            } catch {
                localStorage.removeItem(CONFIG.STORAGE_KEY);
            }
        }

        if (window.location.protocol.startsWith('http')) {
            try {
                const res = await fetch(CONFIG.BUTTONS_JSON_PATH);
                if (res.ok) {
                    this.buttons = await res.json();
                    localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.buttons, null, 2));
                    return;
                }
            } catch (err) {
                console.warn('Kunde inte läsa buttons.json:', err);
            }
        }

        this.buttons = [
            {
                id: 'btn_1',
                label: 'Testa',
                sub: 'Kör testflow i Homey',
                event: 'dashboard_test',
                icon: 'home',
                theme: 'theme-amber'
            }
        ];
        localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.buttons, null, 2));
    },

    // Normaliserar knapparnas innehåll så att återställda värden ger samma signatur
    getNormalizedSignature(list) {
        const cleanList = (Array.isArray(list) ? list : []).map((btn) => ({
            label: String(btn.label ?? ''),
            sub: String(btn.sub ?? ''),
            event: String(btn.event ?? ''),
            icon: String(btn.icon ?? ''),
            theme: String(btn.theme ?? '')
        }));

        const raw = JSON.stringify(cleanList);
        let hash = 2166136261;
        for (let i = 0; i < raw.length; i++) {
            hash ^= raw.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return (hash >>> 0).toString(16);
    },

    setLongTermCookie(name, value) {
        document.cookie = `${name}=${encodeURIComponent(value)}; max-age=${CONFIG.COOKIE_MAX_AGE_SECONDS}; path=/; SameSite=Lax`;
    },

    getCookie(name) {
        const match = document.cookie
            .split('; ')
            .find((row) => row.startsWith(`${name}=`));
        return match ? decodeURIComponent(match.split('=')[1]) : null;
    },

    saveBackupState(stateObj) {
        const serialized = JSON.stringify(stateObj);
        localStorage.setItem(CONFIG.BACKUP_STATE_KEY, serialized);
        this.setLongTermCookie(CONFIG.BACKUP_COOKIE_NAME, serialized);
    },

    getBackupState() {
        const cookieVal = this.getCookie(CONFIG.BACKUP_COOKIE_NAME);
        if (cookieVal) {
            try {
                return JSON.parse(cookieVal);
            } catch {
                // Fall tillbaka på localStorage
            }
        }

        const storageVal = localStorage.getItem(CONFIG.BACKUP_STATE_KEY);
        if (storageVal) {
            try {
                return JSON.parse(storageVal);
            } catch {
                return null;
            }
        }
        return null;
    },

    hasUnsavedBackup() {
        const currentSig = this.getNormalizedSignature(this.buttons);
        const state = this.getBackupState() || {};

        // Om knapparna är tillbaka på ursprungsläget behövs ingen säkerhetskopiepåminnelse
        if (this.initialSignature && currentSig === this.initialSignature) {
            return false;
        }

        // Om knapparna matchar senaste säkerhetskopian behövs ingen påminnelse
        if (state.lastBackupSignature && currentSig === state.lastBackupSignature) {
            return false;
        }

        // Om användaren har ignorerat påminnelsen för just denna version
        if (state.dismissedSignature && state.dismissedSignature === currentSig) {
            return false;
        }

        return Boolean(state.dirty);
    },

    markDirty() {
        const state = this.getBackupState() || {};
        this.saveBackupState({
            ...state,
            dirty: true,
            updatedAt: Date.now()
        });
        this.updateBackupReminder();
    },

    markBackedUp() {
        const currentSig = this.getNormalizedSignature(this.buttons);
        this.saveBackupState({
            dirty: false,
            lastBackupSignature: currentSig,
            dismissedSignature: null,
            backedUpAt: Date.now()
        });
        this.updateBackupReminder();
    },

    ignoreReminderForCurrentState() {
        const currentSig = this.getNormalizedSignature(this.buttons);
        const state = this.getBackupState() || {};
        this.saveBackupState({
            ...state,
            dismissedSignature: currentSig,
            ignoredAt: Date.now()
        });
        this.updateBackupReminder();
        setStatus('Säkerhetskopiepåminnelse ignorerad');
    },

    updateBackupReminder() {
        const reminderEl = document.getElementById('backup-reminder');
        if (!reminderEl) return;
        reminderEl.classList.toggle('hidden', !this.hasUnsavedBackup());
    },

    saveButtons({ markAsDirty = true } = {}) {
        localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.buttons, null, 2));
        if (markAsDirty) {
            this.markDirty();
        } else {
            this.updateBackupReminder();
        }
    },

    downloadButtonsJson() {
        const jsonString = JSON.stringify(this.buttons, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = 'buttons.json';
        link.click();

        URL.revokeObjectURL(url);
        this.markBackedUp();
        setStatus('Säkerhetskopia nedladdad (buttons.json)');
    },

    importButtonsFromFile(file) {
        if (!file) return;
        const reader = new FileReader();

        reader.onload = (event) => {
            try {
                const parsed = JSON.parse(event.target.result);
                if (!Array.isArray(parsed)) {
                    throw new Error('JSON-filen måste innehålla en lista med knappar.');
                }

                this.buttons = parsed.map((item, idx) => ({
                    id: item.id || `btn_${Date.now()}_${idx}`,
                    label: String(item.label ?? 'Knapp'),
                    sub: String(item.sub ?? ''),
                    event: String(item.event ?? ''),
                    icon: item.icon && this.icons[item.icon] ? item.icon : (Object.keys(this.icons)[0] || 'bolt'),
                    theme: item.theme || (this.themes[0]?.className || 'theme-amber')
                }));

                this.initialSignature = this.getNormalizedSignature(this.buttons);
                localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.buttons, null, 2));
                this.markBackedUp();
                this.render();
                setStatus(`Laddade in ${this.buttons.length} knappar från ${file.name}`);
            } catch (err) {
                setStatus(`Kunde inte läsa JSON-fil: ${err.message}`);
            }
        };

        reader.readAsText(file);
    },

    bindHeaderControls() {
        const editBtn = document.getElementById('toggle-edit-btn');
        const exportBtn = document.getElementById('export-json-btn');
        const importBtn = document.getElementById('import-json-btn');
        const fileInput = document.getElementById('json-file-input');
        const reminderDownloadBtn = document.getElementById('reminder-download-btn');
        const reminderIgnoreBtn = document.getElementById('reminder-ignore-btn');

        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.downloadButtonsJson());
        }

        if (reminderDownloadBtn) {
            reminderDownloadBtn.addEventListener('click', () => this.downloadButtonsJson());
        }

        if (reminderIgnoreBtn) {
            reminderIgnoreBtn.addEventListener('click', () => this.ignoreReminderForCurrentState());
        }

        if (importBtn && fileInput) {
            importBtn.addEventListener('click', () => {
                fileInput.value = '';
                fileInput.click();
            });

            fileInput.addEventListener('change', (e) => {
                const file = e.target.files?.[0];
                this.importButtonsFromFile(file);
            });
        }

        editBtn.addEventListener('click', () => {
            this.isEditMode = !this.isEditMode;
            editBtn.classList.toggle('is-editing', this.isEditMode);

            if (exportBtn) exportBtn.classList.toggle('hidden', !this.isEditMode);
            if (importBtn) importBtn.classList.toggle('hidden', !this.isEditMode);

            this.saveButtons({ markAsDirty: false });
            setStatus(this.isEditMode ? 'Redigeringsläge aktivt' : 'Ändringar sparade i webbläsaren');
            this.render();
        });
    },

    addButton() {
        const firstIconKey = Object.keys(this.icons)[0] || 'bolt';
        const firstThemeClass = this.themes[0]?.className || 'theme-amber';

        this.buttons.push({
            id: `btn_${Date.now()}`,
            label: 'Ny knapp',
            sub: 'Beskrivning',
            event: 'nytt_event',
            icon: firstIconKey,
            theme: firstThemeClass
        });
        this.saveButtons();
        this.render();
    },

    deleteButton(index) {
        this.buttons.splice(index, 1);
        this.saveButtons();
        this.render();
    },

    updateField(index, field, value) {
        if (!this.buttons[index]) return;
        this.buttons[index][field] = value;
        this.saveButtons();
    },

    getIconSvg(iconKey) {
        const fallback = Object.values(this.icons)[0]?.svg || '';
        return this.icons[iconKey]?.svg || fallback;
    },

    render() {
        const grid = document.getElementById('buttons-grid');
        grid.innerHTML = '';

        this.buttons.forEach((btnData, index) => {
            if (this.isEditMode) {
                grid.appendChild(this.createEditCard(btnData, index));
            } else {
                grid.appendChild(this.createNormalTile(btnData));
            }
        });

        if (this.isEditMode) {
            grid.appendChild(this.createAddOutline());
        }
    },

    createNormalTile(btnData) {
        const button = document.createElement('button');
        button.type = 'button';
        const defaultTheme = this.themes[0]?.className || 'theme-amber';
        button.className = `tile ${btnData.theme || defaultTheme}`;
        button.dataset.event = btnData.event;

        button.innerHTML = `
            <div class="tile-icon">
                <svg viewBox="0 0 24 24">${this.getIconSvg(btnData.icon)}</svg>
            </div>
            <div class="tile-content">
                <span class="tile-label">${this.escapeHtml(btnData.label)}</span>
                <span class="tile-sub">${this.escapeHtml(btnData.sub)}</span>
            </div>
        `;

        button.addEventListener('click', () => triggerWebhook(btnData.event, button));
        return button;
    },

    createEditCard(btnData, index) {
        const card = document.createElement('div');
        const activeTheme = btnData.theme || this.themes[0]?.className || 'theme-amber';
        card.className = `tile edit-card ${activeTheme}`;

        const iconButtonsHtml = Object.entries(this.icons)
            .map(([key, iconObj]) => `
                <button type="button"
                        class="icon-choice ${btnData.icon === key ? 'selected' : ''}"
                        data-icon-key="${key}"
                        title="${this.escapeHtml(iconObj.name)}">
                    <svg viewBox="0 0 24 24">${iconObj.svg}</svg>
                </button>
            `)
            .join('');

        const colorDotsHtml = this.themes
            .map((theme) => `
                <button type="button"
                        class="color-dot ${activeTheme === theme.className ? 'selected' : ''}"
                        data-theme="${theme.className}"
                        style="--dot-color: ${theme.color}"
                        title="${this.escapeHtml(theme.label)}">
                </button>
            `)
            .join('');

        card.innerHTML = `
            <div class="edit-top-row">
                <div class="tile-icon preview-icon">
                    <svg viewBox="0 0 24 24">${this.getIconSvg(btnData.icon)}</svg>
                </div>
                <button type="button" class="delete-btn" title="Ta bort knapp">
                    <svg viewBox="0 0 24 24">
                        <path d="M3 6h18"></path>
                        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                    </svg>
                </button>
            </div>

            <div class="edit-fields">
                <input type="text" class="edit-input" data-field="label" value="${this.escapeHtml(btnData.label)}" placeholder="Knappnamn" />
                <input type="text" class="edit-input" data-field="sub" value="${this.escapeHtml(btnData.sub)}" placeholder="Undertitel" />
                <input type="text" class="edit-input" data-field="event" value="${this.escapeHtml(btnData.event)}" placeholder="data-event" />
            </div>

            <div class="picker-row">
                <div class="icon-picker">${iconButtonsHtml}</div>
                <div class="color-picker">${colorDotsHtml}</div>
            </div>
        `;

        card.querySelector('.delete-btn').addEventListener('click', () => {
            this.deleteButton(index);
        });

        card.querySelectorAll('.edit-input').forEach((input) => {
            input.addEventListener('input', (e) => {
                this.updateField(index, e.target.dataset.field, e.target.value);
            });
        });

        const previewSvg = card.querySelector('.preview-icon svg');
        const choiceButtons = card.querySelectorAll('.icon-choice');
        choiceButtons.forEach((choiceBtn) => {
            choiceBtn.addEventListener('click', () => {
                const newIcon = choiceBtn.dataset.iconKey;
                this.updateField(index, 'icon', newIcon);
                previewSvg.innerHTML = this.getIconSvg(newIcon);
                choiceButtons.forEach((b) => b.classList.remove('selected'));
                choiceBtn.classList.add('selected');
            });
        });

        const dotButtons = card.querySelectorAll('.color-dot');
        dotButtons.forEach((dotBtn) => {
            dotBtn.addEventListener('click', () => {
                const newTheme = dotBtn.dataset.theme;
                this.updateField(index, 'theme', newTheme);
                this.themes.forEach((t) => card.classList.remove(t.className));
                card.classList.add(newTheme);
                dotButtons.forEach((d) => d.classList.remove('selected'));
                dotBtn.classList.add('selected');
            });
        });

        return card;
    },

    createAddOutline() {
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'add-tile-outline';
        addBtn.innerHTML = `
            <svg viewBox="0 0 24 24">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            <span>Lägg till knapp</span>
        `;
        addBtn.addEventListener('click', () => this.addButton());
        return addBtn;
    },

    escapeHtml(str = '') {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }
};