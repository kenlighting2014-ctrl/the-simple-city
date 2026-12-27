/* =====================================================================
   START
   ===================================================================== */
requestAnimationFrame(frame);
boot().catch(e => { console.error(e); $('#boottext').textContent = 'The game could not start: ' + e.message; });
