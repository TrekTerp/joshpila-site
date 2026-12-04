const lines={
 book:'<path d="M3 4.5c3-1 6-.5 9 1.2 3-1.7 6-2.2 9-1.2v14c-3-.8-6-.2-9 1.3-3-1.5-6-2.1-9-1.3Z"/><path d="M12 6v13"/>',
 export:'<path d="M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6M12 15V3m-4 4 4-4 4 4"/>',
 save:'<path d="M4 3.5h13l3 3V20H4Z"/><path d="M8 4v6h8V4M8 20v-7h8v7"/>',
 pencil:'<path d="m4 16-.9 5 5-1L20 8l-4-4ZM14 6l4 4"/>',
 tools:'<path d="m3 19 9-9m.2-4a5 5 0 0 0 6 6l2-3-3-1-1-3-3.7 1Z"/>',
 catalog:'<path d="m12 3 9 5v9l-9 5-9-5V8Zm-9 5 9 5 9-5m-9 5v9m-4-16 9 5"/>',
 view:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z"/><path d="m4 7.5 8 5 8-5m-8 5V21"/>',
 chevron:'<path d="m6 9 6 6 6-6"/>', layers:'<path d="m2 8 10-5 10 5-10 5Zm0 4.5 10 5 10-5m-20 5 10 5 10-5"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>',fit:'<path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5"/>',
 saucer:'<ellipse cx="12" cy="13.2" rx="10" ry="4.3"/><path d="m5 11 4-3h6l4 3m-9-4h4"/>',
 hull:'<path d="m2 13 2-4 5-1 2-4h4l-2 4 8 3-2 4-11 2-6-2Zm3-1 3 .2m3-.2h6"/>',
 drive:'<path d="m3 17 10-11 2 2L5 19Zm6 2L19 8l2 2-10 11ZM8 13l5 3"/>',
 pod:'<path d="m3 17 3-8h12l3 8M8 9V6h8v3m-5-2h2"/>',
 shuffle:'<path d="M3 6h3c4 0 8 12 12 12h3m-3-3 3 3-3 3m-15-3h3c1.6 0 3.3-1.9 5-4.3m2.5-4C15.1 7.5 16.5 6 18 6h3m-3-3 3 3-3 3"/>',
 check:'<path d="m4 12 5 5L20 6"/>',x:'<path d="m5 5 14 14m0-14L5 19"/>',none:'<circle cx="12" cy="12" r="8"/><path d="m7 17 10-10"/>',
 trash:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7"/>'
};
export const icon=name=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+(lines[name]||'')+'</svg>';
export function paintIcons(root=document){root.querySelectorAll('[data-icon]').forEach(x=>x.innerHTML=icon(x.dataset.icon))}
