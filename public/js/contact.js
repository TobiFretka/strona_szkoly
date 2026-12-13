/* Render the server-provided contact directory and report native form submission status. */
(function initializeContactPage() {
  'use strict';

  const store = window.ZSTContactStore;
  if (!store) return;
  let data = store.readDetails();

  const textElement = (tagName, className, value) => {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = value;
    return element;
  };

  function createEmailLink(email) {
    const link = document.createElement('a');
    link.href = `mailto:${email}`;
    link.textContent = email;
    return link;
  }

  function createPhoneLink(phone) {
    const link = document.createElement('a');
    link.href = `tel:${phone.replace(/[^+\d]/g, '')}`;
    link.textContent = phone;
    return link;
  }

  function createContactPerson(person) {
    const article = document.createElement('article');
    article.className = 'contact-person';
    const heading = document.createElement('div');
    heading.className = 'contact-person__heading';
    heading.append(textElement('h3', 'contact-person__name', person.name));
    heading.append(textElement('span', 'contact-person__role', person.role));
    article.append(heading);
    if (person.email) {
      const line = document.createElement('p');
      line.className = 'contact-person__detail';
      line.append(textElement('span', 'contact-person__label', 'E-mail'));
      line.append(createEmailLink(person.email));
      article.append(line);
    }
    if (person.needsVerification) {
      article.append(textElement('p', 'contact-person__note', 'Adres e-mail przepisany z obecnej strony szkoły — do potwierdzenia przed publikacją.'));
    }
    return article;
  }

  function renderDirectory() {
    data = store.readDetails();
    const schoolName = document.getElementById('contact-details-title');
    const address = document.getElementById('contact-school-address');
    const managementList = document.getElementById('contact-management-list');
    const managerContainer = document.getElementById('contact-practical-manager');
    const officeList = document.getElementById('contact-office-list');
    if (!schoolName || !address || !managementList || !managerContainer || !officeList) return;

    schoolName.textContent = data.schoolName;
    address.textContent = data.address;
    managementList.replaceChildren(...data.management.map(createContactPerson));
    managementList.closest('.contact-group').hidden = data.management.length === 0;

    const manager = data.practicalTrainingManager;
    const hasManager = Boolean(manager && (manager.name || manager.role || manager.email));
    managerContainer.replaceChildren(...(hasManager ? [createContactPerson(manager)] : []));
    managerContainer.closest('.contact-group').hidden = !hasManager;

    const privacyLink = document.getElementById('contact-privacy-policy');
    const clauseLink = document.getElementById('contact-information-clause');
    if (privacyLink) privacyLink.href = data.privacyPolicyUrl || '#';
    if (clauseLink) clauseLink.href = data.informationClauseUrl || '#';

    officeList.replaceChildren(...data.offices.map((office) => {
      const article = document.createElement('article');
      article.className = 'contact-office';
      if (office.title) article.append(textElement('h3', 'contact-office__title', office.title));
      const employeeLine = [office.employee, office.role].filter(Boolean).join(' — ');
      if (employeeLine) article.append(textElement('p', 'contact-office__employee', employeeLine));
      const details = document.createElement('div');
      details.className = 'contact-office__details';
      if (office.hours) {
        const hours = document.createElement('p');
        hours.append(textElement('span', 'contact-person__label', 'Godziny pracy'));
        hours.append(textElement('strong', '', office.hours));
        details.append(hours);
      }
      if (office.email) {
        const email = document.createElement('p');
        email.append(textElement('span', 'contact-person__label', 'E-mail'));
        email.append(createEmailLink(office.email));
        details.append(email);
      }
      if (office.phone) {
        const phone = document.createElement('p');
        phone.append(textElement('span', 'contact-person__label', 'Telefon'));
        phone.append(createPhoneLink(office.phone));
        details.append(phone);
      }
      if (details.childElementCount) article.append(details);
      return article;
    }));
    officeList.closest('.contact-group').hidden = data.offices.length === 0;
  }

  function setFeedback(message, status = 'info') {
    const feedback = document.getElementById('contact-form-feedback');
    if (!feedback) return;
    feedback.textContent = message;
    feedback.dataset.status = status;
  }

  function initializeForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const result = new URLSearchParams(window.location.search).get('sent');
    if (result === '1') {
      setFeedback('Dziękujemy. Wiadomość została zapisana w skrzynce kontaktowej.', 'success');
    } else if (result === 'invalid') {
      setFeedback('Nie udało się wysłać wiadomości. Sprawdź wymagane pola i spróbuj ponownie.', 'error');
    }
  }

  renderDirectory();
  initializeForm();
  window.addEventListener('storage', (event) => { if (event.key === store.detailsKey) renderDirectory(); });
  window.addEventListener('zst:contact-details-updated', renderDirectory);
})();
