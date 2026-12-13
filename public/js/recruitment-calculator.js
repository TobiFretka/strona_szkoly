/* Estimate school recruitment points using the current general scoring scale. */
(function initializeRecruitmentCalculator() {
  'use strict';

  const store = window.ZSTDirectionStore;
  const form = document.getElementById('recruitment-calculator-form');
  if (!store || !form) return;

  const elements = {
    profile: document.getElementById('recruitment-profile'),
    profileInfo: document.getElementById('recruitment-profile-info'),
    gradePolish: document.getElementById('recruitment-grade-polish'),
    gradeMath: document.getElementById('recruitment-grade-math'),
    gradeSubject1: document.getElementById('recruitment-grade-subject-1'),
    gradeSubject2: document.getElementById('recruitment-grade-subject-2'),
    subject1Label: document.getElementById('recruitment-grade-subject-1-label'),
    subject2Label: document.getElementById('recruitment-grade-subject-2-label'),
    examPolish: document.getElementById('recruitment-exam-polish'),
    examMath: document.getElementById('recruitment-exam-math'),
    examLanguage: document.getElementById('recruitment-exam-language'),
    achievements: document.getElementById('recruitment-achievements'),
    honors: document.getElementById('recruitment-honors'),
    volunteering: document.getElementById('recruitment-volunteering'),
    warning: document.getElementById('recruitment-subject-warning'),
    total: document.getElementById('recruitment-total'),
    breakdown: document.getElementById('recruitment-breakdown'),
    comparison: document.getElementById('recruitment-threshold-comparison')
  };

  const gradePoints = Object.freeze({ 6: 18, 5: 17, 4: 14, 3: 8, 2: 2 });
  let records = store.readAll();
  let lastResult = null;

  function formatPoints(value) {
    return Number(value).toLocaleString('pl-PL', { maximumFractionDigits: 2 });
  }

  function populateProfiles() {
    const selected = elements.profile.value;
    elements.profile.replaceChildren(new Option('Wybierz kierunek…', ''));
    const available = records.filter((record) => record.visible !== false);
    available.forEach((record) => {
      const option = new Option(`${record.name} — ${store.getLevelLabel(record.level)}`, record.id);
      elements.profile.add(option);
    });
    if (available.length === 0) {
      const empty = new Option('Brak widocznych kierunków — dodaj je w panelu', '', true, true);
      empty.disabled = true;
      elements.profile.add(empty);
    }
    if (available.some((record) => record.id === selected)) elements.profile.value = selected;
    updateSubjectLabels();
  }

  function getSelectedProfile() {
    return records.find((record) => record.id === elements.profile.value && record.visible !== false) || null;
  }

  function getHistoricalThreshold(profile) {
    if (!profile) return null;
    const raw = profile.recruitmentPoints;
    const points = raw === null || raw === undefined || raw === '' ? NaN : Number(raw);
    const year = String(profile.recruitmentYear || '').trim();
    if (!Number.isFinite(points) || points < 0 || points > 200 || !year) return null;
    return { points, year };
  }

  function updateSubjectLabels() {
    const profile = getSelectedProfile();
    elements.subject1Label.textContent = 'Język angielski';
    elements.subject2Label.textContent = 'Informatyka';
    elements.warning.hidden = true;

    if (elements.profileInfo) {
      elements.profileInfo.replaceChildren();
      if (!profile) {
        elements.profileInfo.textContent = records.some((record) => record.visible !== false)
          ? 'Wybierz kierunek, aby zobaczyć dane zapisane w panelu.'
          : 'Brak widocznych kierunków. Dodaj lub opublikuj kierunek w panelu administracyjnym.';
      } else {
        const threshold = getHistoricalThreshold(profile);
        const summary = document.createElement('span');
        summary.className = 'recruitment-calculator__profile-threshold';
        summary.textContent = threshold
          ? `Dane z panelu: historyczny próg ${formatPoints(threshold.points)} pkt (${threshold.year}).`
          : 'W panelu nie zapisano poprawnego historycznego progu punktowego dla tego kierunku.';
        const note = document.createElement('small');
        note.textContent = 'Po obliczeniu wyniku porównamy go z tym progiem. To dane z poprzedniego naboru, a nie gwarancja przyjęcia.';
        elements.profileInfo.append(summary, note);
      }
    }
    clearResult();
  }

  function clearResult() {
    lastResult = null;
    elements.total.textContent = '— / 200';
    elements.breakdown.textContent = 'Uzupełnij wymagane pola, aby zobaczyć wynik.';
    if (elements.comparison) {
      elements.comparison.hidden = true;
      elements.comparison.textContent = '';
      elements.comparison.classList.remove('is-above', 'is-below');
    }
  }

  function readNumber(element, min, max) {
    const raw = element.value.trim();
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) && value >= min && value <= max ? value : null;
  }

  function calculate(showValidation = false) {
    const profile = getSelectedProfile();
    if (!profile) {
      if (showValidation) elements.profile.reportValidity();
      clearResult();
      return null;
    }

    const gradeValues = [elements.gradePolish, elements.gradeMath, elements.gradeSubject1, elements.gradeSubject2]
      .map((element) => element.value ? gradePoints[element.value] : null);
    const examValues = [elements.examPolish, elements.examMath, elements.examLanguage]
      .map((element) => readNumber(element, 0, 100));
    const achievementPoints = readNumber(elements.achievements, 0, 18);

    const valid = gradeValues.every((value) => value !== null) &&
      examValues.every((value) => value !== null) && achievementPoints !== null;
    if (!valid) {
      if (showValidation) form.reportValidity();
      clearResult();
      return null;
    }

    const gradesTotal = gradeValues.reduce((sum, value) => sum + value, 0);
    const examTotal = examValues[0] * 0.35 + examValues[1] * 0.35 + examValues[2] * 0.30;
    const otherAchievements = achievementPoints + (elements.honors.checked ? 7 : 0) + (elements.volunteering.checked ? 3 : 0);
    const total = Math.min(200, gradesTotal + examTotal + otherAchievements);
    lastResult = { gradesTotal, examTotal, otherAchievements, total };
    elements.total.textContent = `${formatPoints(total)} / 200`;
    elements.breakdown.textContent = `Oceny: ${formatPoints(gradesTotal)} / 72 · Egzamin: ${formatPoints(examTotal)} / 100 · Osiągnięcia: ${formatPoints(otherAchievements)} / 28`;

    const threshold = getHistoricalThreshold(profile);
    if (elements.comparison && threshold) {
      const difference = total - threshold.points;
      elements.comparison.hidden = false;
      elements.comparison.classList.toggle('is-above', difference >= 0);
      elements.comparison.classList.toggle('is-below', difference < 0);
      elements.comparison.textContent = difference >= 0
        ? `Porównanie z progiem ${threshold.year}: ${formatPoints(total)} / 200 pkt wobec ${formatPoints(threshold.points)} pkt — szacunkowo osiągasz poziom progu (+${formatPoints(difference)} pkt).`
        : `Porównanie z progiem ${threshold.year}: ${formatPoints(total)} / 200 pkt wobec ${formatPoints(threshold.points)} pkt — do poziomu historycznego progu brakuje ${formatPoints(Math.abs(difference))} pkt.`;
    }
    return lastResult;
  }

  function refreshRecords() {
    const selected = elements.profile.value;
    records = store.readAll();
    populateProfiles();
    if (selected && records.some((record) => record.id === selected && record.visible !== false)) {
      elements.profile.value = selected;
      updateSubjectLabels();
    }
  }

  elements.profile.addEventListener('focus', refreshRecords);
  elements.profile.addEventListener('pointerdown', refreshRecords);
  elements.profile.addEventListener('change', updateSubjectLabels);
  form.addEventListener('input', () => calculate(false));
  form.addEventListener('change', () => calculate(false));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    calculate(true);
  });
  form.addEventListener('reset', () => {
    window.requestAnimationFrame(() => {
      updateSubjectLabels();
      clearResult();
    });
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== store.storageKey) return;
    refreshRecords();
  });
  window.addEventListener('zst:directions-updated', () => {
    refreshRecords();
  });
  window.addEventListener('pageshow', refreshRecords);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshRecords(); });
  if ('BroadcastChannel' in window) {
    const channel = new BroadcastChannel('zst-directions-sync');
    channel.addEventListener('message', (event) => { if (event.data === 'updated') refreshRecords(); });
  }

  populateProfiles();
})();
