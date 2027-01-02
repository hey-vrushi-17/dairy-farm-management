async function loadSharedLayout() {
  const headerSlot = document.getElementById('shared-header');
  const footerSlot = document.getElementById('shared-footer');

  if (headerSlot) {
    const res = await fetch('../components/header.html');
    headerSlot.innerHTML = await res.text();
    const toggle = headerSlot.querySelector('.nav-toggle');
    const nav = headerSlot.querySelector('#site-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        toggle.setAttribute('aria-expanded', String(open));
      });
      nav.querySelectorAll('a').forEach((a) => {
        a.addEventListener('click', () => {
          nav.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  if (footerSlot) {
    const res = await fetch('../components/footer.html');
    footerSlot.innerHTML = await res.text();
    const yr = document.getElementById('footer-year');
    if (yr) yr.textContent = new Date().getFullYear();
  }
}

loadSharedLayout();
