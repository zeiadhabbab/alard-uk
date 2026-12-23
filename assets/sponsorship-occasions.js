// Occasion picker + dedication field for sponsorship products.
// Markup: snippets/sponsorship-occasions.liquid. Replaces the variant dropdown on
// the product.sponsorship template: sets the product form's variant id, updates the
// price, switches the dedication field per occasion and blocks add-to-cart until
// an occasion is chosen and the field is filled.
(() => {
  const init = (picker) => {
    if (picker.dataset.ready) return;
    picker.dataset.ready = 'true';

    const formId = picker.dataset.formId;
    const sectionId = picker.dataset.sectionId;
    const panel = picker.querySelector('[data-alard-recipient]');
    const input = picker.querySelector('[data-alard-recipient-input]');
    const textarea = picker.querySelector('[data-alard-recipient-textarea]');
    const label = picker.querySelector('[data-alard-recipient-label]');
    const occasionError = picker.querySelector('[data-alard-occasion-error]');
    const recipientError = picker.querySelector('[data-alard-recipient-error]');
    const options = () => picker.querySelectorAll('[data-alard-variant]');

    // The theme can render the buy buttons more than once with the same form id,
    // so update every matching form.
    const forms = () => document.querySelectorAll(`form[id="${CSS.escape(formId)}"]`);

    const updateForms = (button) => {
      const available = button.dataset.available === 'true';
      forms().forEach((form) => {
        const idInput = form.querySelector('input[name="id"]');
        if (idInput) {
          idInput.value = button.dataset.variantId;
          idInput.disabled = false;
        }
        const addButton = form.querySelector('[name="add"]');
        if (!addButton) return;
        addButton.disabled = !available;
        const text = addButton.querySelector('span');
        if (text) text.textContent = available ? picker.dataset.msgAdd : picker.dataset.msgSoldOut;
      });
    };

    const updatePrice = (button) => {
      const price = button.dataset.price;
      const container = document.getElementById(`price-${sectionId}`);
      if (!price || !container) return;
      container
        .querySelectorAll('.price__regular .price-item--regular, .price__sale .price-item--last')
        .forEach((el) => {
          el.textContent = price;
        });
    };

    const updateField = (button, focus) => {
      const multiline = button.dataset.recipientMultiline === 'true';
      const active = multiline ? textarea : input;
      const inactive = multiline ? input : textarea;

      // Carry over whatever the customer already typed when switching occasions.
      if (!active.value && inactive.value) active.value = inactive.value;

      inactive.hidden = true;
      inactive.disabled = true;
      inactive.removeAttribute('name');
      inactive.removeAttribute('aria-invalid');
      active.hidden = false;
      active.disabled = false;
      active.name = `properties[${button.dataset.recipientProperty || 'Recipient name'}]`;
      active.placeholder = button.dataset.recipientPlaceholder || '';
      label.textContent = button.dataset.recipientLabel;
      label.htmlFor = active.id;

      const wasHidden = panel.hidden;
      panel.hidden = false;
      if (wasHidden) {
        panel.classList.remove('is-revealed');
        requestAnimationFrame(() => panel.classList.add('is-revealed'));
      } else {
        panel.classList.add('is-revealed');
      }
      if (focus) active.focus({ preventScroll: true });
    };

    const select = (button, { focus = true, updateUrl = true } = {}) => {
      options().forEach((option) => {
        const on = option === button;
        option.classList.toggle('is-active', on);
        option.setAttribute('aria-checked', String(on));
      });
      if (occasionError) occasionError.hidden = true;

      updateForms(button);
      updatePrice(button);
      updateField(button, focus);

      if (updateUrl) {
        window.history.replaceState({}, '', `${window.location.pathname}?variant=${button.dataset.variantId}`);
      }
    };

    const validate = () => {
      const selected = picker.querySelector('[data-alard-variant].is-active');
      if (!selected) {
        if (occasionError) occasionError.hidden = false;
        picker.querySelector('[data-alard-variant]:not([disabled])')?.focus();
        return false;
      }

      const field = picker.querySelector('[data-alard-recipient-field]:not([disabled])');
      if (!field) return true;

      field.value = field.value.trim();
      if (!field.value) {
        field.setAttribute('aria-invalid', 'true');
        recipientError.textContent =
          field.tagName === 'TEXTAREA' ? picker.dataset.msgInstructions : picker.dataset.msgName;
        recipientError.hidden = false;
        field.focus();
        return false;
      }

      field.removeAttribute('aria-invalid');
      recipientError.hidden = true;
      return true;
    };

    picker.addEventListener('click', (event) => {
      const button = event.target.closest('[data-alard-variant]');
      if (button && !button.disabled) select(button);
    });

    // Arrow keys move between occasions, as in a native radio group.
    picker.addEventListener('keydown', (event) => {
      const current = event.target.closest('[data-alard-variant]');
      if (!current) return;
      const keys = ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      const enabled = [...options()].filter((option) => !option.disabled);
      const rtl = getComputedStyle(picker).direction === 'rtl';
      const forward = event.key === 'ArrowDown' || event.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
      const index = enabled.indexOf(current);
      const next = enabled[(index + (forward ? 1 : -1) + enabled.length) % enabled.length];
      if (next) {
        next.focus();
        select(next, { focus: false });
      }
    });

    picker.addEventListener('input', (event) => {
      const field = event.target.closest('[data-alard-recipient-field]');
      if (field && field.value.trim()) {
        field.removeAttribute('aria-invalid');
        recipientError.hidden = true;
      }
    });

    // Capture on the document runs before product-form's own submit listener on the
    // form, so an incomplete sponsorship never reaches the cart.
    document.addEventListener(
      'submit',
      (event) => {
        // getAttribute: the form holds an input named "id", so form.id returns that input.
        if (!(event.target instanceof HTMLFormElement) || event.target.getAttribute('id') !== formId) return;
        if (validate()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      true
    );

    const preselected = picker.querySelector('[data-alard-variant].is-active');
    if (preselected) select(preselected, { focus: false, updateUrl: false });
  };

  const run = () => document.querySelectorAll('[data-alard-occasions]').forEach(init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  document.addEventListener('shopify:section:load', run);
})();
