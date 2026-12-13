// Cada símbolo se dibuja en una cuadrícula propia de 24 unidades.
const drawings={
 swap:"M7 21V3L3 7M7 3l4 4M17 3v18l-4-4m4 4 4-4",
 map:'M3 5.5 9 3l6 2.5L21 3v15.5L15 21l-6-2.5L3 21ZM9 3v15.5m6-13V21',
 route:'M3 18a3 3 0 1 0 6 0 3 3 0 0 0-6 0M9 18h8a3 3 0 0 0 0-6H7a3 3 0 0 1 0-6h13m-4-4 4 4-4 4',
 target:'M5 21V4Q9 1 13 4T21 4l-2 5 2 4q-4 3-8 0t-8 0',
 trophy:'M3 20V10h6V4h6v9h6v7H3M9 10v10m6-7v7',
 leaf:'M4 20 15 9M6 17C0 4 13 6 20 3c0 11-2 18-14 14Z',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5 5',
 'map-pin':'M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12ZM10 10a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
 'locate-fixed':'M4 12a8 8 0 1 1 16 0 8 8 0 1 1-16 0M12 1v4m0 14v4M1 12h4m14 0h4M10 12a2 2 0 1 1 4 0 2 2 0 1 1-4 0',
 'layout-grid':'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 bookmark:'M6 3.5Q6 3 7 3h10q1 0 1 .5V21l-6-4-6 4Z',
 x:'M5 5l14 14m0-14L5 19',arrow:'M3 12h17m-7-7 7 7-7 7',
 check:'m4 12 5 5L20 6',
 thermometer:'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0ZM12 10v7m6-11h3m-3 4h2',
 camera:'M3 7h5l2-3h4l2 3h5v13H3Zm5 6a4 4 0 1 0 8 0 4 4 0 0 0-8 0',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7Z',
 user:'M8 8a4 4 0 1 1 8 0 4 4 0 1 1-8 0ZM4 21a8 6 0 0 1 16 0',
 footprints:'M3 12h18m-4-4 4 4-4 4',
 sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2m0-16-2 2M6 18l-2 2'
}
const solids={
 droplet:'M12 1C9 6 4 10 4 14a8 8 0 0 0 16 0c0-4-5-8-8-13ZM8 13q1 4 4 5c-4 1-6-2-4-5Z',
 trees:'M11 22v-6H5a4 4 0 0 1-1-8A8 8 0 0 1 20 8a4 4 0 0 1-1 8h-6v6ZM12 15l5-6-5 3-4-3Z',
 landmark:'M2 21V11a10 10 0 0 1 20 0v10h-7V11a3 3 0 0 0-6 0v10Z',
 star:'M12 0C14 9 15 10 24 12 15 14 14 15 12 24 10 15 9 14 0 12 9 10 10 9 12 0Z'
}
function icon(name){
 return '<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" '+(solids[name]?'fill="currentColor" fill-rule="evenodd"':'fill="none" stroke="currentColor" stroke-width="1.8"')+'><path d="'+(solids[name]||drawings[name])+'"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
