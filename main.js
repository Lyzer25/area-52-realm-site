/* Main JS to load data, render grid, handle search/filter/sort and modal */
const DATA_PATH = 'data/characters.json';
let characters = [];
let filtered = [];

const el = (sel) => document.querySelector(sel);
const grid = el('#grid');
const searchInput = el('#search');
const chips = Array.from(document.querySelectorAll('.chip'));
const sortSelect = el('#sort');
const modal = el('#modal');
const modalContent = el('#modal-content');
const modalClose = el('#modal-close');

async function init() {
  try {
    const res = await fetch(DATA_PATH);
    if(!res.ok) throw new Error('Failed fetching data: ' + res.status);
    characters = await res.json();
    renderStats();
    applyFilters();
    attachListeners();
  } catch(e) {
    console.error(e);
    grid.innerHTML = '<div class="error">Failed to load character data.</div>';
  }
}

function renderStats(){
  const alliance = characters.filter(c => c.faction === 'Alliance').length;
  const horde = characters.filter(c => c.faction === 'Horde').length;
  el('#stat-alliance').textContent = alliance;
  el('#stat-horde').textContent = horde;
  el('#stat-overall').textContent = characters.length;
  el('#stat-updated').textContent = 'Last updated: ' + (new Date()).toLocaleString();
}

function applyFilters(){
  const q = searchInput.value.trim().toLowerCase();
  const faction = chips.find(c => c.classList.contains('active')).dataset.faction;
  filtered = characters.filter(c => {
    if(faction !== 'all' && c.faction !== faction) return false;
    if(!q) return true;
    return [c.name, c.class, c.guild, c.race].some(field => (field || '').toLowerCase().includes(q));
  });
  applySort();
  renderGrid();
}

function applySort(){
  const val = sortSelect.value;
  if(val === 'name') filtered.sort((a,b)=>a.name.localeCompare(b.name));
  else if(val === 'level_desc') filtered.sort((a,b)=>b.level - a.level);
  else if(val === 'last_online') filtered.sort((a,b)=> new Date(b.lastOnline) - new Date(a.lastOnline));
}

function renderGrid(){
  grid.innerHTML = '';
  if(filtered.length === 0){
    grid.innerHTML = '<div class="empty">No characters match your search.</div>';
    return;
  }
  for(const c of filtered){
    const card = document.createElement('button');
    card.className = 'card';
    card.setAttribute('data-id', c.id);
    card.innerHTML = `
      <img class="avatar" src="${c.avatar}" alt="${c.name}'s avatar">
      <div class="card-body">
        <h3>${c.name} <span class="badge">${c.level} • ${c.class}</span></h3>
        <div class="meta">${c.race} ${c.guild ? '• ' + c.guild : ''}<span class="badge">${c.faction}</span></div>
      </div>
    `;
    card.addEventListener('click', ()=> openModal(c));
    card.addEventListener('keydown', (ev)=>{ if(ev.key === 'Enter') openModal(c) });
    grid.appendChild(card);
  }
}

function openModal(c){
  modalContent.innerHTML = `
    <h2>${c.name} <small class="badge">${c.faction}</small></h2>
    <p><strong>Level:</strong> ${c.level} • <strong>Class:</strong> ${c.class} • <strong>Race:</strong> ${c.race}</p>
    <p><strong>Guild:</strong> ${c.guild || '—'}</p>
    <p><strong>Last online:</strong> ${new Date(c.lastOnline).toLocaleString()}</p>
    <p>${c.description || ''}</p>
    <h4>Achievements</h4>
    <ul>${(c.achievements||[]).map(a=>`<li>${a}</li>`).join('')}</ul>
  `;
  modal.setAttribute('aria-hidden','false');
  modal.focus();
}

function closeModal(){ modal.setAttribute('aria-hidden','true'); modalContent.innerHTML = '' }

function attachListeners(){
  searchInput.addEventListener('input', debounce(()=> applyFilters(), 220));
  chips.forEach(chip=>{
    chip.addEventListener('click', ()=> {
      chips.forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      applyFilters();
    });
  });
  sortSelect.addEventListener('change', applyFilters);
  modalClose.addEventListener('click', closeModal);
  document.addEventListener('keydown', (e)=> {
    if(e.key === 'Escape') closeModal();
  });
}

/* small utility: debounce */
function debounce(fn, wait){
  let t;
  return (...args)=>{ clearTimeout(t); t = setTimeout(()=> fn.apply(this,args), wait) };
}

window.addEventListener('DOMContentLoaded', init);
