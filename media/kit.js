(() => {
  'use strict';
  const feedback = document.querySelector('.mk-feedback');
  let timer;
  function message(text) {
    clearTimeout(timer);
    feedback.textContent = text;
    timer = setTimeout(() => { feedback.textContent = ''; }, 3000);
  }

  function plainText(block) {
    if (block.matches('.mk-video')) return block.href;
    if (!block.classList.contains('mk-prose')) return block.textContent;
    return Array.from(block.querySelectorAll('p'), p => {
      const links = p.querySelectorAll('a');
      if (!links.length) return p.textContent;
      return Array.from(links, a => a.textContent.trim() + ' — ' + a.href).join('\n');
    }).join('\n\n');
  }

  function legacyCopy(text) {
    const previous = document.activeElement;
    const input = document.createElement('textarea');
    input.value = text;
    input.readOnly = true;
    input.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.append(input);
    try {
      input.select();
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      input.remove();
      previous?.focus({preventScroll:true});
    }
  }

  for (const button of document.querySelectorAll('.mk [data-copy]')) {
    const block = document.getElementById('mk-' + button.dataset.copy);
    if (!block) continue;
    button.hidden = false;
    button.addEventListener('click', async () => {
      const value = plainText(block);
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        if (!legacyCopy(value)) {
          window.prompt('Скопируйте вручную',value);
          return;
        }
      }
      message('Скопировано');
    });
  }
})();
