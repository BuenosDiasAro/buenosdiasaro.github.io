import data from './buenosdias.json' with { type: 'json' };

const ABOUT = 'acerca';
const ARCHIVE = 'archivo';
const VIDEO_EXTENSIONS = ['mov', 'mp4', 'webm'];

const app = document.getElementById('app');
const footer = document.querySelector('footer');
const days = [...data].sort((a, b) => a.date.localeCompare(b.date));
const byDate = new Map(days.map(day => [day.date, day]));
const byYear = Map.groupBy(days, day => day.date.slice(0, 4));
const years = [...byYear.keys()];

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
  return new Date(`${date}T00:00:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function formatDayAndMonth(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
}

function pickRandom(excludedDate) {
  const candidates = days.length > 1 ? days.filter(day => day.date !== excludedDate) : days;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function thumbnailOf(file) {
  const name = file.split('/').pop();
  return `thumbs/${name.slice(0, name.lastIndexOf('.'))}.webp`;
}

function createMedia(file, date) {
  return isVideo(file)
    ? el('video', { src: file, controls: true, playsInline: true, className: 'day-media' })
    : el('img', { src: file, alt: `¡Buenos días! · ${formatDate(date)}`, className: 'day-media' });
}

function onSwipe(node, callback) {
  let startX;
  node.addEventListener('touchstart', event => { startX = event.touches[0].clientX; }, { passive: true });
  node.addEventListener('touchend', event => {
    const deltaX = event.changedTouches[0].clientX - startX;

    if (Math.abs(deltaX) > 50) {
      callback(deltaX < 0 ? 1 : -1);
    }
  });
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
  document.title = `¡Buenos días! · ${formatDate(day.date)}`;

  const media = day.media.map(item => createMedia(item.file, day.date));
  const source = el('a', { textContent: 'Fuente', target: '_blank', rel: 'noopener' });
  const counter = el('span');
  let index = 0;

  function show(newIndex) {
    index = (newIndex + media.length) % media.length;
    media.forEach((node, i) => {
      node.hidden = i !== index;

      if (node.hidden && node.pause) {
        node.pause();
      }
    });
    source.href = day.media[index].url;
    counter.textContent = `${index + 1}/${media.length}`;
  }

  const carousel = media.length > 1
    ? [el('p', { className: 'day-carousel' }, [
      el('button', { type: 'button', textContent: '<', ariaLabel: 'Anterior', onclick: () => show(index - 1) }),
      counter,
      el('button', { type: 'button', textContent: '>', ariaLabel: 'Siguiente', onclick: () => show(index + 1) }),
    ])]
    : [];

  media.filter(node => node.tagName === 'IMG').forEach(node => onSwipe(node, delta => show(index + delta)));
  show(0);

  app.replaceChildren(
    el('article', { className: 'day' }, [
      ...media,
      el('div', { className: 'day-info' }, [
        ...carousel,
        el('p', { className: 'day-meta' }, [
          el('time', { dateTime: day.date, textContent: formatDate(day.date) }),
          ' · ',
          source,
        ]),
        el('nav', {}, [
          el('button', { type: 'button', textContent: 'Compartir', onclick: event => share(day, event.currentTarget) }),
          el('a', { href: location.pathname, textContent: 'Otro', onclick: showRandom }),
          el('a', { href: `#${ARCHIVE}`, textContent: 'Archivo' }),
        ]),
      ]),
    ]),
  );
}

function renderAbout() {
  document.title = '¡Buenos días! · Acerca de';
  app.replaceChildren(
    el('section', { className: 'about' }, [
      document.getElementById('acerca').content.cloneNode(true),
    ]),
  );
}

function renderArchive(year) {
  document.title = `¡Buenos días! · Archivo ${year}`;
  app.replaceChildren(
    el('section', { className: 'archive' }, [
      el('nav', { className: 'archive-years', ariaLabel: 'Años' }, years.map(item =>
        el('a', { href: `#${ARCHIVE}/${item}`, textContent: item, ariaCurrent: item === year ? 'page' : null }),
      )),
      el('div', { className: 'archive-grid' }, byYear.get(year).map(day =>
        el('a', { href: `#${day.date}`, title: formatDate(day.date), className: isVideo(day.media[0].file) ? 'is-video' : '' }, [
          el('img', { src: thumbnailOf(day.media[0].file), alt: formatDate(day.date), loading: 'lazy' }),
          el('span', { textContent: formatDayAndMonth(day.date) }),
        ]),
      )),
    ]),
  );
}

function route() {
  const hash = decodeURIComponent(location.hash.slice(1));
  footer.hidden = hash === ABOUT;

  if (hash === ARCHIVE || hash.startsWith(`${ARCHIVE}/`)) {
    const year = hash.slice(ARCHIVE.length + 1);

    if (byYear.has(year)) {
      renderArchive(year);
    } else {
      history.replaceState(null, '', `#${ARCHIVE}/${years[0]}`);
      renderArchive(years[0]);
    }
  } else if (hash === ABOUT) {
    renderAbout();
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
