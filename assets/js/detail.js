(async () => {
  'use strict';
  await window.KWP_CMS_READY;
  const data = window.KWP_DATA;
  const query = new URLSearchParams(location.search);
  const requestedId = query.get('id');
  const requestedService = data.aliases?.[query.get('layanan')] || query.get('layanan') || (!data.projectAliases?.[requestedId] && data.aliases?.[requestedId]);
  const id = requestedService ? null : data.projectAliases?.[requestedId] || requestedId || data.projects[0]?.id;
  const project = requestedService ? null : data.projects.find(item => item.id === id);
  const body = document.querySelector('#project-body');
  const title = document.querySelector('#project-title');
  const subtitle = document.querySelector('#project-subtitle');
  const back = document.querySelector('#back-service');
  if (!project) {
    title.textContent = data.backendUnavailable ? 'Dokumentasi belum dapat dimuat' : 'Dokumentasi Belum Tersedia';
    subtitle.textContent = data.backendUnavailable ? 'Silakan coba kembali atau hubungi tim KWP.' : 'Pilih dokumentasi yang tersedia atau kembali ke layanan KWP.';
    const box = document.createElement('div');
    box.className = 'empty-project';
    const heading = document.createElement('h2');
    heading.textContent = data.backendUnavailable ? 'Koneksi data belum tersedia' : 'Data proyek belum tersedia';
    const text = document.createElement('p');
    text.textContent = data.backendUnavailable ? 'Dokumentasi akan tampil kembali setelah koneksi pulih.' : 'Belum ada dokumentasi untuk pilihan ini.';
    box.append(heading, text); body.replaceChildren(box);
    const service = data.services.find(item => item.id === (requestedService || id));
    if (service) back.href = `layanan.html?kategori=${encodeURIComponent(service.id)}`;
    document.title = 'Dokumentasi Belum Tersedia | KWP';
    return;
  }
  title.textContent = project.title;
  subtitle.textContent = project.subtitle;
  document.title = `${project.title} | PT. Karya Wijaya Perkasa`;
  back.href = `layanan.html?kategori=${encodeURIComponent(project.service)}`;
  document.querySelectorAll('.project-picker a').forEach(link => {
    if (new URL(link.href).searchParams.get('id') === id) link.setAttribute('aria-current', 'page');
  });
  const metadata = document.createElement('dl');
  metadata.className = 'project-metadata';
  [['Nama proyek',project.name],['Lokasi',project.location],['Klien',project.client],['Waktu pelaksanaan',project.date],['Peran KWP',project.role],['Status data',project.status]].forEach(([label,value]) => {
    const row = document.createElement('div');
    const dt = document.createElement('dt');dt.textContent = label;
    const dd = document.createElement('dd');dd.textContent = value;
    if(value){row.append(dt,dd);metadata.append(row);}
  });
  const gallery = document.createElement('div');gallery.className = 'project-gallery';
  project.photos.forEach(([imageId,caption]) => {
    const figure = document.createElement('figure');
    const image = document.createElement('img');
    image.src = data.cms ? imageId : `assets/images/${imageId}.webp`;image.alt = caption;image.loading = 'lazy';image.decoding = 'async';
    const label = document.createElement('figcaption');label.textContent = caption;
    figure.append(image,label);gallery.append(figure);
  });
  body.replaceChildren(metadata,gallery);
})();
