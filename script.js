document.getElementById('year').textContent = new Date().getFullYear();

const navToggle = document.querySelector('.nav-toggle');
const siteNav = document.getElementById('site-nav');

if (navToggle && siteNav) {
  navToggle.addEventListener('click', () => {
    const isOpen = siteNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  siteNav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      siteNav.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

// Pre-select product when clicking "Inquire about this product"
document.querySelectorAll('.card-link[data-product]').forEach((link) => {
  link.addEventListener('click', () => {
    const productSelect = document.getElementById('product');
    if (productSelect) {
      productSelect.value = link.getAttribute('data-product');
    }
  });
});

// Order / Inquiry form handler (prepares summary; does not claim submission)
const orderForm = document.getElementById('order-form');
const formOutput = document.getElementById('form-output');

if (orderForm && formOutput) {
  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = document.getElementById('customer-name').value.trim();
    const contact = document.getElementById('contact-info').value.trim();
    const product = document.getElementById('product').value.trim();
    const quantity = document.getElementById('quantity').value.trim();
    const area = document.getElementById('delivery-area').value.trim();
    const message = document.getElementById('message').value.trim();

    if (!name || !contact || !product || !quantity || !area) {
      formOutput.hidden = false;
      formOutput.classList.add('error');
      formOutput.textContent = 'Please fill in all required fields marked with *.';
      return;
    }

    formOutput.hidden = false;
    formOutput.classList.remove('error');
    formOutput.textContent =
      'Order / Inquiry Summary (NOT yet submitted — please send this to the farm via Phone, WhatsApp, or Email):\n\n' +
      `Name: ${name}\n` +
      `Phone/Email: ${contact}\n` +
      `Product: ${product}\n` +
      `Quantity: ${quantity}\n` +
      `Delivery Area: ${area}\n` +
      `Message: ${message || 'None'}`;
  });
}
