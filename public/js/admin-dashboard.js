/* Read local prototype stores and show a small content overview. */
(function initializeAdminDashboard() {
  'use strict';

  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };

  let serverState = {};
  try {
    const stateElement = document.getElementById('zst-server-state');
    serverState = stateElement ? JSON.parse(stateElement.value || '{}') : {};
  } catch (error) {
    console.warn('Dashboard server data could not be parsed.', error);
  }

  try {
    if (window.ZSTStaffStore) {
      const staff = window.ZSTStaffStore.readAll();
      setText('dashboard-staff-count', String(staff.length));
    }

    if (window.ZSTDirectionStore) {
      const directions = window.ZSTDirectionStore.readAll();
      const withThreshold = directions.filter((record) =>
        record.recruitmentPoints !== null && record.recruitmentPoints !== undefined &&
        record.recruitmentYear && String(record.recruitmentYear).trim()
      ).length;
      setText('dashboard-directions-count', String(directions.length));
      setText('dashboard-directions-points', `${withThreshold} z ${directions.length} z uzupełnionym progiem punktowym`);
    }

    if (window.ZSTProjectStore) {
      const projects = window.ZSTProjectStore.readProjects();
      const partners = window.ZSTProjectStore.readPartners();
      setText('dashboard-projects-count', String(projects.length));
      setText('dashboard-partners-count', String(partners.length));
    }


    if (window.ZSTNewsStore) {
      const publishedNews = window.ZSTNewsStore.getPublished();
      setText('dashboard-news-count', String(publishedNews.length));
    }

    if (window.ZSTDocumentStore) {
      const documents = window.ZSTDocumentStore.readAll();
      setText('dashboard-documents-count', String(documents.length));
    }

    if (window.ZSTStudentHubStore) {
      const studentData = window.ZSTStudentHubStore.read();
      setText('dashboard-council-count', String(studentData.council.length));
    }

    if (window.ZSTLibraryStore) {
      const libraryData = window.ZSTLibraryStore.read();
      setText('dashboard-library-count', String(libraryData.resources.length));
    }

    const newSubmissions = Number.isInteger(serverState.newContactCount)
      ? serverState.newContactCount
      : window.ZSTContactStore?.readAll().filter((record) => record.status === 'new').length ?? 0;
    setText('dashboard-contact-count', String(newSubmissions));
    const contactCard = document.querySelector('[data-dashboard-contact]');
    if (contactCard) {
      const status = contactCard.querySelector('.admin-dashboard-card__status');
      if (status && newSubmissions > 0) status.textContent = `${newSubmissions} nowych`;
    }

    const draft = window.localStorage.getItem('zst-news-editor-draft-v1');
    const newsCard = document.querySelector('[data-dashboard-news]');
    if (newsCard) {
      const hint = newsCard.querySelector('.admin-dashboard-card__content > span');
      if (hint && draft) hint.textContent = 'W przeglądarce zapisano lokalny szkic. Otwórz edytor, aby go przywrócić lub utworzyć nowy.';
    }
  } catch (error) {
    console.warn('Dashboard summary could not read one or more local stores.', error);
  }

  window.addEventListener('storage', (event) => {
    if (event.key && event.key.startsWith('zst.')) window.location.reload();
  });
})();
