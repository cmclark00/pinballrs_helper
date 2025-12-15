import './style.css'
import { PokedexDB, getPokemonImage, Pokemon } from './pokedex_data';
import { SaveParser, SaveData } from './save_parser';

// DOM Elements
const uploadSection = document.getElementById('upload-section')!;
const dashboard = document.getElementById('dashboard')!;
const fileInput = document.getElementById('save-file-input') as HTMLInputElement;
const demoBtn = document.getElementById('demo-mode-btn')!;
const pokedexGrid = document.getElementById('pokedex-grid')!;
const caughtCountEl = document.getElementById('caught-count')!;
const seenCountEl = document.getElementById('seen-count')!;
const missingCountEl = document.getElementById('missing-count')!;
const modalOverlay = document.getElementById('modal-overlay')!;
const modalContent = document.getElementById('modal-content')!;
const closeModalBtn = document.getElementById('close-modal')!;
const searchInput = document.getElementById('search-input') as HTMLInputElement;
const progressFill = document.getElementById('progress-fill')!;

// State
let currentData: SaveData = { caught: new Set(), seen: new Set() };
let currentFilter = 'all';

// Event Listeners
fileInput.addEventListener('change', handleFileUpload);
demoBtn.addEventListener('click', startDemoMode);
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        (e.target as HTMLElement).classList.add('active');
        currentFilter = (e.target as HTMLElement).dataset.filter || 'all';
        renderGrid();
    });
});
searchInput.addEventListener('input', () => {
    renderGrid();
});

closeModalBtn.addEventListener('click', () => {
    modalOverlay.classList.add('hidden');
});
modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) modalOverlay.classList.add('hidden');
});

function handleFileUpload(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        const buffer = e.target?.result as ArrayBuffer;
        if (buffer) {
            const parser = new SaveParser(buffer);
            currentData = parser.parse();
            transitionToDashboard();
        }
    };
    reader.readAsArrayBuffer(file);
}

function startDemoMode() {
    currentData = SaveParser.generateMockData(PokedexDB.length);
    transitionToDashboard();
}

function transitionToDashboard() {
    uploadSection.classList.add('hidden');
    dashboard.classList.remove('hidden');
    updateStats();
    renderGrid();
}

function updateStats() {
    let caught = 0;
    let seen = 0;
    let missing = 0;

    PokedexDB.forEach(mon => {
        const isCaught = currentData.caught.has(mon.internalId);
        const isSeen = currentData.seen.has(mon.internalId) || isCaught;

        if (isCaught) caught++;
        if (isSeen) seen++;
        if (!isCaught && !isSeen) missing++;
    });

    caughtCountEl.textContent = caught.toString();
    seenCountEl.textContent = seen.toString();
    missingCountEl.textContent = missing.toString();

    // Update Progress Bar
    const percentage = Math.round((caught / PokedexDB.length) * 100);
    progressFill.style.width = `${percentage}%`;
}

function renderGrid() {
    pokedexGrid.innerHTML = '';
    const searchTerm = searchInput.value.toLowerCase();

    PokedexDB.forEach(mon => {
        const isCaught = currentData.caught.has(mon.internalId);
        const isSeen = currentData.seen.has(mon.internalId) || isCaught;

        // Filter Logic
        if (currentFilter === 'caught' && !isCaught) return;
        if (currentFilter === 'missing' && isCaught) return;

        // Search Logic
        if (searchTerm && !mon.name.toLowerCase().includes(searchTerm)) return;

        const card = document.createElement('div');
        card.className = `poke-card ${isCaught ? 'caught' : isSeen ? 'seen' : 'missing'}`;
        card.onclick = () => showDetails(mon, isSeen);

        const imgUrl = getPokemonImage(mon.name);

        card.innerHTML = `
            <div class="poke-img-container">
                <img src="${imgUrl}" class="poke-img" loading="lazy" style="${!isSeen ? 'filter: brightness(0);' : ''}">
            </div>
            <div class="poke-id">#${(mon.internalId + 1).toString().padStart(3, '0')}</div>
            <div class="poke-name">${isSeen ? mon.name : '???'}</div>
        `;
        pokedexGrid.appendChild(card);
    });
}

function showDetails(mon: Pokemon, isSeen: boolean) {
    const imgUrl = getPokemonImage(mon.name);

    modalContent.innerHTML = `
        <div class="modal-header">
            <img src="${imgUrl}" class="modal-img" style="${!isSeen ? 'filter: brightness(0);' : ''}">
            <div class="modal-info">
                <h2>${isSeen ? mon.name : 'Unknown'}</h2>
                <div class="dex-num">#${(mon.internalId + 1).toString().padStart(3, '0')}</div>
            </div>
        </div>
        
        <div class="location-info">
            <h3>Locations</h3>
            <ul class="location-list">
                ${mon.locations.map(loc => `<li>${formatLocation(loc)}</li>`).join('')}
            </ul>
        </div>
    `;
    modalOverlay.classList.remove('hidden');
}

function formatLocation(loc: string): string {
    let formatted = loc;

    // Version Tags
    if (formatted.includes("Ruby")) formatted = formatted.replace("Ruby", '<span class="tag ruby">Ruby</span>');
    if (formatted.includes("Sapphire")) formatted = formatted.replace("Sapphire", '<span class="tag sapphire">Sapphire</span>');

    // Method/Area Tags
    if (formatted.includes("Egg Mode")) formatted = formatted.replace("Egg Mode", '<span class="tag egg">Egg Mode</span>');
    if (formatted.includes("Evolve")) formatted = formatted.replace("Evolve", '<span class="tag evolve">Evolve</span>');
    if (formatted.includes("Field")) formatted = formatted.replace("Field", '<span class="tag field">Field</span>');
    if (formatted.includes("Catch Mode")) formatted = formatted.replace("Catch Mode", '<span class="tag catch">Catch Mode</span>');
    if (formatted.includes("e-Reader")) formatted = formatted.replace("e-Reader", '<span class="tag ereader">e-Reader</span>');

    // Specific Areas
    formatted = formatted.replace(/(Cave|Ocean|Forest|Plains|Lake|Desert|Volcano|Ruins|Mountain|Safari Zone|Graveyard|Underwater|Sky Pillar)/g, '<span class="tag area">$1</span>');

    return formatted;
}
