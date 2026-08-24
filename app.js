// Gestione Archivio Chiavi Condominio v1.0.0
// Sviluppatori: mordyr, Claude (Anthropic)
// Data: 23 Agosto 2026

class KeyManagementApp {
    constructor() {
        this.db = {
            keys: [],
            deliveries: [],
            settings: {
                operators: [],
                currentOperator: '',
                backupLocal: '',
                googleDrive: '',
                autoBackup: true
            }
        };
        this.editingKeyId = null;
        this.backupInterval = null;
        this.logoDataUrl = null;
        this.init();
    }

    init() {
        this.loadFromStorage();
        this.setupEventListeners();
        this.updateOperatorSelect();
        this.updateUI();
        this.setupAutoBackup();
        this.checkOperatorSetup();

        // Carica logo in modo asincrono con più tempo
        setTimeout(() => this.loadLogo(), 2000);
    }

    // Carica logo come data URL per i PDF
    loadLogo() {
        const img = document.getElementById('headerLogo');
        if (!img) {
            console.warn('Logo non trovato nell\'header');
            return;
        }

        const loadImage = () => {
            try {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth || img.width;
                canvas.height = img.naturalHeight || img.height;

                if (canvas.width === 0 || canvas.height === 0) {
                    console.warn('Dimensioni logo non valide');
                    return;
                }

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0);
                this.logoDataUrl = canvas.toDataURL('image/jpeg', 0.9);
                console.log('✓ Logo caricato per PDF (dimensioni:', canvas.width, 'x', canvas.height, ')');
            } catch (e) {
                console.error('Errore nel caricamento del logo:', e);
            }
        };

