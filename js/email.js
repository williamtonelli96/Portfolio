// Enhance the existing mailto links, including when a project is opened directly.
(() => {
  const links = document.querySelectorAll('.hnav a[href^="mailto:"]');
  if (!links.length || !window.HTMLDialogElement) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'email-dialog';
  dialog.setAttribute('aria-labelledby', 'email-title');
  dialog.innerHTML = `
    <div class="email-sheet">
      <button type="button" class="email-close" aria-label="Close">×</button>
      <h2 id="email-title">Email</h2>
      <p class="email-address"></p>
      <div class="email-actions">
        <button type="button" autofocus>Copy</button>
        <a>Write <span aria-hidden="true">↗</span></a>
      </div>
      <div class="email-status" role="status"></div>
    </div>`;
  document.body.append(dialog);

  const address = dialog.querySelector('.email-address');
  const copy = dialog.querySelector('.email-actions button');
  const write = dialog.querySelector('.email-actions a');
  const status = dialog.querySelector('.email-status');
  let trigger;
  for (const link of links) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      trigger = link;
      write.href = link.href;
      address.textContent = link.href.slice('mailto:'.length);
      status.textContent = '';
      dialog.showModal();
    });
  }

  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address.textContent);
    } catch {
      // Keep the text selected for a manual copy if clipboard access is blocked.
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      if (!document.execCommand?.('copy')) {
        status.textContent = 'Select and copy the address above.';
        return;
      }
      selection.removeAllRanges();
    }
    status.textContent = 'Email address copied';
  });

  dialog.querySelector('.email-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    const menu = trigger.closest('nav');
    const target = trigger.getClientRects().length ? trigger : menu.querySelector('button');
    target?.focus({preventScroll:true});
  });
  // Escape and swipe gestures must not navigate away from the underlying page.
  for (const type of ['keydown', 'wheel', 'touchstart', 'touchend']) {
    dialog.addEventListener(type, event => event.stopPropagation(), {passive:true});
  }
})();
