// Injected by tools/check.sh after assets/site.js: queues all five tickets,
// answers the wavework questions, and writes every task's final state to the title.
document.getElementById('addall').click();
setTimeout(() => {
  for (const b of document.querySelectorAll('.box')) {
    if (b.textContent.includes('needs_input')) { b.click(); document.querySelector('[data-a=answer]').click(); }
  }
}, 16000);
setTimeout(() => { document.title = [...document.querySelectorAll('.box')].map(b => b.textContent).join('|'); }, 60000);
