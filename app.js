import data from './buenosdias.json' with { type: 'json' };

const ARCHIVE = 'archivo';
const VIDEO_EXTENSIONS = ['mov', 'mp4', 'webm'];

const app = document.getElementById('app');
const days = [...data].sort((a, b) => a.date.localeCompare(b.date));
const byDate = new Map(days.map(day => [day.date, day]));

let shownDate;

function el(tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function isVideo(path) {
  return VIDEO_EXTENSIONS.includes(path.split('.').pop().toLowerCase());
}

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
}

function pickRandom(excludedDate) {
  const candidates = days.length > 1 ? days.filter(day => day.date !== excludedDate) : days;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function createMedia(day, isThumbnail) {
  if (isVideo(day.media)) {
    return isThumbnail
      ? el('video', { src: day.media, preload: 'metadata', muted: true, playsInline: true })
      : el('video', { src: day.media, controls: true, playsInline: true, className: 'day-media' });
  }

  return isThumbnail
    ? el('img', { src: day.media, alt: formatDate(day.date), loading: 'lazy' })
    : el('img', { src: day.media, alt: `Buenos días del ${formatDate(day.date)}`, className: 'day-media' });
}

function showRandom(event) {
  event.preventDefault();
  history.pushState(null, '', location.pathname);
  route();
}

async function share(day, button) {
  const url = `${location.origin}${location.pathname}#${day.date}`;

  if (navigator.share) {
    await navigator.share({ title: document.title, url }).catch(() => {});
    return;
  }

  await navigator.clipboard.writeText(url);
  button.textContent = 'Copiado';
  setTimeout(() => { button.textContent = 'Compartir'; }, 2000);
}

function renderDay(day) {
  shownDate = day.date;
  document.title = `Buenos días · ${formatDate(day.date)}`;
  app.replaceChildren(
    el('article', { className: 'day' }, [
      createMedia(day, false),
      el('div', { className: 'day-info' }, [
        el('p', { className: 'day-meta' }, [
          el('time', { dateTime: day.date, textContent: formatDate(day.date) }),
          ' · ',
          el('a', { href: day.url, textContent: 'Fuente', target: '_blank', rel: 'noopener' }),
        ]),
        el('p', { className: 'day-text', textContent: day.text }),
        el('nav', {}, [
          el('button', { type: 'button', textContent: 'Compartir', onclick: event => share(day, event.currentTarget) }),
          el('a', { href: location.pathname, textContent: 'Otro', onclick: showRandom }),
          el('a', { href: `#${ARCHIVE}`, textContent: 'Archivo' }),
        ]),
      ]),
    ]),
  );
}

function renderArchive() {
  document.title = 'Buenos días · Archivo';
  const years = Map.groupBy(days, day => day.date.slice(0, 4));
  app.replaceChildren(
    el('section', { className: 'archive' }, [...years].map(([year, yearDays]) =>
      el('section', {}, [
        el('h2', { textContent: year }),
        el('div', { className: 'archive-grid' }, yearDays.map(day =>
          el('a', { href: `#${day.date}`, title: formatDate(day.date) }, [createMedia(day, true)]),
        )),
      ]),
    )),
  );
}

function route() {
  const hash = decodeURIComponent(location.hash.slice(1));

  if (hash === ARCHIVE) {
    renderArchive();
  } else if (byDate.has(hash)) {
    renderDay(byDate.get(hash));
  } else if (days.length > 0) {
    if (hash) {
      history.replaceState(null, '', location.pathname);
    }

    renderDay(pickRandom(shownDate));
  }

  window.scrollTo(0, 0);
}

window.addEventListener('popstate', route);
route();
