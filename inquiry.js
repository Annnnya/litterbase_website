(() => {
  const form = document.getElementById('pilot-form');
  const privacy = document.getElementById('inquiry-privacy');
  const submit = form.querySelector('[type=submit]');
  const status = document.getElementById('form-status');
  const output = document.getElementById('inquiry-output');
  const draft = document.getElementById('inquiry-text');
  const fields = [...form.querySelectorAll('input, select, textarea')];
  const homeOrigin = location.origin;
  let endpoint;
  let sending = false;

  if (form.dataset.endpoint && form.dataset.endpointPrivacy) {
    try {
      const url = new URL(form.dataset.endpoint, location.href);
      if ((url.protocol === 'https:' || (url.protocol === 'http:' && url.origin === homeOrigin)) &&
          !url.username && !url.password) endpoint = url.href;
    } catch {
      // Use the local draft when the configured endpoint is invalid.
    }
  }
  if (endpoint) {
    privacy.textContent = form.dataset.endpointPrivacy;
    submit.textContent = 'Send inquiry';
  }
  form.hidden = false;

  for (const field of fields) {
    field.addEventListener('input', () => {
      field.setCustomValidity('');
      field.removeAttribute('aria-invalid');
    });
    field.addEventListener('invalid', () => field.setAttribute('aria-invalid', 'true'));
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending) return;
    for (const field of fields) {
      if (!field.value.trim()) field.setCustomValidity('Enter a value for this field.');
    }
    if (!form.reportValidity()) {
      status.textContent = 'Please check the highlighted fields.';
      return;
    }
    const inquiry = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
    if (!endpoint) {
      draft.textContent = [
        'LitterBase pilot inquiry',
        '',
        `Name: ${inquiry.name}`,
        `Work email: ${inquiry.email}`,
        `Organization: ${inquiry.organization}`,
        `Environment: ${inquiry.environment}`,
        `Inquiry type: ${inquiry.inquiryType}`,
        '',
        'Cleanup challenge',
        inquiry.challenge
      ].join('\n');
      output.hidden = false;
      status.textContent = 'Draft ready. Nothing was sent.';
      return;
    }

    sending = true;
    submit.disabled = true;
    submit.textContent = 'Sending…';
    status.textContent = 'Sending your inquiry…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', redirect: 'error', credentials: 'omit',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(inquiry), signal: controller.signal
      });
      if (!response.ok || (await response.json()).accepted !== true) throw new Error('Missing acknowledgment');
      form.reset();
      status.textContent = 'Your inquiry was received.';
    } catch {
      status.textContent = 'We couldn’t confirm receipt. Your entries are still here. You can try again.';
    } finally {
      clearTimeout(timeout);
      submit.disabled = false;
      submit.textContent = 'Send inquiry';
      sending = false;
    }
  });

  document.getElementById('copy-inquiry').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(draft.textContent);
      status.textContent = 'Draft copied. Nothing was sent.';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(draft);
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Clipboard access is unavailable. Copy the selected text manually.';
    }
  });
})();
