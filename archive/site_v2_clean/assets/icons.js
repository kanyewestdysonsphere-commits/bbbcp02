/* Line icons + the placeholder mark, injected once so <use href="#i-…"> works on every page (also from file://). */
document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="i-logo" viewBox="0 0 40 40"><path d="M6 6h28a2 2 0 0 1 2 2v19a2 2 0 0 1-2 2H17l-8 6v-6H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" fill="currentColor"/><text x="20" y="25" text-anchor="middle" font-family="Georgia,serif" font-size="19" font-weight="600" fill="#faf8f4">§</text></symbol>
<symbol id="i-ask" viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/><path d="M8.5 9.5h7M8.5 12.5h4.5"/></symbol>
<symbol id="i-person" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></symbol>
<symbol id="i-doc" viewBox="0 0 24 24"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 15.5h6M9 9h2"/></symbol>
<symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></symbol>
<symbol id="i-book" viewBox="0 0 24 24"><path d="M4 5c3-1.3 5.5-1.3 8 0v15c-2.5-1.3-5-1.3-8 0zM20 5c-3-1.3-5.5-1.3-8 0v15c2.5-1.3 5-1.3 8 0z"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></symbol>
<symbol id="i-card" viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 10h18M7 14.5h3"/></symbol>
<symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></symbol>
<symbol id="i-home" viewBox="0 0 24 24"><path d="M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5h4v5"/></symbol>
<symbol id="i-sign" viewBox="0 0 24 24"><path d="M6 3h9l3 3v8M6 3v18h7"/><path d="M9 9h6M9 12.5h4M14 20c1.5-2.5 2.5-3.5 3.5-3.5s1 1.5 0 2.5 2-.5 3 .5"/></symbol>
<symbol id="i-brief" viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12.5h18"/></symbol>
<symbol id="i-work" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 19c.6-3 2.7-4.7 5.5-4.7 1.3 0 2.4.3 3.3 1M15 13h6v7h-6zM16.5 13v-1.5h3V13"/></symbol>
<symbol id="i-family" viewBox="0 0 24 24"><circle cx="8" cy="7" r="2.6"/><circle cx="16" cy="7" r="2.6"/><circle cx="12" cy="13" r="2"/><path d="M3.5 18c.5-3 2.2-4.6 4.5-4.6M20.5 18c-.5-3-2.2-4.6-4.5-4.6M8.5 20c.5-2 1.8-3 3.5-3s3 1 3.5 3"/></symbol>
<symbol id="i-court" viewBox="0 0 24 24"><path d="M3 9l9-5 9 5zM5 9v8M9.5 9v8M14.5 9v8M19 9v8M3 20h18M4 17h16"/></symbol>
<symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></symbol>
<symbol id="i-inbox" viewBox="0 0 24 24"><path d="M4 13l2.5-8h11L20 13v6H4z"/><path d="M4 13h4.5l1 2h5l1-2H20"/></symbol>
<symbol id="i-gear" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/></symbol>
<symbol id="i-users" viewBox="0 0 24 24"><circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3 2.7-4.7 5.5-4.7s4.9 1.7 5.5 4.7M16 6a2.8 2.8 0 0 1 0 5.5M17.5 14.5c1.6.6 2.6 2 3 4.5"/></symbol>
</defs></svg>`);