        if (img.complete && img.naturalWidth > 0) {
            loadImage();
        } else {
            img.onload = loadImage;
            img.onerror = (e) => {
                console.error('Errore caricamento immagine logo:', e);
            };
        }
    }

    // Helper per aggiungere logo ai PDF
    addLogoToPDF(doc, x = 15, y = 10, width = 40, height = 15) {
        if (this.logoDataUrl) {
            try {
                doc.addImage(this.logoDataUrl, 'JPEG', x, y, width, height);
                return true;
            } catch (e) {
                console.error('Errore aggiunta logo al PDF:', e);
                return false;
            }
        }
        console.warn('Logo non disponibile per il PDF');
        return false;
    }

    // Storage con sincronizzazione multi-utente
    loadFromStorage() {
        try {
            const data = localStorage.getItem('keyManagementDB');
            if (data) {
                const parsed = JSON.parse(data);
                this.db = { ...this.db, ...parsed };
            }
        } catch (error) {
            console.error('Errore nel caricamento dei dati:', error);
        }

        // Controlla se ci sono aggiornamenti da altri utenti
        this.startStorageSync();
    }

    saveToStorage() {
        try {
            const data = JSON.stringify(this.db);
            localStorage.setItem('keyManagementDB', data);

            // Salva anche in sessionStorage per sincronizzazione cross-tab
            sessionStorage.setItem('lastUpdate', Date.now().toString());

            // Trigger backup automatico
            this.performBackup();
        } catch (error) {
            console.error('Errore nel salvataggio dei dati:', error);
            alert('Errore nel salvataggio dei dati!');
        }
    }

    // Sincronizzazione multi-utente tramite storage events
    startStorageSync() {
        window.addEventListener('storage', (e) => {
            if (e.key === 'keyManagementDB') {
                console.log('Rilevati aggiornamenti da altro utente, ricarico...');
                this.loadFromStorage();
                this.updateUI();
            }
        });

        // Check periodico per aggiornamenti
        setInterval(() => {
            const lastUpdate = sessionStorage.getItem('lastUpdate');
            const currentData = localStorage.getItem('keyManagementDB');

            if (currentData && currentData !== JSON.stringify(this.db)) {
                console.log('Sincronizzazione dati...');
                this.loadFromStorage();
                this.updateUI();
            }
        }, 2000);
    }

    promptOperatorName() {
        if (!this.db.settings.operator) {
            const name = prompt('Inserisci il tuo nome operatore:');
            if (name) {
                this.db.settings.operator = name.trim();
                this.saveSettings();
            }
        }
        document.getElementById('username').textContent = this.db.settings.operator || 'Non impostato';
    }

    checkOperatorSetup() {
        if (!this.db.settings.operators || this.db.settings.operators.length === 0) {
            alert('⚠️ Nessun operatore configurato!\n\nAccedi alle Impostazioni (⚙️) per aggiungere gli operatori.');
            this.openSettingsModal();
        }
    }

    updateOperatorSelect() {
        const select = document.getElementById('operatorSelect');
        select.innerHTML = '<option value="">Seleziona...</option>';

        if (this.db.settings.operators && this.db.settings.operators.length > 0) {
            this.db.settings.operators.forEach(op => {
                const option = document.createElement('option');
                option.value = op;
                option.textContent = op;
                select.appendChild(option);
            });
        }

        if (this.db.settings.currentOperator) {
            select.value = this.db.settings.currentOperator;
        }
    }

    getCurrentOperator() {
        return this.db.settings.currentOperator || 'Non specificato';
    }

    setupEventListeners() {
        // Tabs
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
        });

        // Header buttons (always present)
        this.addEventListenerSafe('settingsBtn', 'click', () => this.openSettingsModal());
        this.addEventListenerSafe('infoBtn', 'click', () => this.openInfoModal());
        this.addEventListenerSafe('operatorSelect', 'change', (e) => this.changeOperator(e.target.value));

        // Home buttons
        this.addEventListenerSafe('homeAddKeyBtn', 'click', () => this.openKeyModal());
        this.addEventListenerSafe('homeSearchKeyBtn', 'click', () => this.switchTab('search'));
        this.addEventListenerSafe('homeDeliveryBtn', 'click', () => this.openDeliveryModal());
        this.addEventListenerSafe('homeHistoryBtn', 'click', () => this.switchTab('history'));
        this.addEventListenerSafe('homePrintBtn', 'click', () => this.switchTab('reports'));
        this.addEventListenerSafe('homeBackupBtn', 'click', () => this.performBackup(true));

        // Keys tab buttons
        this.addEventListenerSafe('addKeyBtn', 'click', () => this.openKeyModal());
        this.addEventListenerSafe('backupNowBtn', 'click', () => this.performBackup(true));
        this.addEventListenerSafe('generateCodeBtn', 'click', () => this.generateUniqueCode());

        // Delivery tab buttons
        this.addEventListenerSafe('addDeliveryBtn', 'click', () => this.openDeliveryModal());
        this.addEventListenerSafe('deliverySearchKey', 'input', (e) => this.filterDeliveryKeys(e.target.value));
        this.addEventListenerSafe('deliveryKeyCode', 'change', (e) => this.updateDeliveryType(e.target.value));

        // Search tab
        this.addEventListenerSafe('searchBtn', 'click', () => this.performSearch());
        this.addEventListenerSafe('clearSearchBtn', 'click', () => this.clearSearch());
        this.addEventListenerSafe('searchCondominioSelect', 'change', (e) => this.toggleCustomSearch(e.target.value));

        // History tab
        this.addEventListenerSafe('viewHistoryBtn', 'click', () => this.viewKeyHistory());
        this.addEventListenerSafe('clearHistoryBtn', 'click', () => this.clearHistory());
        this.addEventListenerSafe('historyKeySelect', 'change', (e) => this.toggleHistorySearch(e.target.value));
        this.addEventListenerSafe('historySearchInput', 'input', (e) => this.performHistorySearch(e.target.value));

        // Reports tab
        this.addEventListenerSafe('generatePdfBtn', 'click', () => this.generatePDF());

        // Forms
        this.addEventListenerSafe('keyForm', 'submit', (e) => this.handleKeySubmit(e));
        this.addEventListenerSafe('deliveryForm', 'submit', (e) => this.handleDeliverySubmit(e));
        this.addEventListenerSafe('settingsForm', 'submit', (e) => this.handleSettingsSubmit(e));

        // Modal close buttons
        document.querySelectorAll('.close').forEach(btn => {
            btn.addEventListener('click', () => this.closeModals());
        });

        this.addEventListenerSafe('cancelKeyBtn', 'click', () => this.closeModals());
        this.addEventListenerSafe('cancelDeliveryBtn', 'click', () => this.closeModals());
        this.addEventListenerSafe('cancelSettingsBtn', 'click', () => this.closeModals());

        // Close modal on outside click
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModals();
            }
        });
    }

    // Helper per aggiungere event listener in modo sicuro
    addEventListenerSafe(elementId, event, handler) {
        const element = document.getElementById(elementId);
        if (element) {
            element.addEventListener(event, handler);
        }
    }

    changeOperator(operator) {
        if (!operator) return;
        this.db.settings.currentOperator = operator;
        this.saveSettings();
    }

    setupAutoBackup() {
        if (this.db.settings.autoBackup) {
            if (this.backupInterval) {
                clearInterval(this.backupInterval);
            }
            // Backup automatico ogni 5 minuti (300000 ms)
            this.backupInterval = setInterval(() => {
                this.performBackup();
            }, 300000);
            console.log('Backup automatico attivato (ogni 5 minuti)');
        }
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));

        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(tabName).classList.add('active');

        if (tabName === 'reports') {
            this.updateReportFilters();
        }
        if (tabName === 'search') {
            this.updateSearchCondominioSelect();
        }
        if (tabName === 'history') {
            this.updateHistoryKeySelect();
        }
    }

    // Generazione codice univoco
    generateUniqueCode() {
        const prefix = 'K';
        let code;
        let attempts = 0;

        do {
            const number = String(this.db.keys.length + 1 + attempts).padStart(4, '0');
            code = prefix + number;
            attempts++;
        } while (this.db.keys.some(k => k.codice === code) && attempts < 1000);

        document.getElementById('keyCodice').value = code;
    }

    // Gestione Chiavi
    openKeyModal(keyId = null) {
        const modal = document.getElementById('keyModal');
        const title = document.getElementById('keyModalTitle');
        const form = document.getElementById('keyForm');

        if (keyId) {
            const key = this.db.keys.find(k => k.id === keyId);
            if (key) {
                title.textContent = 'Modifica Chiave';
                document.getElementById('keyCodice').value = key.codice;
                document.getElementById('keyCondominio').value = key.condominio;
                document.getElementById('keyProprietario').value = key.proprietario;
                document.getElementById('keyNote').value = key.note || '';
                this.editingKeyId = keyId;
            }
        } else {
            title.textContent = 'Aggiungi Chiave';
            form.reset();
            this.editingKeyId = null;
            // Genera codice automaticamente per nuove chiavi
            this.generateUniqueCode();
        }

        modal.style.display = 'block';
    }

    handleKeySubmit(e) {
        e.preventDefault();

        const codice = document.getElementById('keyCodice').value.trim();
        const condominio = document.getElementById('keyCondominio').value.trim();
        const proprietario = document.getElementById('keyProprietario').value.trim();
        const note = document.getElementById('keyNote').value.trim();

        // Verifica codice univoco
        if (!this.editingKeyId && this.db.keys.some(k => k.codice === codice)) {
            alert('Codice già esistente! Inserisci un codice univoco.');
            return;
        }

        if (this.editingKeyId) {
            // Modifica
            const key = this.db.keys.find(k => k.id === this.editingKeyId);
            if (key) {
                key.codice = codice;
                key.condominio = condominio;
                key.proprietario = proprietario;
                key.note = note;
                key.updatedAt = new Date().toISOString();
            }
        } else {
            // Nuova chiave
            const newKey = {
                id: Date.now().toString(),
                codice,
                condominio,
                proprietario,
                note,
                stato: 'disponibile',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            this.db.keys.push(newKey);
        }

        this.saveToStorage();
        this.updateUI();
        this.closeModals();
    }

    deleteKey(keyId) {
        if (confirm('Sei sicuro di voler eliminare questa chiave?')) {
            this.db.keys = this.db.keys.filter(k => k.id !== keyId);
            // Elimina anche le consegne associate
            this.db.deliveries = this.db.deliveries.filter(d => d.keyId !== keyId);
            this.saveToStorage();
            this.updateUI();
        }
    }

    // Gestione Consegne
    openDeliveryModal() {
        const modal = document.getElementById('deliveryModal');
        const select = document.getElementById('deliveryKeyCode');
        const searchInput = document.getElementById('deliverySearchKey');

        // Reset ricerca
        searchInput.value = '';

        // Popola select con tutte le chiavi
        this.populateDeliveryKeySelect(this.db.keys);

        // Imposta data corrente
        const now = new Date();
        const localDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
            .toISOString().slice(0, 16);
        document.getElementById('deliveryDate').value = localDateTime;

        document.getElementById('deliveryForm').reset();
        document.getElementById('deliveryDate').value = localDateTime;
        modal.style.display = 'block';
    }

    openDeliveryModalWithKey(keyId) {
        this.openDeliveryModal();

        // Preseleziona la chiave
        const select = document.getElementById('deliveryKeyCode');
        select.value = keyId;

        // Aggiorna il tipo in base allo stato
        this.updateDeliveryType(keyId);

        // Scroll alla chiave selezionata se necessario
        const selectedOption = select.querySelector(`option[value="${keyId}"]`);
        if (selectedOption) {
            selectedOption.scrollIntoView({ block: 'nearest' });
        }
    }

    populateDeliveryKeySelect(keys) {
        const select = document.getElementById('deliveryKeyCode');
        select.innerHTML = '';

        if (keys.length === 0) {
            const option = document.createElement('option');
            option.textContent = 'Nessuna chiave trovata';
            option.disabled = true;
            select.appendChild(option);
            return;
        }

        keys.forEach(key => {
            const option = document.createElement('option');
            option.value = key.id;
            option.textContent = `${key.codice} - ${key.condominio} (${key.proprietario}) [${key.stato}]`;
            select.appendChild(option);
        });
    }

    filterDeliveryKeys(searchTerm) {
        const term = searchTerm.toLowerCase().trim();

        if (!term) {
            this.populateDeliveryKeySelect(this.db.keys);
            return;
        }

        const filtered = this.db.keys.filter(key =>
            key.condominio.toLowerCase().includes(term) ||
            key.proprietario.toLowerCase().includes(term) ||
            key.codice.toLowerCase().includes(term)
        );

        this.populateDeliveryKeySelect(filtered);
    }

    updateDeliveryType(keyId) {
        const typeSelect = document.getElementById('deliveryType');
        const typeHint = document.getElementById('deliveryTypeHint');
        const modalTitle = document.getElementById('deliveryModalTitle');
        const nameInput = document.getElementById('deliveryName');
        const reasonGroup = document.getElementById('deliveryReasonGroup');
        const reasonInput = document.getElementById('deliveryReason');

        if (!keyId) {
            typeSelect.disabled = true;
            typeHint.textContent = '';
            modalTitle.textContent = 'Nuova Consegna/Riconsegna';
            nameInput.value = '';
            reasonGroup.style.display = 'block';
            reasonInput.required = true;
            return;
        }

        const key = this.db.keys.find(k => k.id === keyId);
        if (!key) return;

        typeSelect.disabled = false;

        if (key.stato === 'disponibile') {
            typeSelect.value = 'consegna';
            typeHint.textContent = `✓ Chiave disponibile - Procedi con la CONSEGNA`;
            typeHint.style.color = 'var(--success-color)';
            modalTitle.textContent = 'Consegna Chiave';
            nameInput.value = '';
            reasonGroup.style.display = 'block';
            reasonInput.required = true;
        } else {
            typeSelect.value = 'riconsegna';
            typeHint.textContent = `⚠ Chiave già consegnata - Procedi con la RICONSEGNA`;
            typeHint.style.color = 'var(--warning-color)';
            modalTitle.textContent = 'Riconsegna Chiave';
            reasonGroup.style.display = 'none';
            reasonInput.required = false;
            reasonInput.value = 'Riconsegna';

            // Trova l'ultima consegna per precompilare il nome
            const lastDelivery = this.db.deliveries
                .filter(d => d.keyId === keyId && d.tipo === 'consegna')
                .sort((a, b) => new Date(b.data) - new Date(a.data))[0];

            if (lastDelivery) {
                nameInput.value = lastDelivery.nome;
                typeHint.textContent += ` da ${lastDelivery.nome}`;
            } else {
                nameInput.value = '';
            }
        }
    }

    handleDeliverySubmit(e) {
        e.preventDefault();

        const keyId = document.getElementById('deliveryKeyCode').value;
        const type = document.getElementById('deliveryType').value;
        const date = document.getElementById('deliveryDate').value;
        const name = document.getElementById('deliveryName').value.trim();
        const reason = document.getElementById('deliveryReason').value.trim() || 'Riconsegna';

        const key = this.db.keys.find(k => k.id === keyId);
        if (!key) return;

        // Verifica coerenza tipo/stato
        if (type === 'consegna' && key.stato === 'consegnata') {
            alert('Questa chiave è già consegnata! Effettua prima una riconsegna.');
            return;
        }
        if (type === 'riconsegna' && key.stato === 'disponibile') {
            alert('Questa chiave non risulta consegnata!');
            return;
        }

        const delivery = {
            id: Date.now().toString(),
            keyId,
            tipo: type,
            data: date,
            nome: name,
            motivazione: reason,
            operator: this.getCurrentOperator(),
            createdAt: new Date().toISOString()
        };

        this.db.deliveries.push(delivery);

        // Aggiorna stato chiave
        key.stato = type === 'consegna' ? 'consegnata' : 'disponibile';
        key.updatedAt = new Date().toISOString();

        this.saveToStorage();
        this.updateUI();
        this.closeModals();

        // Chiedi stampa ricevuta SOLO per le consegne
        if (type === 'consegna') {
            if (confirm('✓ Consegna completata!\n\nVuoi stampare la ricevuta?')) {
                this.printReceipt(delivery, key);
            }
        } else {
            alert('✓ Riconsegna completata con successo!');
        }
    }

    printReceipt(delivery, key) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Logo
        const hasLogo = this.addLogoToPDF(doc, 15, 10, 40, 15);
        const titleY = hasLogo ? 20 : 10;

        // Intestazione
        doc.setFontSize(20);
        doc.setFont(undefined, 'bold');
        doc.text('RICEVUTA DI ' + (delivery.tipo === 'consegna' ? 'CONSEGNA' : 'RICONSEGNA'), 105, titleY, { align: 'center' });

        // Linea separatore
        doc.setLineWidth(0.5);
        doc.line(20, titleY + 10, 190, titleY + 10);

        // Info chiave
        const startY = titleY + 20;
        doc.setFontSize(12);
        doc.setFont(undefined, 'bold');
        doc.text('DATI CHIAVE', 20, startY);

        doc.setFont(undefined, 'normal');
        doc.setFontSize(11);
        doc.text(`Codice: ${key.codice}`, 20, startY + 10);
        doc.text(`Condominio: ${key.condominio}`, 20, startY + 17);
        doc.text(`Proprietario: ${key.proprietario}`, 20, startY + 24);

        let yPos = startY + 24;
        if (key.note) {
            doc.setFontSize(10);
            doc.setTextColor(100);
            const noteLines = doc.splitTextToSize(`Note: ${key.note}`, 170);
            doc.text(noteLines, 20, startY + 31);
            yPos = startY + 31 + (noteLines.length * 5);
            doc.setTextColor(0);
            doc.setFontSize(11);
        }

        // Linea separatore
        yPos += 6;
        doc.line(20, yPos, 190, yPos);

        // Info operazione
        doc.setFont(undefined, 'bold');
        doc.setFontSize(12);
        doc.text('DATI OPERAZIONE', 20, yPos + 10);

        doc.setFont(undefined, 'normal');
        doc.setFontSize(11);
        doc.text(`Tipo: ${delivery.tipo === 'consegna' ? 'CONSEGNA' : 'RICONSEGNA'}`, 20, yPos + 20);
        doc.text(`Data e Ora: ${new Date(delivery.data).toLocaleString('it-IT')}`, 20, yPos + 27);
        doc.text(`${delivery.tipo === 'consegna' ? 'Consegnata a' : 'Riconsegnata da'}: ${delivery.nome}`, 20, yPos + 34);

        let nextY = yPos + 34;
        if (delivery.tipo === 'consegna') {
            doc.text(`Motivazione: ${delivery.motivazione}`, 20, yPos + 41);
            nextY = yPos + 41;
        }

        doc.text(`Operatore: ${delivery.operator}`, 20, nextY + 7);

        // Linea separatore
        const lineY = nextY + 14;
        doc.line(20, lineY, 190, lineY);

        // Firme
        const signY = lineY + 20;
        doc.setFont(undefined, 'bold');
        doc.text('FIRME', 20, signY);

        doc.setFont(undefined, 'normal');
        doc.text('Firma Operatore', 20, signY + 20);
        doc.line(20, signY + 22, 85, signY + 22);

        doc.text('Firma ' + (delivery.tipo === 'consegna' ? 'Ricevente' : 'Consegnante'), 110, signY + 20);
        doc.line(110, signY + 22, 175, signY + 22);

        // Note
        const noteY = signY + 40;
        doc.setFontSize(9);
        doc.setTextColor(100);
        doc.text('Note:', 20, noteY);
        doc.line(20, noteY + 2, 190, noteY + 2);
        doc.line(20, noteY + 10, 190, noteY + 10);
        doc.line(20, noteY + 18, 190, noteY + 18);

        // Footer
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text('Gestione Archivio Chiavi v1.0.0', 105, 280, { align: 'center' });
        doc.text(`Documento generato il ${new Date().toLocaleString('it-IT')}`, 105, 285, { align: 'center' });

        // Stampa
        doc.autoPrint();
        window.open(doc.output('bloburl'), '_blank');
    }

    deleteDelivery(deliveryId) {
        if (confirm('Sei sicuro di voler eliminare questa registrazione?')) {
            this.db.deliveries = this.db.deliveries.filter(d => d.id !== deliveryId);
            this.saveToStorage();
            this.updateUI();
        }
    }

    // Ricerca
    updateSearchCondominioSelect() {
        const select = document.getElementById('searchCondominioSelect');
        const condomini = [...new Set(this.db.keys.map(k => k.condominio))].sort();

        // Mantieni le prime due opzioni
        select.innerHTML = `
            <option value="">Seleziona condominio...</option>
            <option value="__custom__">🔍 Ricerca libera</option>
        `;

        condomini.forEach(c => {
            const option = document.createElement('option');
            option.value = c;
            option.textContent = c;
            select.appendChild(option);
        });
    }

    toggleCustomSearch(value) {
        const customContainer = document.getElementById('customSearchContainer');
        const customInput = document.getElementById('searchCondominioCustom');

        if (value === '__custom__') {
            customContainer.style.display = 'block';
            customInput.focus();
        } else {
            customContainer.style.display = 'none';
            customInput.value = '';
        }
    }

    performSearch() {
        const selectValue = document.getElementById('searchCondominioSelect').value;
        const customValue = document.getElementById('searchCondominioCustom').value.trim().toLowerCase();
        const proprietario = document.getElementById('searchProprietario').value.trim().toLowerCase();

        let results = this.db.keys;

        // Filtra per condominio
        if (selectValue && selectValue !== '__custom__') {
            results = results.filter(k => k.condominio === selectValue);
        } else if (selectValue === '__custom__' && customValue) {
            results = results.filter(k => k.condominio.toLowerCase().includes(customValue));
        }

        // Filtra per proprietario
        if (proprietario) {
            results = results.filter(k => k.proprietario.toLowerCase().includes(proprietario));
        }

        this.displaySearchResults(results);
    }

    clearSearch() {
        document.getElementById('searchCondominioSelect').value = '';
        document.getElementById('searchCondominioCustom').value = '';
        document.getElementById('searchProprietario').value = '';
        document.getElementById('customSearchContainer').style.display = 'none';
        document.getElementById('searchResultsBody').innerHTML = '';
    }

    // Storico Movimenti
    updateHistoryKeySelect() {
        const select = document.getElementById('historyKeySelect');
        select.innerHTML = `
            <option value="">Seleziona una chiave...</option>
            <option value="__search__">🔍 Ricerca libera</option>
        `;

        this.db.keys.forEach(key => {
            const option = document.createElement('option');
            option.value = key.id;
            option.textContent = `${key.codice} - ${key.condominio} (${key.proprietario})`;
            select.appendChild(option);
        });
    }

    toggleHistorySearch(value) {
        const searchContainer = document.getElementById('historySearchContainer');
        const searchInput = document.getElementById('historySearchInput');
        const detailsDiv = document.getElementById('historyDetails');
        const searchResults = document.getElementById('historySearchResults');

        if (value === '__search__') {
            searchContainer.style.display = 'block';
            searchInput.focus();
            detailsDiv.style.display = 'none';
            searchResults.style.display = 'none';
        } else {
            searchContainer.style.display = 'none';
            searchInput.value = '';
            searchResults.style.display = 'none';
        }
    }

    performHistorySearch(searchTerm) {
        const term = searchTerm.toLowerCase().trim();

        if (!term) {
            document.getElementById('historySearchResults').style.display = 'none';
            return;
        }

        const results = this.db.keys.filter(key =>
            key.codice.toLowerCase().includes(term) ||
            key.condominio.toLowerCase().includes(term) ||
            key.proprietario.toLowerCase().includes(term)
        );

        this.displayHistorySearchResults(results);
    }

    displayHistorySearchResults(results) {
        const searchResults = document.getElementById('historySearchResults');
        const tbody = document.getElementById('historySearchBody');
        tbody.innerHTML = '';

        if (results.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Nessun risultato trovato</td></tr>';
            searchResults.style.display = 'block';
            return;
        }

        results.forEach(key => {
            const movementsCount = this.db.deliveries.filter(d => d.keyId === key.id).length;
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${key.codice}</strong></td>
                <td>${key.condominio}</td>
                <td>${key.proprietario}</td>
                <td><span class="badge badge-success">${movementsCount} movimenti</span></td>
                <td>
                    <button class="btn btn-primary btn-small" onclick="app.viewHistoryForKey('${key.id}')">📋 Visualizza</button>
                </td>
            `;
            tbody.appendChild(row);
        });

        searchResults.style.display = 'block';
    }

    viewHistoryForKey(keyId) {
        // Reset search e seleziona la chiave
        document.getElementById('historyKeySelect').value = keyId;
        document.getElementById('historySearchContainer').style.display = 'none';
        document.getElementById('historySearchInput').value = '';
        document.getElementById('historySearchResults').style.display = 'none';

        // Visualizza lo storico
        this.viewKeyHistoryById(keyId);
    }

    viewKeyHistory() {
        const keyId = document.getElementById('historyKeySelect').value;

        if (!keyId || keyId === '__search__') {
            if (keyId !== '__search__') {
                alert('Seleziona una chiave per visualizzare lo storico');
            }
            return;
        }

        this.viewKeyHistoryById(keyId);
    }

    viewKeyHistoryById(keyId) {
        const key = this.db.keys.find(k => k.id === keyId);
        if (!key) return;

        // Mostra dettagli chiave
        document.getElementById('historyKeyCodice').textContent = key.codice;
        document.getElementById('historyKeyCondominio').textContent = key.condominio;
        document.getElementById('historyKeyProprietario').textContent = key.proprietario;

        const statoSpan = document.getElementById('historyKeyStato');
        statoSpan.innerHTML = `<span class="badge ${key.stato === 'disponibile' ? 'badge-success' : 'badge-warning'}">
            ${key.stato === 'disponibile' ? '✓ Disponibile' : '⚠ Consegnata'}
        </span>`;

        // Filtra e ordina movimenti per questa chiave
        const movements = this.db.deliveries
            .filter(d => d.keyId === keyId)
            .sort((a, b) => new Date(b.data) - new Date(a.data));

        // Popola tabella storico
        const tbody = document.getElementById('historyTableBody');
        tbody.innerHTML = '';

        if (movements.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Nessun movimento registrato per questa chiave</td></tr>';
        } else {
            movements.forEach(movement => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${new Date(movement.data).toLocaleString('it-IT')}</td>
                    <td><span class="badge ${movement.tipo === 'consegna' ? 'badge-warning' : 'badge-success'}">
                        ${movement.tipo === 'consegna' ? '📤 Consegna' : '📥 Riconsegna'}
                    </span></td>
                    <td>${movement.nome}</td>
                    <td>${movement.motivazione}</td>
                    <td>${movement.operator || 'N/D'}</td>
                `;
                tbody.appendChild(row);
            });
        }

        document.getElementById('historyDetails').style.display = 'block';
    }

    clearHistory() {
        document.getElementById('historyKeySelect').value = '';
        document.getElementById('historySearchContainer').style.display = 'none';
        document.getElementById('historySearchInput').value = '';
        document.getElementById('historyDetails').style.display = 'none';
        document.getElementById('historySearchResults').style.display = 'none';
        document.getElementById('historyTableBody').innerHTML = '';
    }

    displaySearchResults(results) {
        const tbody = document.getElementById('searchResultsBody');
        tbody.innerHTML = '';

        if (results.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">Nessun risultato trovato</td></tr>';
            return;
        }

        results.forEach(key => {
            const lastDelivery = this.db.deliveries
                .filter(d => d.keyId === key.id)
                .sort((a, b) => new Date(b.data) - new Date(a.data))[0];

            const row = document.createElement('tr');
            row.className = 'clickable-row';
            row.dataset.keyId = key.id;
            row.innerHTML = `
                <td>${key.codice}</td>
                <td>${key.condominio}</td>
                <td>${key.proprietario}</td>
                <td><span class="badge ${key.stato === 'disponibile' ? 'badge-success' : 'badge-warning'}">
                    ${key.stato === 'disponibile' ? 'Disponibile' : 'Consegnata'}
                </span></td>
                <td>${lastDelivery ? `${lastDelivery.tipo} - ${new Date(lastDelivery.data).toLocaleString('it-IT')}` : 'Nessuna'}</td>
            `;

            // Aggiungi evento click per aprire modal consegna
            row.addEventListener('click', () => this.openDeliveryModalWithKey(key.id));

            tbody.appendChild(row);
        });
    }

    // Generazione PDF
    updateReportFilters() {
        const condominioSelect = document.getElementById('filterCondominio');
        const proprietarioSelect = document.getElementById('filterProprietario');

        // Ottieni valori unici
        const condomini = [...new Set(this.db.keys.map(k => k.condominio))].sort();
        const proprietari = [...new Set(this.db.keys.map(k => k.proprietario))].sort();

        condominioSelect.innerHTML = '<option value="">Tutti</option>';
        condomini.forEach(c => {
            const option = document.createElement('option');
            option.value = c;
            option.textContent = c;
            condominioSelect.appendChild(option);
        });

        proprietarioSelect.innerHTML = '<option value="">Tutti</option>';
        proprietari.forEach(p => {
            const option = document.createElement('option');
            option.value = p;
            option.textContent = p;
            proprietarioSelect.appendChild(option);
        });
    }

    generatePDF() {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        const filterCondominio = document.getElementById('filterCondominio').value;
        const filterProprietario = document.getElementById('filterProprietario').value;
        const filterStato = document.getElementById('filterStato').value;

        // Filtra chiavi
        let filteredKeys = this.db.keys;

        if (filterCondominio) {
            filteredKeys = filteredKeys.filter(k => k.condominio === filterCondominio);
        }
        if (filterProprietario) {
            filteredKeys = filteredKeys.filter(k => k.proprietario === filterProprietario);
        }
        if (filterStato) {
            filteredKeys = filteredKeys.filter(k => k.stato === filterStato);
        }

        // Logo
        const hasLogo = this.addLogoToPDF(doc, 15, 10, 40, 15);
        const startY = hasLogo ? 30 : 20;

        // Intestazione
        doc.setFontSize(18);
        doc.text('Archivio Chiavi Condominio', 14, startY);

        doc.setFontSize(10);
        doc.text(`Data: ${new Date().toLocaleDateString('it-IT')}`, 14, startY + 8);
        doc.text(`Operatore: ${this.getCurrentOperator()}`, 14, startY + 14);

        // Filtri applicati
        let filterText = 'Filtri: ';
        if (filterCondominio) filterText += `Condominio: ${filterCondominio} `;
        if (filterProprietario) filterText += `Proprietario: ${filterProprietario} `;
        if (filterStato) filterText += `Stato: ${filterStato} `;
        if (!filterCondominio && !filterProprietario && !filterStato) filterText += 'Nessuno';

        doc.text(filterText, 14, startY + 20);

        // Tabella
        const tableData = filteredKeys.map(key => [
            key.codice,
            key.condominio,
            key.proprietario,
            key.stato === 'disponibile' ? 'Disponibile' : 'Consegnata'
        ]);

        doc.autoTable({
            startY: startY + 25,
            head: [['Codice', 'Condominio', 'Proprietario', 'Stato']],
            body: tableData,
            styles: { fontSize: 9 },
            headStyles: { fillColor: [37, 99, 235] }
        });

        // Footer
        const pageCount = doc.internal.getNumberOfPages();
        for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.text(
                `Pagina ${i} di ${pageCount}`,
                doc.internal.pageSize.getWidth() / 2,
                doc.internal.pageSize.getHeight() - 10,
                { align: 'center' }
            );
        }

        // Salva PDF
        const filename = `archivio-chiavi-${new Date().toISOString().split('T')[0]}.pdf`;
        doc.save(filename);
    }

    // Backup
    performBackup(manual = false) {
        const timestamp = new Date().toISOString();
        const backupData = JSON.stringify(this.db, null, 2);
        const filename = `backup-chiavi-${timestamp.replace(/:/g, '-').split('.')[0]}.json`;

        // Download backup
        const blob = new Blob([backupData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;

        if (manual) {
            a.click();
            alert('Backup eseguito con successo!');
        } else {
            // Backup silenzioso
            console.log(`Backup automatico eseguito: ${filename}`);
        }

        URL.revokeObjectURL(url);

        // Aggiorna ultimo backup
        document.getElementById('lastBackup').textContent = new Date().toLocaleString('it-IT');

        // Nota: Il backup su Google Drive richiederebbe autenticazione OAuth2
        // Per una implementazione completa, sarebbe necessario integrare l'API di Google Drive
        if (this.db.settings.googleDrive && manual) {
            alert('Funzionalità Google Drive richiede configurazione OAuth2.\nIl backup è stato salvato localmente.');
        }
    }

    // Impostazioni
    openSettingsModal() {
        const modal = document.getElementById('settingsModal');

        // Carica operatori (uno per riga)
        const operatorsText = this.db.settings.operators ? this.db.settings.operators.join('\n') : '';
        document.getElementById('settingsOperators').value = operatorsText;

        document.getElementById('settingsBackupLocal').value = this.db.settings.backupLocal || '';
        document.getElementById('settingsGoogleDrive').value = this.db.settings.googleDrive || '';
        document.getElementById('settingsAutoBackup').checked = this.db.settings.autoBackup;
        modal.style.display = 'block';
    }

    handleSettingsSubmit(e) {
        e.preventDefault();

        // Gestione operatori
        const operatorsText = document.getElementById('settingsOperators').value.trim();
        const operators = operatorsText
            .split('\n')
            .map(op => op.trim())
            .filter(op => op.length > 0);

        if (operators.length === 0) {
            alert('Devi inserire almeno un operatore!');
            return;
        }

        this.db.settings.operators = operators;

        // Se l'operatore corrente non è più nella lista, resettalo
        if (!operators.includes(this.db.settings.currentOperator)) {
            this.db.settings.currentOperator = '';
        }

        this.db.settings.backupLocal = document.getElementById('settingsBackupLocal').value.trim();
        this.db.settings.googleDrive = document.getElementById('settingsGoogleDrive').value.trim();
        this.db.settings.autoBackup = document.getElementById('settingsAutoBackup').checked;

        this.saveSettings();
        this.updateOperatorSelect();
        this.setupAutoBackup();
        this.closeModals();
        alert('Impostazioni salvate con successo!');
    }

    saveSettings() {
        this.saveToStorage();
    }

    // Modal Info
    openInfoModal() {
        document.getElementById('infoModal').style.display = 'block';
    }

    closeModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.style.display = 'none';
        });
        this.editingKeyId = null;
    }

    // Update UI
    updateUI() {
        this.updateKeysTable();
        this.updateDeliveryTable();
    }

    updateKeysTable() {
        const tbody = document.getElementById('keysTableBody');
        tbody.innerHTML = '';

        if (this.db.keys.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-state"><h3>Nessuna chiave registrata</h3><p>Clicca su "Aggiungi Chiave" per iniziare</p></td></tr>';
            return;
        }

        this.db.keys.forEach(key => {
            const row = document.createElement('tr');
            const noteDisplay = key.note ? (key.note.length > 30 ? key.note.substring(0, 30) + '...' : key.note) : '-';
            row.innerHTML = `
                <td><strong>${key.codice}</strong></td>
                <td>${key.condominio}</td>
                <td>${key.proprietario}</td>
                <td title="${key.note || ''}">${noteDisplay}</td>
                <td><span class="badge ${key.stato === 'disponibile' ? 'badge-success' : 'badge-warning'}">
                    ${key.stato === 'disponibile' ? '✓ Disponibile' : '⚠ Consegnata'}
                </span></td>
                <td>
                    <button class="btn btn-primary btn-small" onclick="app.openKeyModal('${key.id}')">✏️ Modifica</button>
                    <button class="btn btn-danger btn-small" onclick="app.deleteKey('${key.id}')">🗑️ Elimina</button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    updateDeliveryTable() {
        const tbody = document.getElementById('deliveryTableBody');
        tbody.innerHTML = '';

        if (this.db.deliveries.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="empty-state"><h3>Nessuna consegna registrata</h3><p>Clicca su "Nuova Consegna/Riconsegna" per iniziare</p></td></tr>';
            return;
        }

        // Ordina per data decrescente
        const sortedDeliveries = [...this.db.deliveries].sort((a, b) =>
            new Date(b.data) - new Date(a.data)
        );

        sortedDeliveries.forEach(delivery => {
            const key = this.db.keys.find(k => k.id === delivery.keyId);
            if (!key) return;

            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${new Date(delivery.data).toLocaleString('it-IT')}</td>
                <td><strong>${key.codice}</strong></td>
                <td>${key.condominio}</td>
                <td><span class="badge ${delivery.tipo === 'consegna' ? 'badge-warning' : 'badge-success'}">
                    ${delivery.tipo === 'consegna' ? '📤 Consegna' : '📥 Riconsegna'}
                </span></td>
                <td>${delivery.nome}</td>
                <td>${delivery.motivazione}</td>
                <td>
                    <button class="btn btn-danger btn-small" onclick="app.deleteDelivery('${delivery.id}')">🗑️ Elimina</button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }
}

// Inizializza app
const app = new KeyManagementApp();
