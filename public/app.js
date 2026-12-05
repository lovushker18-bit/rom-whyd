let currentUser = null;
let romPendingTimer = null;

const $ = (selector) => document.querySelector(selector);

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "content-type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2500);
}

function openAuth(register = false) {
  $("#authModal").classList.remove("hidden");
  if (register) renderRegister();
  else renderAuth();
}

function closeAuth() {
  $("#authModal").classList.add("hidden");
}

function renderAuth() {
  $("#authContent").innerHTML = `
    <p class="eyebrow">ACCOUNT</p>
    <h2>Войти</h2>
    <form id="loginForm" class="form">
      <label>Электронная почта<input name="email" type="email" required></label>
      <label>Пароль<input name="password" type="password" required></label>
      <button class="button" type="submit">Войти</button>
    </form>
    <p class="switch">Нет аккаунта? <button onclick="renderRegister()">Создать</button></p>
  `;

  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    try {
      await api("/api/login", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(form))
      });
      await loadMe();
      closeAuth();
      toast("Вы вошли в аккаунт.");
    } catch (err) {
      toast(err.message);
    }
  });
}

function renderRegister() {
  $("#authContent").innerHTML = `
    <p class="eyebrow">ACCOUNT</p>
    <h2>Создать аккаунт</h2>
    <form id="registerForm" class="form">
      <label>Ник<input name="username" minlength="3" maxlength="24" required></label>
      <label>Почта<input name="email" type="email" required></label>
      <label>Пароль<input name="password" type="password" minlength="8" required></label>
      <button class="button" type="submit">Зарегистрироваться</button>
    </form>
    <p class="switch">Уже есть аккаунт? <button onclick="renderAuth()">Войти</button></p>
  `;

  $("#registerForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    try {
      await api("/api/register", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(form))
      });
      await loadMe();
      closeAuth();
      toast("Аккаунт создан! Проверь почту для подтверждения.");
    } catch (err) {
      toast(err.message);
    }
  });
}

async function loadMe() {
  const data = await api("/api/me");
  currentUser = data.user;
  renderAuthArea();
  refreshPendingBadge();
}

function renderAuthArea() {
  const area = $("#authArea");
  const heroRegister = $("#heroRegister");
  if (heroRegister) heroRegister.classList.toggle("hidden", Boolean(currentUser));

  if (!currentUser) {
    area.innerHTML = `
      <button class="ghost" onclick="openAuth()">Войти</button>
      <button class="button authRegister" onclick="openAuth(true)">Создать аккаунт</button>
    `;
    return;
  }

  const avatar = romAvatarMarkup(currentUser);
  area.innerHTML = `${currentUser.is_admin?'<button type="button" class="romHeaderAdminButton" onclick="showTestPanel()" aria-label="Панель управления" title="Панель управления"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>':''}${currentUser.is_admin?'<button class="romNotificationBell" id="romNotificationBell" onclick="showAdminNotifications()" aria-label="Заявки и уведомления" title="Заявки и уведомления"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span class="romBellCount hidden" id="romBellCount">0</span></button>':''}${'<button class="romNotificationBell romUserBell" id="romUserBell" onclick="romShowNotifications()" aria-label="Уведомления" title="Уведомления"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="romBellCount hidden" id="romUserBellCount">0</span></button>'}${currentUser.is_artist?'<button class="uploadTrackTop" onclick="showTrackSubmission()">Загрузить трек</button>':''}<div class="profileMenuWrap">
    <button class="avatarButton" onclick="toggleProfileMenu(event)" aria-label="Меню профиля">${avatar}</button>
    <div id="profileMenu" class="profileDropdown hidden">
      <div class="menuUsername">${escapeHtml(currentUser.username)} ${currentUser.is_artist?artistBadge():''} ${currentUser.is_verified?'✓':''}</div>
      <button onclick="showProfile();closeProfileMenu()">Аккаунт</button>
      <button onclick="showSettings();closeProfileMenu()">Настройки</button>
      <button onclick="logout();closeProfileMenu()">Выйти</button>
    </div>
  </div>`;
}

async function refreshPendingBadge(){
 if(romPendingTimer){clearInterval(romPendingTimer);romPendingTimer=null}
 if(!currentUser)return;
 const update=async()=>{try{await romUpdateUserBell();if(!currentUser?.is_admin)return;const d=await api('/api/admin/pending-count'),badge=document.querySelector('#romBellCount');if(!badge)return;badge.textContent=d.count>99?'99+':String(d.count);badge.classList.toggle('hidden',!d.count);document.querySelector('#romNotificationBell')?.setAttribute('title',`${d.count} заявок на модерацию`)}catch(e){console.warn('Notifications:',e.message)}};
 await update();romPendingTimer=setInterval(()=>{if(document.visibilityState==='visible')update()},45000);
}
async function romUpdateUserBell(){
 const badge=document.querySelector('#romUserBellCount');if(!badge||!currentUser)return;
 try{const d=await api('/api/notifications?count=1');const count=Number(d.unread||0);badge.textContent=count>99?'99+':String(count);badge.classList.toggle('hidden',count===0)}catch(e){console.warn('User notifications:',e.message)}
}
function romCloseNotifications(){document.querySelector('#romUserNotificationsMenu')?.remove();}
async function romShowNotifications(){
 if(!currentUser)return openAuth();
 const existing=document.querySelector('#romUserNotificationsMenu');
 if(existing){existing.remove();return;}
 const bell=document.querySelector('#romUserBell');if(!bell)return;
 const menu=document.createElement('div');menu.id='romUserNotificationsMenu';menu.className='romUserNotificationsMenu';
 menu.innerHTML='<div class="romNotificationMenuTitle">Уведомления <button type="button" aria-label="Закрыть" onclick="romCloseNotifications()">×</button></div><div class="romNotificationMenuBody">Загружаем…</div>';
 bell.parentElement.appendChild(menu);
 try{const d=await api('/api/notifications');if(!menu.isConnected)return;
 menu.querySelector('.romNotificationMenuBody').innerHTML=d.items.length?d.items.map(n=>`<button type="button" class="romNotificationItem ${n.read_at?'':'is-unread'}" onclick="romCloseNotifications();${n.type==='help'?`romOpenHelpNotification(${Number(n.id)},${Number(n.request_id)})`:`romOpenNotification(${Number(n.id)},${Number(n.album_id)},${Number(n.review_id)},'${escapeAttr(n.kind)}')`}"><span class="romNotificationDot"></span><span class="romNotificationText">${n.type==='help'?`<strong>Ответ поддержки ROM</strong> на обращение «${escapeHtml(n.subject)}»`:`<strong>${escapeHtml(n.actor_username)}</strong> ${n.kind==='review'?'написал(а) рецензию на':'оставил(а) комментарий под рецензией релиза'} <strong>${escapeHtml(n.album_title)}</strong>`}<small>${new Date(n.created_at).toLocaleString('ru-RU')}</small></span></button>`).join(''):'<p class="romNotificationsEmpty">Пока нет уведомлений.</p>';
 }catch(e){if(menu.isConnected)menu.querySelector('.romNotificationMenuBody').textContent='Не удалось загрузить уведомления: '+e.message;}
}
document.addEventListener('click',e=>{const menu=document.querySelector('#romUserNotificationsMenu');if(menu&&!menu.contains(e.target)&&!e.target.closest('#romUserBell'))romCloseNotifications();});
async function romOpenNotification(notificationId,albumId,reviewId,kind){
 try{await api(`/api/notifications/${notificationId}/read`,{method:'POST'});await romUpdateUserBell();await openAlbum(albumId);
 const card=document.querySelector(`[data-review-id="${reviewId}"]`);if(card){if(kind==='comment'){const panel=card.querySelector('.romReviewDiscussion');if(panel?.classList.contains('hidden'))card.querySelector('.romReviewCommentToggle')?.click()};card.scrollIntoView({behavior:'smooth',block:'center'});card.classList.add('romReviewHighlighted');setTimeout(()=>card.classList.remove('romReviewHighlighted'),2200)}
 }catch(e){toast(e.message)}
}
async function romOpenHelpNotification(notificationId,requestId){
 try{await api(`/api/help-notifications/${notificationId}/read`,{method:'POST'});await romUpdateUserBell();await romOpenHelpThread(requestId)}catch(e){toast(e.message)}
}
async function romOpenHelpThread(id){
 try{const {request:r}=await api(`/api/help/${id}`);
 const existing=document.querySelector('#romHelpThreadOverlay');if(existing)existing.remove();
 const root=document.createElement('div');root.id='romHelpThreadOverlay';root.className='romHelpThreadOverlay';
 root.innerHTML=`<section class="romHelpThread" role="dialog" aria-modal="true" aria-label="Переписка с поддержкой"><button class="romHelpThreadClose" type="button" onclick="document.querySelector('#romHelpThreadOverlay')?.remove()">×</button><small>ПОДДЕРЖКА ROM</small><h2>${escapeHtml(r.subject)}</h2><div class="romHelpMessage"><strong>Твой вопрос</strong><p>${escapeHtml(r.message)}</p></div>${r.admin_reply?`<div class="romHelpMessage romHelpAdminMessage"><strong>Ответ администрации</strong><p>${escapeHtml(r.admin_reply)}</p></div>`:'<p class="mutedSmall">Ответа пока нет.</p>'}${r.user_followup?`<div class="romHelpMessage"><strong>Твоё уточнение</strong><p>${escapeHtml(r.user_followup)}</p></div>`:''}${r.admin_reply&&!r.user_followup?`<form id="romHelpFollowupForm" class="form"><label>Ответить администрации (один раз)<textarea name="message" maxlength="2000" rows="4" required placeholder="Напиши уточнение…"></textarea></label><button class="button" type="submit">Отправить ответ</button></form>`:''}</section>`;
 root.addEventListener('click',e=>{if(e.target===root)root.remove()});document.body.appendChild(root);
 root.querySelector('#romHelpFollowupForm')?.addEventListener('submit',async e=>{e.preventDefault();const btn=e.currentTarget.querySelector('button');btn.disabled=true;try{await api(`/api/help/${id}`,{method:'POST',body:JSON.stringify({message:e.currentTarget.elements.message.value.trim()})});toast('Ответ отправлен');await romOpenHelpThread(id)}catch(err){toast(err.message);btn.disabled=false}});
 }catch(e){toast(e.message)}
}
async function logout() {
  await api("/api/logout", { method: "POST" });
  currentUser = null;
  renderAuthArea();
  refreshPendingBadge();
  toast("Вы вышли.");
}

// Читаемые адреса релизов. ID остаётся внутренним идентификатором.
let romAlbumIndex = [];
const romCyrillic = {а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'yo',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sch',ъ:'',ы:'y',ь:'',э:'e',ю:'yu',я:'ya',і:'i',ї:'yi',є:'ye',ґ:'g'};
function romSlug(title) {
  return [...String(title || '').toLowerCase()].map(c => romCyrillic[c] ?? c)
    .join('').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'release';
}
function romAlbumHash(album) {
  const slug = romSlug(album.title);
  const matches = romAlbumIndex.filter(a => romSlug(a.title) === slug);
  // При совпадающих названиях ID обеспечивает уникальность.
  return '#' + (matches.length > 1 ? `${slug}-${Number(album.id)}` : slug);
}
async function romResolveAlbumHash(hash) {
  const old = /^album-(\d+)$/.exec(hash);
  if (old) return Number(old[1]);
  if (!hash || ['best','new','news','about'].includes(hash)) return null;
  if (!romAlbumIndex.length) {
    try { romAlbumIndex = (await api('/api/albums')).albums || []; } catch { return null; }
  }
  const found = romAlbumIndex.find(a => romAlbumHash(a).slice(1) === hash);
  return found ? Number(found.id) : null;
}
async function romNavigateHash() {
  const hash = decodeURIComponent(location.hash.slice(1));
  const id = await romResolveAlbumHash(hash);
  if (id) return openAlbum(id);
  if (['best','new','news','about'].includes(hash)) return renderPage(hash);
  if (hash) return; // Не показываем главную вместо неизвестного релиза.
  $('#releasePage').classList.add('hidden');
  $('#pageView').classList.add('hidden');
  $('#homeView').classList.remove('hidden');
  document.body.classList.remove('releaseOpen');
  setActiveNav('');
  romScheduleBackground();
}

let latestAlbumId = null;

async function loadAlbums() {
  try {
    const data = await api("/api/albums");
    romAlbumIndex = data.albums || [];
    const album = data.albums?.[0];
    const card = $("#featuredRelease");

    if (!album) {
      latestAlbumId = null;
      $("#featuredTitle").textContent = "Пока нет релизов";
      $("#featuredArtist").textContent = "Здесь появится первый релиз";
      $("#featuredScore").textContent = "?/90";
      $("#featuredCover").style.backgroundImage = "";
      card?.classList.add("isEmpty");
      return;
    }

    latestAlbumId = album.id;
    card?.classList.remove("isEmpty");
    $("#featuredTitle").textContent = album.title;
    $("#featuredArtist").textContent = album.artist_name;
    const score = album.average_rating == null ? "?" : Math.round(Number(album.average_rating));
    $("#featuredScore").textContent = `${score}/90`;
    const cover = $("#featuredCover");
    cover.style.setProperty("--cover-image", album.cover_url ? `url("${String(album.cover_url).replace(/["\\]/g, "\\$&")}")` : "none");
    cover.classList.remove("coverLoaded");
    if (album.cover_url) {
      const preload = new Image();
      preload.onload = () => cover.classList.add("coverLoaded");
      preload.onerror = () => cover.classList.remove("coverLoaded");
      preload.src = album.cover_url;
    }
    const placeholder = cover.querySelector(".coverPlaceholder");
    if (placeholder) placeholder.textContent = album.cover_url ? "" : "ROM";
  } catch (err) {
    $("#featuredTitle").textContent = "Не удалось загрузить релиз";
    $("#featuredArtist").textContent = "Попробуйте обновить страницу";
    $("#featuredScore").textContent = "?/90";
  }
}

function listenLatestRelease() {
  if (!latestAlbumId) {
    toast("Пока нет опубликованных релизов.");
    return;
  }
  openAlbum(latestAlbumId);
}

function setActiveNav(page) {
  document.querySelectorAll('nav a[data-page]').forEach(link => {
    link.classList.toggle('active', link.dataset.page === page);
  });
}

function navigatePage(event, page) {
  event.preventDefault();
  renderPage(page);
  history.pushState({ page }, '', `/#${page}`);
}

function romReleaseType(type){return ({single:"Сингл",multi_single:"Мульти-сингл",ep:"EP",album:"Альбом"})[type]||"Релиз"}
function albumCard(album) {
  const score = album.average_rating == null
    ? '—'
    : `${Math.round(Number(album.average_rating))}/90`;
  const cover = album.cover_url
    ? `<div class="catalogCover" style="background-image:url('${escapeAttr(album.cover_url)}')"></div>`
    : `<div class="catalogCover catalogPlaceholder">${escapeHtml(String(album.title || 'R').slice(0, 1).toUpperCase())}</div>`;
  return `<article class="catalogCard" role="button" tabindex="0" onclick="openAlbum(${Number(album.id)})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openAlbum(${Number(album.id)})}">
    ${cover}<div class="catalogInfo"><h3>${escapeHtml(album.title)}</h3><p>${escapeHtml(album.artist_name)}</p><div class="catalogScore" style="display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%"><strong>${score}</strong><span style="margin-left:auto;font-size:12px;font-weight:600;color:#a3aca4;text-align:right">${romReleaseType(album.release_type)}</span></div></div>
  </article>`;
}

let romPageRequest = 0;
async function renderPage(page) {
  const requestId=++romPageRequest;
  $('#homeView').classList.add('hidden');
  $('#releasePage').classList.add('hidden');
  $('#pageView').classList.remove('hidden');
  document.body.classList.remove('releaseOpen');
  setActiveNav(page);
  window.scrollTo(0, 0);romScheduleBackground();

  const pages = {
    best: { eyebrow: 'COMMUNITY RANKING', title: 'Лучшие релизы', intro: 'Альбомы, которые получили самые высокие оценки сообщества.' },
    new: { eyebrow: 'FRESH DROPS', title: 'Новые релизы', intro: 'Последние альбомы, добавленные в каталог ROM.' },
    news: { eyebrow: 'ROM JOURNAL', title: 'Новости', intro: 'Обновления платформы и важные события музыкального сообщества.' },
    about: { eyebrow: 'ABOUT THE PROJECT', title: 'Музыка — это мнение.', intro: 'ROM (Rate Our Music) — независимая площадка, где слушатели оценивают альбомы, пишут рецензии и формируют общую музыкальную картину.' }
  };
  const meta = pages[page] || pages.new;
  const root = $('#pageView');
  root.dataset.publicPage='true';
  root.classList.toggle('romNewsFeedPage',page==='news');
  root.innerHTML = `<section class="pageIntro"><p class="eyebrow">${meta.eyebrow}</p><h1>${meta.title}</h1><p>${meta.intro}</p></section><section id="pageBody" class="pageBody"><div class="empty">Загружаем…</div></section>`;
  romEnterPage('#pageView');

  if (page === 'about') {
    $('#pageBody').innerHTML = `<div class="aboutGrid">
      <article class="aboutTile"><span>01 / DISCOVER</span><h2>Открывай новое</h2><p>Находи альбомы и артистов за пределами привычного плейлиста.</p></article>
      <article class="aboutTile"><span>02 / RATE</span><h2>Оценивай честно</h2><p>Ставь оценки и помогай формировать рейтинг релизов.</p></article>
      <article class="aboutTile"><span>03 / DISCUSS</span><h2>Обсуждай музыку</h2><p>Публикуй рецензии и знакомься с мнениями других слушателей.</p></article>
    </div><div class="aboutNote"><span class="aboutMark">ROM.</span><p>Наша идея проста: у каждого альбома есть своя история, а у каждого слушателя — собственное мнение. ROM собирает их в одном месте.</p></div>`;
    return;
  }

  if (page === 'news') {
    try{
      const {posts}=await api('/api/news');if(requestId!==romPageRequest)return;window.romNewsCache=posts;
      $('#pageView').classList.add('romNewsFeedPage');
      $('#pageView .pageIntro').innerHTML='<p class="eyebrow">ROM JOURNAL</p><h1>Новости</h1>';
      $('#pageBody').innerHTML=posts.length?`<div class="romNewsFeed">${posts.map((n,i)=>`<article class="romNewsSlide" aria-label="Новость ${i+1} из ${posts.length}"><div class="romNewsSlideInner">${n.cover_url?`<img class="romNewsSlideCover" src="${escapeAttr(n.cover_url)}" alt="Обложка новости" loading="${i===0?'eager':'lazy'}">`:'<div class="romNewsSlideCover romNewsSlidePlaceholder">ROM<span>.</span></div>'}<div class="romNewsSlideCopy"><div class="romNewsSlideMeta"><time>${new Date(n.created_at).toLocaleDateString('ru-RU')}</time></div><h2>${escapeHtml(n.title)}</h2><div class="romNewsSlideText">${escapeHtml(n.body).replace(/\n/g,'<br>')}</div></div></div></article>`).join('')}</div>`:'<div class="emptyState"><h2>Пока без новостей</h2><p>Здесь появятся публикации ROM.</p></div>';
    }catch(e){if(requestId!==romPageRequest)return;$('#pageBody').innerHTML=`<div class="emptyState"><h2>Новости пока недоступны</h2><p>${escapeHtml(e.message)}</p></div>`}
    return;
  }

  try {
    const data = await api('/api/albums');
    if(requestId!==romPageRequest)return;
    let albums = [...(data.albums || [])];
    if (page === 'best') {
      albums.sort((a, b) => (Number(b.average_rating ?? -1) - Number(a.average_rating ?? -1)) || Number(b.rating_count || 0) - Number(a.rating_count || 0));
    }
    if (!albums.length) {
      $('#pageBody').innerHTML = `<div class="emptyState"><span class="emptyIcon">♫</span><h2>Каталог пока пуст</h2><p>Когда в ROM появятся релизы, они будут отображаться здесь.</p></div>`;
      return;
    }
    $('#pageBody').innerHTML = `<div class="catalogToolbar"><span>${albums.length} ${albums.length === 1 ? 'релиз' : 'релизов'}</span><span>${page === 'best' ? 'Сортировка: по оценке' : 'Сначала новые'}</span></div><div class="catalogGrid">${albums.map(albumCard).join('')}</div>`;
  } catch (err) {
    if(requestId!==romPageRequest)return;
    $('#pageBody').innerHTML = `<div class="emptyState"><h2>Не удалось загрузить каталог</h2><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function romEnterPage(selector){
 // Animate inner content only. Never animate the page container: opacity/transform
 // on the container caused intermittent invisible reviews after interactions.
 const root=document.querySelector(selector);
 if(!root||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const target=root.matches('#releasePage')?root.querySelector('#releaseContent'):root.matches('#pageView')?root.querySelector('.pageBody, .romProfilePage, .romNewsArticle'):root.querySelector('.hero');
 if(!target)return;
 target.classList.remove('romContentReveal');
 void target.offsetWidth;
 target.classList.add('romContentReveal');
 target.addEventListener('animationend',()=>target.classList.remove('romContentReveal'),{once:true});
}
function romBackgroundMode(){
 const release=!$('#releasePage').classList.contains('hidden');
 const home=!$('#homeView').classList.contains('hidden');
 const page=!$('#pageView').classList.contains('hidden');
 const profile=page&&Boolean($('#pageView .romProfilePage'));
 const catalog=page&&($('#pageView').dataset.publicPage==='true'||Boolean($('#pageView .romNewsArticle')));
 document.body.classList.toggle('romGridActive',release||home||profile||catalog);
 if(home||catalog)document.body.style.setProperty('--rom-grid-color','#8bff72');
}
function romScheduleBackground(){requestAnimationFrame(romBackgroundMode)}
function goHome() {
  ++romPageRequest;
  $('#releasePage').classList.add('hidden');
  $('#pageView').classList.add('hidden');
  $('#homeView').classList.remove('hidden');
  document.body.classList.remove('releaseOpen');
  setActiveNav('');
  history.replaceState({}, '', '/');
  window.scrollTo(0, 0);romEnterPage('#homeView');romScheduleBackground();
}

let romActiveAudio=null;
function romTime(sec){if(!Number.isFinite(sec))return '0:00';const v=Math.floor(sec);return `${Math.floor(v/60)}:${String(v%60).padStart(2,'0')}`}
function romPlay(btn){
 const row=btn.closest('.romPlayer'),audio=row.querySelector('audio');
 if(romActiveAudio&&romActiveAudio!==audio){romActiveAudio.pause();romActiveAudio.closest('.romPlayer')?.classList.remove('is-open')}
 row.classList.add('is-open');
 if(audio.paused){audio.play().catch(()=>toast('Не удалось воспроизвести аудио'));romActiveAudio=audio}
 else audio.pause();
}
function romAudioInit(){
 document.querySelectorAll('.romPlayer').forEach(row=>{
  const a=row.querySelector('audio'),b=row.querySelector('.romPlay'),seek=row.querySelector('.romSeek'),vol=row.querySelector('.romVolume'),clock=row.querySelector('.romClock');
  a.volume=0.25;
  vol.value='25';
  a.addEventListener('play',()=>{b.textContent='❚❚';b.setAttribute('aria-label','Пауза');row.classList.add('is-playing','is-open')});
  a.addEventListener('pause',()=>{b.textContent='▶';b.setAttribute('aria-label','Воспроизвести');row.classList.remove('is-playing')});
  a.addEventListener('ended',()=>{b.textContent='▶';row.classList.remove('is-playing')});
  a.addEventListener('loadedmetadata',()=>clock.textContent=`0:00 / ${romTime(a.duration)}`);
  a.addEventListener('timeupdate',()=>{seek.value=a.duration?String(a.currentTime/a.duration*100):'0';clock.textContent=`${romTime(a.currentTime)} / ${romTime(a.duration)}`;seek.style.setProperty('--progress',`${seek.value}%`)});
  seek.addEventListener('input',()=>{if(a.duration)a.currentTime=Number(seek.value)/100*a.duration});
  vol.addEventListener('input',()=>a.volume=Number(vol.value)/100);
  // Full-width pointer scrubbing: the entire visible slider, including its ends,
  // responds to clicks and dragging, not just the browser's native thumb track.
  function bindFullRange(input,update){
   let dragging=false;
   const setFromPointer=e=>{
    const rect=input.getBoundingClientRect();
    if(!rect.width)return;
    const ratio=Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width));
    input.value=String(ratio*100);
    update(ratio);
   };
   input.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    dragging=true;
    input.setPointerCapture?.(e.pointerId);
    setFromPointer(e);
   });
   input.addEventListener('pointermove',e=>{if(dragging)setFromPointer(e)});
   const stop=()=>{dragging=false};
   input.addEventListener('pointerup',stop);
   input.addEventListener('pointercancel',stop);
  }
  bindFullRange(seek,ratio=>{
   if(Number.isFinite(a.duration)&&a.duration>0)a.currentTime=ratio*a.duration;
   seek.style.setProperty('--progress',`${ratio*100}%`);
  });
  bindFullRange(vol,ratio=>{a.volume=ratio});
 });
}
function romRatingColor(score){const n=Math.max(1,Math.min(90,Number(score)||1));const hue=Math.round((n-1)/89*120);return `hsl(${hue} 95% 53%)`}
function romTheme(theme){return ['none','aurora','glow','waves'].includes(theme)?theme:'none'}
function romBrightenColor(hex){
 return romSafeColor(hex);
}
function romSafeColor(color){return /^#[0-9a-f]{6}$/i.test(String(color||''))?String(color).toLowerCase():'#8bff72'}
function romClampReleaseRgb(hex){
 const safe=romSafeColor(hex);
 return '#'+[1,3,5].map(i=>Math.min(100,parseInt(safe.slice(i,i+2),16)).toString(16).padStart(2,'0')).join('');
}
function romRgbControls(color='#466446'){
 const c=romSafeColor(color);
 const [r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
 return `<fieldset class="romRgbEditor"><legend>Цвет фона релиза</legend><p class="romRgbDescription">Выбери любой цвет из полной палитры RGB (0–255).</p><label class="romRgbPreview"><input class="romRgbHex" type="color" aria-label="Выбрать цвет фона" value="${c}" oninput="romRgbFromColor(this)" onchange="romRgbFromColor(this)"><span class="romRgbDisplay"><strong class="romRgbCode">${c.toUpperCase()}</strong><small class="romRgbNumbers">R ${r} · G ${g} · B ${b}</small></span></label><input name="background_color" type="hidden" value="${c}"></fieldset>`;
}
function romRgbFromColor(input){
 const root=input.closest('.romRgbEditor');if(!root)return;
 const color=romSafeColor(input.value);
 input.value=color;
 root.querySelector('[name="background_color"]').value=color;
 root.querySelector('.romRgbCode').textContent=color.toUpperCase();
 const [r,g,b]=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
 root.querySelector('.romRgbNumbers').textContent=`R ${r} · G ${g} · B ${b}`;
}

function romGoBack(){if(history.length>1){history.back()}else goHome()}
function romReleaseDate(value){
 const raw=String(value||'').trim();
 if(!raw||raw==='unknown')return 'Неизвестно';
 if(/^\d{4}$/.test(raw))return raw;
 const month=raw.match(/^(\d{4})-(0[1-9]|1[0-2])$/);
 const names=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
 if(month)return `${names[Number(month[2])-1]} ${month[1]}`;
 const full=raw.match(/^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
 if(full)return `${full[3]}.${full[2]}.${full[1]}`;
 return raw;
}
function romReleaseDateFields(value=''){
 const raw=String(value||'').trim();
 const parts=/^\d{4}(?:-\d{2})?(?:-\d{2})?$/.test(raw)?raw.split('-'):[];
 const [year='',month='',day='']=parts;
 return `<div class="romDateEditor"><span class="romDateLabel">Дата релиза</span><div class="romDateManual"><label>День<input class="romDateDay" type="text" inputmode="numeric" maxlength="2" placeholder="ДД" value="${escapeAttr(day)}"></label><label>Месяц<input class="romDateMonth" type="text" inputmode="numeric" maxlength="2" placeholder="ММ" value="${escapeAttr(month)}"></label><label>Год<input class="romDateYear" type="text" inputmode="numeric" maxlength="4" placeholder="ГГГГ" value="${escapeAttr(year)}"></label><button type="button" class="todayButton" onclick="setReleaseToday(this)">Сегодня</button></div><small class="romDateHelp">Можно указать только год или месяц и год. Если оставить всё пустым, будет сегодняшняя дата.</small><input type="hidden" name="release_date" value="${escapeAttr(raw==='unknown'?'':raw)}"></div>`;
}
function romSyncReleaseDate(root){
 if(!root)return;
 const day=root.querySelector('.romDateDay').value.trim();
 const month=root.querySelector('.romDateMonth').value.trim();
 const year=root.querySelector('.romDateYear').value.trim();
 const pad=v=>v.padStart(2,'0');
 const today=()=>{const now=new Date();return `${now.getFullYear()}-${pad(String(now.getMonth()+1))}-${pad(String(now.getDate()))}`};
 let val;
 if(!day&&!month&&!year)val=today();
 else{
  if(!/^\d{4}$/.test(year)||Number(year)<1000)throw Error('Укажи год четырьмя цифрами.');
  if(day&&!month)throw Error('Чтобы указать день, введи также месяц.');
  if(month&&(!/^\d{1,2}$/.test(month)||Number(month)<1||Number(month)>12))throw Error('Месяц должен быть от 1 до 12.');
  if(day){
   if(!/^\d{1,2}$/.test(day)||Number(day)<1)throw Error('Некорректный день релиза.');
   const dt=new Date(Date.UTC(Number(year),Number(month)-1,Number(day)));
   if(dt.getUTCFullYear()!==Number(year)||dt.getUTCMonth()!==Number(month)-1||dt.getUTCDate()!==Number(day))throw Error('Такой даты не существует.');
  }
  val=year+(month?'-'+pad(month):'')+(day?'-'+pad(day):'');
 }
 root.querySelector('[name="release_date"]').value=val;
 return val;
}

async function romVoteReview(reviewId,vote,button){
 if(!currentUser)return openAuth();
 const group=button.closest('.romReviewSocial');if(!group)return;
 const current=group.querySelector('.romReviewReaction.is-selected');
 const selected=current&&Number(current.dataset.vote)===vote;
 group.querySelectorAll('.romReviewReaction').forEach(b=>b.disabled=true);
 try{
  const d=await api(`/api/reviews/${reviewId}/reaction`,{method:'POST',body:JSON.stringify({reaction:selected?0:vote})});
  group.querySelectorAll('.romReviewReaction').forEach(b=>{const n=Number(b.dataset.vote);b.classList.toggle('is-selected',n===Number(d.reaction));b.querySelector('span').textContent=String(n===1?d.likes:d.dislikes)});
 }catch(e){toast(e.message)}finally{group.querySelectorAll('.romReviewReaction').forEach(b=>b.disabled=false)}
}
// Consistent 16px line icons for review controls.
const romSocialIcons={
 like:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 10v11H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3Zm0 0 5-8a2 2 0 0 1 2 2v5h5a3 3 0 0 1 2.9 3.8l-1.7 6A3 3 0 0 1 17.3 21H7"/></svg>',
 dislike:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 14V3H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3Zm0 0 5 8a2 2 0 0 0 2-2v-5h5a3 3 0 0 0 2.9-3.8l-1.7-6A3 3 0 0 0 17.3 3H7"/></svg>',
 comment:'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M20 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.95L3 20l.95-4.5A8.5 8.5 0 1 1 20 11.5Z"/></svg>'
};
function romToggleComments(reviewId,button){
 const box=document.getElementById(`romDiscussion-${reviewId}`);if(!box)return;
 box.classList.toggle('hidden');button.classList.toggle('is-selected',!box.classList.contains('hidden'));
}
async function romSendReviewComment(event,reviewId){
 event.preventDefault();const form=event.currentTarget,button=form.querySelector('[type=submit]'),input=form.elements.body;
 const body=input.value.trim();if(!body)return;
 button.disabled=true;
 try{await api('/api/comments',{method:'POST',body:JSON.stringify({review_id:reviewId,body})});
  const list=form.parentElement.querySelector('.romReviewCommentList');list.querySelector('.romCommentsEmpty')?.remove();
  const item=document.createElement('div');item.className='romReviewComment';
  const author=document.createElement('button');author.type='button';author.className='romCommentAuthor';author.textContent=currentUser.username;author.onclick=()=>openUserProfile(currentUser.id);
  const message=document.createElement('span');message.textContent=body;item.append(author,message);list.append(item);input.value='';
  const counter=form.closest('.romReview')?.querySelector('.romReviewCommentToggle span');if(counter)counter.textContent=String(Number(counter.textContent||0)+1);
 }catch(e){toast(e.message)}finally{button.disabled=false}
}
function romOpenRating(){const composer=document.querySelector('#ratingComposer');if(composer){composer.classList.toggle('hidden');if(!composer.classList.contains('hidden'))composer.querySelector('[name="rating"]').focus()}}
async function openAlbum(id) {
 ++romPageRequest;
 const albumRequest=romPageRequest;
 if(romActiveAudio){romActiveAudio.pause();romActiveAudio=null;}
 try {
  const data=await api(`/api/albums/${id}`),a=data.album;
  if(albumRequest!==romPageRequest)return;
  const average=a.average_rating==null?'—':Math.round(Number(a.average_rating));
  $('#releasePage').style.setProperty('--page-glow',romSafeColor(a.background_color));
  document.body.style.setProperty('--rom-grid-color',romBrightenColor(a.background_color));
  const reviewComments=data.comments||[],reviewReactions=data.reactions||[],myReviewReactions=data.my_reactions||[];
   const reviews=(data.reviews||[]).sort((x,y)=>Number(Boolean(y.body?.trim()))-Number(Boolean(x.body?.trim()))||new Date(y.created_at)-new Date(x.created_at));
  $('#releaseContent').innerHTML=`
  <div class="romReleaseHeading"><div class="romReleaseHeadingArtist">${escapeHtml(a.artist_name)}${a.featuring?.trim()?` <span class="romReleaseFeaturing">feat. ${escapeHtml(a.featuring)}</span>`:''}${a.producer?.trim()?` <span class="romReleaseProducer">(prod. by ${escapeHtml(a.producer.trim())})</span>`:''}</div><h1>${escapeHtml(a.title)}</h1></div>
  <div class="romReleaseHero">
    <div class="romReleaseCover">${a.cover_url?`<img src="${escapeAttr(a.cover_url)}" alt="Обложка ${escapeAttr(a.title)}">`:'<span>ROM</span>'}</div>
    <div class="romReleaseSidebar">
      <div class="romOverviewPanel">
        <div class="romOverviewBlock romOverviewRating">
          <span class="romOverviewLabel">ОЦЕНКА ПОЛЬЗОВАТЕЛЕЙ</span>
          <div class="romOverviewRatingRow"><strong>${average}</strong><div class="romOverviewRatingDetails"><span>из 90 баллов</span><span>${Number(a.rating_count||0)} оценок</span></div></div>
          <div class="romOverviewMeter"><span style="width:${a.average_rating==null?0:Math.max(0,Math.min(100,Number(a.average_rating)/90*100))}%;background:${romRatingColor(a.average_rating)}!important"></span></div>
        </div>
        <div class="romOverviewBlock romOverviewFacts">
          <span class="romOverviewLabel">ИНФОРМАЦИЯ О РЕЛИЗЕ</span>
          <dl><div><dt>Тип релиза</dt><dd>${({single:'Сингл',multi_single:'Мульти-сингл',ep:'EP',album:'Альбом'})[a.release_type]||'Релиз'}</dd></div><div><dt>Дата релиза</dt><dd>${escapeHtml(romReleaseDate(a.release_date))}</dd></div>${a.producer?.trim()?`<div><dt>Продюсер</dt><dd class="romProducerCredit">${escapeHtml(a.producer.trim())}</dd></div>`:''}</dl>${a.author_comment?.trim()?`<div class="romAuthorComment"><span class="romAuthorCommentLabel">КОММЕНТАРИЙ АВТОРА</span><blockquote>«${escapeHtml(a.author_comment.trim())}»</blockquote></div>`:''}
        </div>
      </div>
      <div class="romOverviewAction">${currentUser?`<button class="button romRateButton" onclick="romOpenRating()">Оценить релиз</button>`:`<button class="button" onclick="openAuth()">Войти, чтобы оценить</button>`}<div class="romPlatformButtons">${romPlatformButtons(a.platform_links)}</div></div>
    </div>
  </div>
  ${currentUser?`<form id="ratingComposer" class="romComposer hidden"><div class="romComposerHeading"><div><span class="eyebrow">ТВОЯ ОЦЕНКА</span><h3>Оценить ${escapeHtml(a.title)}</h3></div><button type="button" class="romClose" onclick="romOpenRating()" aria-label="Закрыть">✕</button></div>${a.release_type!=='single'&&data.tracks.length>1?`<div class="romTrackRatingFields"><p class="mutedSmall">Оцени каждый трек от 1 до 90. Итоговая оценка — среднее арифметическое.</p>${data.tracks.map(t=>`<label class="romTrackRatingField"><span>${Number(t.track_number)}. ${escapeHtml(t.title)}</span><input name="track_rating_${Number(t.id)}" data-track-id="${Number(t.id)}" type="number" inputmode="numeric" min="1" max="90" step="1" required value="${(data.my_track_ratings||[]).find(v=>Number(v.track_id)===Number(t.id))?.rating||''}" placeholder="1–90"></label>`).join('')}<strong class="romTrackAverage">Средняя оценка: <span id="romTrackAverageValue">—</span>/90</strong></div>`:`<label>Оценка от 1 до 90<input name="rating" type="number" inputmode="numeric" min="1" max="90" step="1" placeholder="Например, 75" required></label>`}${currentUser.email_verified?`<label>Заголовок рецензии <span class="romOptional">необязательно</span><input name="title" maxlength="150" placeholder="Что думаешь о релизе?"></label><label>Текст рецензии <span class="romOptional">необязательно</span><textarea name="body" rows="5" maxlength="10000" placeholder="Поделись впечатлениями или оставь только оценку"></textarea></label>`:`<p class="romRatingNotice">Без подтверждения почты можно поставить оценку. Для рецензии подтверди почту в настройках.</p>`}<label class="romAnonymousChoice"><input type="checkbox" name="anonymous" value="1"> Опубликовать анонимно </label><button class="button" type="submit">Опубликовать оценку</button></form>`:''}
  <section class="romSection"><div class="romSectionTitle"><h2>Треклист</h2></div><div class="romTrackList">${data.tracks.length?data.tracks.map(t=>`<div class="romTrack"><span class="romTrackIndex">${Number(t.track_number)}</span><div class="romTrackTitle"><strong>${escapeHtml(t.title)}</strong>${t.featuring?`<small>feat. ${escapeHtml(t.featuring)}</small>`:''}</div>${t.audio_url?`<div class="romPlayer"><audio preload="metadata" src="${escapeAttr(t.audio_url)}"></audio><button type="button" class="romPlay" onclick="romPlay(this)" aria-label="Воспроизвести">▶</button><div class="romPlayerExpanded"><span class="romClock">0:00 / 0:00</span><input class="romSeek" type="range" min="0" max="100" value="0" step="0.1" aria-label="Перемотка"><span class="romVolumeIcon">♫</span><input class="romVolume" type="range" min="0" max="100" value="25" aria-label="Громкость"></div></div>`:`<span class="romTrackMissing">Аудио недоступно</span>`}</div>`).join(''):'<p class="empty">Треков пока нет.</p>'}</div></section>
  <section class="romSection"><div class="romSectionTitle"><h2>Оценки и рецензии</h2></div><div class="romReviews">${reviews.length?reviews.map(r=>`<article data-review-id="${Number(r.id)}" class="romReview ${r.body?.trim()?'romTextReview':'romOnlyRating'}"><div class="romReviewUser"><button type="button" class="romReviewAvatar ${r.is_anonymous?'':'romProfileLink'}" ${r.is_anonymous?'disabled aria-label="Анонимный пользователь"':`onclick="openUserProfile(${Number(r.user_id)})" title="Профиль ${escapeAttr(r.username)}"`}>${r.is_anonymous?`<img class="romDefaultAvatarImage" src="/avatar-default.png" alt="Анонимный пользователь" style="background-color:#555555">`:romAvatarMarkup(r)}</button><div class="romReviewIdentity"><strong>${r.is_anonymous?`<span class="romAnonymousName">Пользователь предпочел остаться анонимным.</span>`:`<button type="button" class="romUsernameLink" onclick="openUserProfile(${Number(r.user_id)})">${escapeHtml(r.username)}</button> ${r.is_artist?artistBadge():''}`}</strong><small>${new Date(r.created_at).toLocaleDateString('ru-RU')}</small></div><strong class="romReviewScore" style="color:${romRatingColor(Number(r.rating))}">${Number(r.rating).toFixed(0)}<small>/90</small></strong></div>${r.body?.trim()?`<div class="romReviewBody">${r.title?`<h3>${escapeHtml(r.title)}</h3>`:''}<p>${escapeHtml(r.body)}</p></div><div class="romReviewSocial">${(()=>{const votes=reviewReactions.find(v=>Number(v.review_id)===Number(r.id))||{};const mine=Number(myReviewReactions.find(v=>Number(v.review_id)===Number(r.id))?.reaction||0);return `<button type="button" class="romReviewReaction ${mine===1?'is-selected':''}" data-vote="1" onclick="romVoteReview(${Number(r.id)},1,this)" title="Нравится" aria-label="Нравится">${romSocialIcons.like}<span>${Number(votes.likes||0)}</span></button><button type="button" class="romReviewReaction ${mine===-1?'is-selected':''}" data-vote="-1" onclick="romVoteReview(${Number(r.id)},-1,this)" title="Не нравится" aria-label="Не нравится">${romSocialIcons.dislike}<span>${Number(votes.dislikes||0)}</span></button>`})()}<button type="button" class="romReviewCommentToggle" onclick="romToggleComments(${Number(r.id)},this)" title="Комментарии" aria-label="Показать комментарии">${romSocialIcons.comment}<span>${reviewComments.filter(c=>Number(c.review_id)===Number(r.id)).length}</span></button></div><div class="romReviewDiscussion hidden" id="romDiscussion-${Number(r.id)}"><div class="romReviewCommentList">${reviewComments.filter(c=>Number(c.review_id)===Number(r.id)).map(c=>`<div class="romReviewComment"><button type="button" class="romCommentAuthor" onclick="openUserProfile(${Number(c.user_id)})">${escapeHtml(c.username)}</button><span>${escapeHtml(c.body)}</span></div>`).join('')||'<p class="romCommentsEmpty">Комментариев пока нет.</p>'}</div>${currentUser?.email_verified?`<form class="romCommentForm" onsubmit="romSendReviewComment(event,${Number(r.id)})"><input name="body" maxlength="2000" placeholder="Написать комментарий…" required><button type="submit" title="Отправить комментарий">↗</button></form>`:`<p class="romCommentsEmpty">${currentUser?'Подтверди почту, чтобы комментировать.':'Войди, чтобы комментировать.'}</p>`}</div>`:''}</article>`).join(''):'<div class="romNoReviews">Пока никто не оценил этот релиз. Будь первым!</div>'}</div></section>`;
  romAudioInit();
  const composer=$('#ratingComposer');
  if(composer){const updateAverage=()=>{const inputs=[...composer.querySelectorAll('[data-track-id]')],scores=inputs.map(x=>Number(x.value));const out=composer.querySelector('#romTrackAverageValue');if(out)out.textContent=scores.length&&scores.every(x=>Number.isInteger(x)&&x>=1&&x<=90)?String(Math.round(scores.reduce((a,b)=>a+b,0)/scores.length)):'—';};composer.addEventListener('input',updateAverage);updateAverage();}
  if(composer)composer.addEventListener('submit',async e=>{e.preventDefault();const btn=composer.querySelector('[type="submit"]');btn.disabled=true;try{const f=new FormData(composer);await api('/api/reviews',{method:'POST',body:JSON.stringify({album_id:id,rating:Number(f.get('rating')),track_ratings:[...composer.querySelectorAll('[data-track-id]')].map(input=>({track_id:Number(input.dataset.trackId),rating:Number(input.value)})),anonymous:f.get('anonymous')==='1',title:String(f.get('title')||'').trim(),body:String(f.get('body')||'').trim()})});toast('Оценка опубликована!');await openAlbum(id);await loadAlbums()}catch(err){toast(err.message)}finally{btn.disabled=false}});
  $('#homeView').classList.add('hidden');$('#pageView').classList.add('hidden');$('#releasePage').classList.remove('hidden');$('#releasePage').classList.remove('romPageEnter');setActiveNav('');document.body.classList.add('releaseOpen');history.replaceState({albumId:id},'',`/${romAlbumHash(a)}`);window.scrollTo(0,0);romEnterPage('#releasePage');romScheduleBackground();
 }catch(err){if(albumRequest===romPageRequest)toast('Не удалось загрузить релиз: '+err.message)}
}

function formatDuration(seconds) {
  if (!seconds) return "—";
  const m = Math.floor(seconds / 60);
  const s = String(seconds % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[c]));
}

function escapeAttr(value) {
  return escapeHtml(value);
}



function romAvatarMarkup(u,alt='Аватар'){
 const color=/^#[0-9a-f]{6}$/i.test(u?.avatar_bg_color||'')?u.avatar_bg_color:'#555555';
 return u?.avatar_url?`<img src="${escapeAttr(u.avatar_url)}" alt="${escapeAttr(alt)}">`:`<img class="romDefaultAvatarImage" src="/avatar-default.png" alt="${escapeAttr(alt)}" style="background-color:${color}">`;
}

function artistBadge(profile=false){
 const klass=profile?'romProfileArtistMark':'artistBadge';
 return `<span class="${klass}" title="Verified artist by ROM." role="img" aria-label="Verified artist by ROM."><img src="/artist-note.png" alt="" draggable="false"></span>`;
}
function toggleProfileMenu(event){event.stopPropagation();$('#profileMenu')?.classList.toggle('hidden')}
function closeProfileMenu(){$('#profileMenu')?.classList.add('hidden')}
document.addEventListener('click',e=>{if(!e.target.closest('.profileMenuWrap'))closeProfileMenu()});
function showProfile(){if(!currentUser)return openAuth();renderUserPage(currentUser)}
async function openUserProfile(userId){
 try{const result=await api(`/api/users/id/${Number(userId)}`);await renderUserPage(result.user)}
 catch(err){toast(err.message)}
}
function showSettings(){if(!currentUser)return openAuth();renderAccountSettings()}
function romAdminBackTarget(title){
 if(title==='Панель управления')return 'showSettings()';
 if(title==='Изменить релиз')return 'showAdminAlbums()';
 if(title==='Редактировать рецензию')return 'showAdminReviews()';
 if(['Релизы · управление','Управление релизами','Управление рецензиями','Верификация','Роли артистов','Управление новостями','Запросы на смену ника','Модерация треков','Уведомления','Украшения аватаров'].includes(title))return 'showTestPanel()';
 return 'goHome()';
}
function accountPage(title,body,clean=false){++romPageRequest;$('#pageView').dataset.publicPage='false';$('#homeView').classList.add('hidden');$('#releasePage').classList.add('hidden');$('#pageView').classList.remove('hidden');document.body.classList.remove('releaseOpen');setActiveNav('');$('#pageView').innerHTML=`<section class="accountPage ${clean?'romProfilePage':''}">${clean?'':`<button class="ghost" onclick="${romAdminBackTarget(title)}">← ${romAdminBackTarget(title)==='goHome()'?'Главная':'Назад'}</button><h1>${title}</h1>`}${body}</section>`;window.scrollTo(0,0);if(clean)romEnterPage('#pageView .romProfilePage');romScheduleBackground()}
async function renderUserPage(u){
 try{await romLoadDecorations()}catch(e){console.warn('Украшения:',e.message)}
 accountPage('',`<div class="romProfileTop"><div class="romProfileAvatarWrap"><div class="romProfileAvatar">${romAvatarMarkup(u)}</div>${romAvatarDecorations.find(d=>String(d.id)===String(u.avatar_decoration))?`<img class="romProfileAvatarDecoration" src="${escapeAttr(romAvatarDecorations.find(d=>String(d.id)===String(u.avatar_decoration)).image)}" alt="Украшение аватара">`:''}</div><div class="romProfileIntro"><h1><span class="romProfileName">${escapeHtml(u.username)}</span>${u.is_artist?artistBadge(true):''}${u.is_verified?'<span class="verifiedMark" title="Подтверждённый автор">✓</span>':''}</h1>${u.bio?.trim()?`<p>${escapeHtml(u.bio.trim())}</p>`:''}</div></div>
 <div class="romProfileStats" id="romProfileStats"><div><span>Рецензии</span><strong>—</strong></div><div><span>Релизы</span><strong>—</strong></div><div><span>Оценки</span><strong>—</strong></div></div>
 <div class="romProfileGrid"><section class="romProfilePanel"><div class="romProfilePanelTitle"><h2>Написанные рецензии</h2></div><div id="romProfileReviews" class="romProfileReviews"><p class="mutedSmall">Загружаем рецензии…</p></div></section><aside class="romProfilePanel"><div class="romProfilePanelTitle"><h2>Распределение оценок</h2></div><div id="romProfileDistribution" class="romDistribution"><p class="mutedSmall">Загрузка…</p></div></aside></div>
 `,true);
 document.querySelector('.romProfilePage').style.setProperty('--page-glow','#8bff72');
 document.body.style.setProperty('--rom-grid-color','#8bff72');
 try{
  const d=await api(`/api/users/${Number(u.id)}/activity`);
  if(!document.getElementById('romProfileStats'))return;
  document.getElementById('romProfileStats').innerHTML=`<div><span>Рецензии</span><strong>${d.review_count}</strong></div><div><span>Релизы</span><strong>${d.release_count}</strong></div><div><span>Оценки</span><strong>${d.rating_count}</strong></div>`;
  document.getElementById('romProfileReviews').innerHTML=d.reviews.length?d.reviews.map(r=>`<button type="button" class="romProfileReviewItem" onclick="openAlbum(${Number(r.album_id)})"><span class="romProfileReviewCover">${r.cover_url?`<img src="${escapeAttr(r.cover_url)}" alt="">`:'♫'}</span><span class="romProfileReviewNames"><strong>${escapeHtml(r.album_title)}</strong><small>${escapeHtml(r.artist_name)}</small></span><span class="romProfileReviewTitle">"${escapeHtml(r.title||'Рецензия без заголовка')}"</span><strong class="romProfileReviewScore" style="color:${romRatingColor(Number(r.rating))}">${Number(r.rating).toFixed(0)}<small>/90</small></strong></button>`).join(''):'<p class="romProfileEmpty">Пока нет написанных рецензий.</p>';
  const max=Math.max(1,...d.distribution);
  document.getElementById('romProfileDistribution').innerHTML=[...d.distribution].map((count,i)=>({label:i===8?'81–90':`${i*10+1}–${i*10+10}`,count})).reverse().map(item=>`<div class="romDistributionRow"><span>${item.label}</span><small>${item.count}</small><div class="romDistributionTrack"><div style="width:${item.count/max*100}%"></div></div></div>`).join('');
 }catch(err){const el=document.getElementById('romProfileReviews');if(el)el.textContent='Не удалось загрузить рецензии: '+err.message}
}
function romReadNews(id){
 const n=(window.romNewsCache||[]).find(n=>Number(n.id)===Number(id));if(!n)return;
 accountPage('',`<article class="romNewsArticle"><button class="ghost" onclick="renderPage('news')">← Новости</button><time>${new Date(n.created_at).toLocaleDateString('ru-RU')}</time><h1>${escapeHtml(n.title)}</h1>${n.cover_url?`<img src="${escapeAttr(n.cover_url)}" alt="">`:''}<p class="romNewsSummary">${escapeHtml(n.summary)}</p><div class="romNewsText">${escapeHtml(n.body).replace(/\n/g,'<br>')}</div></article>`,true);
}
function romSettingsManagement(){return '';}
// The decoration catalog intentionally starts empty. A future catalog can add items here.
let romAvatarDecorations=[];
async function romLoadDecorations(){const d=await api('/api/decorations');romAvatarDecorations=d.decorations||[];return romAvatarDecorations;}
let romDecorationDraft=null;
async function romOpenAvatarDecorations(){
 try{await romLoadDecorations()}catch(e){return toast('Не удалось загрузить украшения: '+e.message)}
 if(!currentUser)return openAuth();
 document.querySelector('#romAvatarDecorModal')?.remove();
 romDecorationDraft=currentUser.avatar_decoration||null;
 if(romAvatarDecorations.find(d=>String(d.id)===String(romDecorationDraft))?.locked)romDecorationDraft=null;
 const root=document.createElement('div');root.id='romAvatarDecorModal';root.className='romDecorOverlay';
 root.innerHTML=`<div class="romDecorDialog" role="dialog" aria-modal="true" aria-labelledby="romDecorTitle"><div class="romDecorHeader"><h2 id="romDecorTitle">Сменить украшение аватара</h2><button type="button" class="romDecorClose" onclick="romCloseAvatarDecorations()" aria-label="Закрыть">×</button></div><div class="romDecorColumns"><div class="romDecorCatalog"><h3>Ваши украшения</h3><div class="romDecorChoices"><button type="button" class="romDecorChoice ${romDecorationDraft===null?'is-selected':''}" onclick="romChooseAvatarDecoration(null,this)"><span class="romDecorNone">⊘</span><small>Пусто</small></button>${romAvatarDecorations.map(item=>`<button type="button" class="romDecorChoice ${item.locked?'romDecorLocked':''} ${String(romDecorationDraft)===String(item.id)?'is-selected':''}" onclick="romChooseAvatarDecoration('${escapeAttr(item.id)}',this)">${item.locked?'<span class="romDecorMystery">?</span>':`<img src="${escapeAttr(item.image)}" alt="">`}<small>${escapeHtml(item.name)}</small>${item.locked?`<small>${item.review_count}/${item.reviews_required} рецензий</small>`:''}</button>`).join('')}</div>${romAvatarDecorations.length?'':'<p class="romDecorEmpty">Пока украшений нет. Здесь появятся доступные украшения.</p>'}</div><div class="romDecorPreviewColumn"><div class="romDecorPreview"><div class="romDecorAvatar">${romAvatarMarkup(currentUser,'Предпросмотр аватара')}</div><img class="romDecorPreviewOverlay hidden" alt=""></div><div class="romDecorDescription"><strong id="romDecorItemName">Без украшения</strong><p id="romDecorItemDescription">Аватар будет отображаться без дополнительных элементов.</p></div></div></div><div class="romDecorActions"><button type="button" class="button secondary" onclick="romCloseAvatarDecorations()">Отмена</button><button type="button" class="button" onclick="romSaveAvatarDecoration()">Сохранить</button></div></div>`;
 root.addEventListener('click',e=>{if(e.target===root)romCloseAvatarDecorations()});document.body.appendChild(root);
 if(romDecorationDraft)romChooseAvatarDecoration(romDecorationDraft,root.querySelector('.romDecorChoice.is-selected'));
}
function romChooseAvatarDecoration(id,button){
 const lockedItem=romAvatarDecorations.find(x=>String(x.id)===String(id));
 if(lockedItem?.locked){document.querySelector('#romDecorItemName').textContent='Секретное украшение';document.querySelector('#romDecorItemDescription').textContent=`Открывается после ${lockedItem.reviews_required} рецензий. Прогресс: ${lockedItem.review_count}/${lockedItem.reviews_required}.`;return;}
 romDecorationDraft=id;
 document.querySelectorAll('.romDecorChoice').forEach(el=>el.classList.toggle('is-selected',el===button));
 const item=romAvatarDecorations.find(x=>String(x.id)===String(id));
 document.querySelector('#romDecorItemName').textContent=item?.name||'Без украшения';
 document.querySelector('#romDecorItemDescription').textContent=item?.description||'Аватар будет отображаться без дополнительных элементов.';
 const overlay=document.querySelector('.romDecorPreviewOverlay');if(item){overlay.src=item.image;overlay.classList.remove('hidden')}else{overlay.removeAttribute('src');overlay.classList.add('hidden')}
}
function romCloseAvatarDecorations(){document.querySelector('#romAvatarDecorModal')?.remove();}
async function romSaveAvatarDecoration(){
 const button=document.querySelector('.romDecorActions .button:not(.secondary)');if(button)button.disabled=true;
 try{const d=await api('/api/profile/decoration',{method:'PATCH',body:JSON.stringify({decoration:romDecorationDraft})});currentUser=d.user;romCloseAvatarDecorations();toast('Украшение аватара сохранено!');}
 catch(err){toast(err.message)}finally{if(button)button.disabled=false}
}

let romAvatarDraftUrl=null,romAvatarDraftColor='#555555',romAvatarDraftFile=null;
function romOpenAvatarSettings(){
 if(!currentUser)return openAuth();
 document.querySelector('#romAvatarSettingsModal')?.remove();
 romAvatarDraftUrl=currentUser.avatar_url||'';romAvatarDraftColor=currentUser.avatar_bg_color||'#555555';romAvatarDraftFile=null;
 const root=document.createElement('div');root.id='romAvatarSettingsModal';root.className='romDecorOverlay';
 root.innerHTML=`<div class="romDecorDialog romAvatarEditor" role="dialog" aria-modal="true"><div class="romDecorHeader"><h2>Настроить аватар</h2><button type="button" class="romDecorClose" onclick="romCloseAvatarSettings()">×</button></div><div class="romAvatarEditorPreview"><div class="romAvatarEditorCircle" id="romAvatarEditorCircle"></div></div><label class="romAvatarEditorUpload">Загрузить аватар · PNG/JPG до 2 МБ<input type="file" id="romAvatarEditorFile" accept="image/png,image/jpeg,.png,.jpg,.jpeg" onchange="romPreviewAvatarFile(this)"></label><p class="mutedSmall">Фон применяется к стандартному аватару. Серые оттенки — до #A0A0A0, цветные — без ограничений.</p><div class="romAvatarColorRow"><label for="romAvatarEditorColor">Цвет фона</label><input type="color" id="romAvatarEditorColor" value="${escapeAttr(romAvatarDraftColor)}" oninput="romUpdateAvatarColor(this.value)"><span id="romAvatarEditorHex"></span></div><div class="romDecorActions"><button type="button" class="button secondary" onclick="romRemoveAvatar()">Удалить аватар</button><button type="button" class="button secondary" onclick="romCloseAvatarSettings()">Отмена</button><button type="button" class="button" id="romAvatarEditorSave" onclick="romSaveAvatarSettings()">Сохранить</button></div></div>`;
 root.addEventListener('click',e=>{if(e.target===root)romCloseAvatarSettings()});document.body.appendChild(root);romRefreshAvatarPreview();
}
function romAvatarColorAllowed(hex){if(!/^#[0-9a-f]{6}$/i.test(hex))return false;const c=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));return (Math.max(...c)-Math.min(...c)>4)||Math.max(...c)<=160;}
function romUpdateAvatarColor(hex){if(!romAvatarColorAllowed(hex)){toast('Серые оттенки не светлее #A0A0A0. Цветные разрешены.');document.querySelector('#romAvatarEditorColor').value=romAvatarDraftColor;return;}romAvatarDraftColor=hex;romRefreshAvatarPreview();}
function romRefreshAvatarPreview(){const el=document.querySelector('#romAvatarEditorCircle');if(!el)return;el.innerHTML=romAvatarDraftUrl?`<img src="${escapeAttr(romAvatarDraftUrl)}" alt="Предпросмотр">`:`<img class="romDefaultAvatarImage" src="/avatar-default.png" alt="Стандартный аватар" style="background-color:${romAvatarDraftColor}">`;document.querySelector('#romAvatarEditorHex').textContent=romAvatarDraftColor;}
function romPreviewAvatarFile(input){const file=input.files?.[0];if(!file)return;if(!['image/png','image/jpeg'].includes(file.type)||file.size>2*1024*1024){toast('Нужен PNG/JPG до 2 МБ.');input.value='';return;}romAvatarDraftFile=file;if(romAvatarDraftUrl.startsWith('blob:'))URL.revokeObjectURL(romAvatarDraftUrl);romAvatarDraftUrl=URL.createObjectURL(file);romRefreshAvatarPreview();}
function romRemoveAvatar(){if(romAvatarDraftUrl.startsWith('blob:'))URL.revokeObjectURL(romAvatarDraftUrl);romAvatarDraftFile=null;romAvatarDraftUrl='';const input=document.querySelector('#romAvatarEditorFile');if(input)input.value='';romRefreshAvatarPreview();}
function romCloseAvatarSettings(){if(romAvatarDraftUrl?.startsWith('blob:'))URL.revokeObjectURL(romAvatarDraftUrl);document.querySelector('#romAvatarSettingsModal')?.remove();}
async function romSaveAvatarSettings(){const btn=document.querySelector('#romAvatarEditorSave');if(btn)btn.disabled=true;try{let url=romAvatarDraftUrl;if(romAvatarDraftFile)url=await uploadRomFile(romAvatarDraftFile,'avatar',btn);const d=await api('/api/profile/avatar',{method:'PATCH',body:JSON.stringify({avatar_url:url,avatar_bg_color:romAvatarDraftColor})});currentUser=d.user;romCloseAvatarSettings();renderAuthArea();renderAccountSettings();toast('Аватар сохранён!');}catch(e){toast(e.message)}finally{if(btn)btn.disabled=false;}}

function renderAccountSettings(){accountPage('Настройки',`<div class="settingsCard"><h2>Профиль</h2><form id="settingsForm" class="form"><div class="romAvatarSettingsRow"><div class="romAvatarSettingsPreview">${romAvatarMarkup(currentUser,'Текущий аватар')}</div><div class="romAvatarSettingsMeta"><div class="romAvatarActionButtons"><button type="button" class="button romAvatarConfigureButton" onclick="romOpenAvatarSettings()">Настроить аватар</button><button type="button" class="button secondary romDecorateAvatar" onclick="romOpenAvatarDecorations()">Украсить аватар</button></div><div class="romPrivateId"><span>Личный ID:</span><strong>${currentUser.public_id||'—'}</strong><button type="button" class="button secondary" onclick="navigator.clipboard?.writeText(String(currentUser.public_id)).then(()=>toast('ID скопирован')).catch(()=>toast('Не удалось скопировать'))">Копировать</button></div></div></div><label>О себе<textarea name="bio" rows="4" maxlength="500">${escapeHtml(currentUser.bio||'')}</textarea></label><button class="button">Сохранить</button></form><hr><h2>Электронная почта</h2><p>${escapeHtml(currentUser.email)}</p><p class="${currentUser.email_verified?'romEmailVerified':''}">${currentUser.email_verified?'✓ Почта подтверждена':'Подтверди почту, чтобы писать текстовые рецензии.'}</p>${currentUser.email_verified?'':`<form class="form codeVerifyForm" onsubmit="verifyEmailCode(event)"><label>Код из письма<input name="code" inputmode="numeric" pattern="[0-9]{6}" minlength="6" maxlength="6" autocomplete="one-time-code" placeholder="000000" required></label><button class="button" type="submit">Подтвердить почту</button></form>`}${currentUser.email_verified?'':'<button class="button verifyButton" id="resendEmail">Отправить код повторно</button><p class="verifyHelp">Введи шестизначный код из письма. Проверь папку «Спам».</p>'}</div><section class="settingsCard romRenameSection"><h2>Смена никнейма</h2><p>Запрос будет на проверке. Ник изменится во всех рецензиях и профиле.</p><form id="romUsernameRequestForm" class="form"><label>Желаемый ник<input name="username" minlength="3" maxlength="24" autocomplete="off" required placeholder="Новый ник"></label><button class="button" type="submit">Отправить запрос</button></form><div id="romUsernameRequestHistory" class="mutedSmall">Загрузка…</div></section>${romSettingsManagement()}`);document.querySelector('.accountPage')?.classList.add('romSettingsRefresh');$('#settingsForm').addEventListener('submit',async e=>{e.preventDefault();try{const formData=new FormData(e.target);
const d=await api('/api/profile',{method:'PATCH',body:JSON.stringify({bio:String(formData.get('bio')||''),avatar_url:currentUser.avatar_url||'',background_color:currentUser.background_color||'#8bff72'})});currentUser=d.user;renderAuthArea();toast('Сохранено');renderAccountSettings()}catch(err){toast(err.message)}});$('#resendEmail')?.addEventListener('click',e=>resendVerification(e.currentTarget));
 document.querySelector('#romUsernameRequestForm')?.addEventListener('submit',romSendUsernameRequest);
 romLoadUsernameRequests();}
async function romLoadUsernameRequests(){
 const el=document.querySelector('#romUsernameRequestHistory');if(!el)return;
 try{const d=await api('/api/username-request');if(!document.contains(el))return;
 el.innerHTML=d.requests.length?d.requests.map(r=>`<p>${escapeHtml(r.requested_username)} · ${r.status==='pending'?'На рассмотрении':r.status==='approved'?'Одобрено':'Отклонено'}</p>`).join(''):'<p>Заявок пока нет.</p>';
 }catch(e){el.textContent=e.message}
}
async function romSendUsernameRequest(event){
 event.preventDefault();const form=event.currentTarget,btn=form.querySelector('[type="submit"]');btn.disabled=true;
 try{await api('/api/username-request',{method:'POST',body:JSON.stringify({username:new FormData(form).get('username')})});toast('Запрос отправлен администратору');form.reset();romLoadUsernameRequests()}
 catch(e){toast(e.message)}finally{btn.disabled=false}
}
async function verifyEmailCode(event){event.preventDefault();const form=event.currentTarget;const btn=form.querySelector('button');btn.disabled=true;try{await api('/api/verify-code',{method:'POST',body:JSON.stringify({code:new FormData(form).get('code')})});await loadMe();toast('Почта подтверждена!');renderAccountSettings()}catch(err){toast(err.message)}finally{btn.disabled=false}}
async function resendVerification(button){if(!currentUser)return openAuth();if(button){button.disabled=true;button.textContent='Отправляем…'}try{await api('/api/resend-verification',{method:'POST'});toast('Код отправлен! Проверь входящие и спам.');if(button)button.textContent='Код отправлен'}catch(err){toast(err.message);if(button){button.disabled=false;button.textContent='Повторить отправку кода'}}}
// Client-side direct upload to Vercel Blob: files never pass through the Vercel function body.
async function uploadRomFile(file,kind,button){
 if(!file)return '';
 const image=kind==='cover'||kind==='avatar'||kind==='decoration',limit=(kind==='avatar'?2:image?4:40)*1024*1024;
 const ext=(file.name.split('.').pop()||'').toLowerCase();
 if(!((kind==='decoration'&&ext==='png')||(image&&kind!=='decoration'&&['png','jpg','jpeg'].includes(ext))||(!image&&['mp3','flac','wav'].includes(ext))))throw Error(image?'Обложка: только PNG или JPG.':'Аудио: только MP3, FLAC или WAV.');
 if(file.size>limit)throw Error(`Файл превышает ${kind==='avatar'?2:image?4:40} МБ.`);
 const allowed=kind==='decoration'?['image/png']:image?['image/png','image/jpeg']:['audio/mpeg','audio/mp3','audio/flac','audio/x-flac','audio/wav','audio/wave','audio/x-wav'];
 if(file.type&&!allowed.includes(file.type))throw Error('Некорректный формат файла.');
 if(!window.romBlobUpload)throw Error('Модуль загрузки не подключён. Обнови страницу.');
 const name=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100);
 const original=button?.textContent;
 try{
  const blob=await window.romBlobUpload(`${kind==='decoration'?'decorations':kind==='avatar'?'avatars':image?'covers':'audio'}/${name}`,file,{
   access:'public',handleUploadUrl:'/api/blob-upload',multipart:false,
   onUploadProgress:({percentage})=>{if(button)button.textContent=percentage>=100?'Ожидание подтверждения сервера…':`Загрузка ${Math.min(99,Math.round(percentage))}%…`}
  });
  if(!blob?.url||!/^https:\/\//.test(blob.url))throw Error('Сервер не подтвердил загрузку файла.');
  return blob.url;
 }catch(err){
  if(/failed to fetch|networkerror|cors|load failed/i.test(String(err?.message||err))){
   throw Error('Запрос к Blob заблокирован. Проверь BLOB_READ_WRITE_TOKEN в Vercel → Storage и подключение Blob Store к проекту. Подробности — в Console/Network.');
  }
  throw err;
 }finally{if(button)button.textContent=original;}
}
function setReleaseToday(button){
 const root=button.closest('.romDateEditor');if(!root)return;
 const now=new Date();
 root.querySelector('.romDateDay').value=String(now.getDate()).padStart(2,'0');
 root.querySelector('.romDateMonth').value=String(now.getMonth()+1).padStart(2,'0');
 root.querySelector('.romDateYear').value=String(now.getFullYear());
 romSyncReleaseDate(root);
}

function coverFilePreview(input,target){const f=input.files?.[0],img=document.querySelector(target);if(!img)return;if(!f){img.classList.add('hidden');return}if(f.size>4*1024*1024){toast('Обложка должна быть до 4 МБ');input.value='';return}img.src=URL.createObjectURL(f);img.classList.remove('hidden')}

// External release platforms: allow only the platform's own HTTPS domains.
const romPlatformMeta={telegram:['Telegram','TG'],soundcloud:['SoundCloud','SC'],vk:['ВКонтакте','VK'],spotify:['Spotify','SP'],youtube:['YouTube','YT']};
function romPlatformFields(links={}){return `<div class="romPlatformFields"><h3>Ссылки на площадки</h3><p class="mutedSmall">Заполняй только нужные площадки. Пустые кнопки не появятся на релизе.</p>${Object.entries(romPlatformMeta).map(([key,[name]])=>`<label>${name}<input name="platform_${key}" type="url" inputmode="url" maxlength="1000" placeholder="https://" value="${escapeAttr(links?.[key]||'')}"></label>`).join('')}</div>`}
function romPlatformLinksFromForm(form){return Object.fromEntries(Object.keys(romPlatformMeta).map(key=>[key,form.elements[`platform_${key}`]?.value.trim()||'']).filter(([,v])=>v))}
function romPlatformButtons(links){if(!links||typeof links!=='object')return '';return Object.entries(romPlatformMeta).filter(([key])=>typeof links[key]==='string'&&links[key]).map(([key,[name,abbr]])=>`<a class="romPlatformButton romPlatform-${key}" href="${escapeAttr(links[key])}" target="_blank" rel="noopener noreferrer" aria-label="Слушать в ${escapeAttr(name)}" title="${escapeAttr(name)}"><img src="/icons/${key}.png" alt="" loading="lazy"></a>`).join('')}

const AUDIO_ACCEPT='.mp3,.flac,.wav,audio/mpeg,audio/flac,audio/wav,audio/x-wav';
function releaseFormHtml(submission=false){return `<label>Исполнитель<input name="artist_name" maxlength="120" required placeholder="Имя исполнителя" value="${submission?escapeAttr(currentUser.username):''}"></label><label>Featuring (необязательно)<input name="featuring" maxlength="250" placeholder="Например: Artist A, Artist B"></label><label>Продюсер (необязательно)<input name="producer" maxlength="150" placeholder="Ник продюсера · prod. by"></label><label>Название ${submission?'трека':'релиза'}<input name="title" maxlength="${submission?150:200}" required placeholder="Название"></label><label>Обложка · PNG/JPG до 4 МБ<input type="file" name="cover_file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" onchange="coverFilePreview(this,'#uploadCoverPreview')"></label>${submission?`<label>Аудио · MP3/FLAC/WAV до 40 МБ<input type="file" name="audio_file" accept="${AUDIO_ACCEPT}" required></label>`:''}`}
const romTrackUploads=new WeakMap();
function romTrackName(file){return file.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim().slice(0,200)}
function releaseTrackRow(i){return `<div class="releaseTrackRow" data-track-row draggable="false"><div class="romCompactTrack"><span class="romDragHandle" draggable="true" title="Перетащить трек" aria-label="Перетащить трек">⠿</span><strong class="trackRowNumber">${i}</strong><div class="romCompactMain"><input name="track_title" maxlength="200" required placeholder="Название трека" aria-label="Название трека"><div class="romTrackProgress" aria-live="polite">Выберите аудиофайл</div></div><span class="romTrackFilename" title="Имя файла">Нет файла</span><button class="romTrackDetailsButton" type="button" onclick="romToggleTrackDetails(this)" title="Featuring и файл" aria-label="Параметры трека">✎</button><button class="trackRemove" type="button" onclick="removeReleaseTrack(this)" aria-label="Удалить трек">✕</button></div><div class="romTrackDetails hidden"><label>Featuring (необязательно)<input name="track_featuring" maxlength="250" placeholder="Приглашённый исполнитель"></label><label>Аудиофайл · MP3, FLAC или WAV до 40 МБ<input type="file" name="track_audio" accept="${AUDIO_ACCEPT}" onchange="romTrackFileChanged(this)"></label><button type="button" class="romTrackRetry hidden" onclick="romRetryTrack(this)">Повторить загрузку</button></div></div>`}
function romToggleTrackDetails(button){button.closest('[data-track-row]').querySelector('.romTrackDetails').classList.toggle('hidden')}
let romDraggedTrack=null;
function romSetupTrackSorting(){const container=document.querySelector('#releaseTracks');if(!container||container.dataset.sortReady)return;container.dataset.sortReady='1';container.addEventListener('dragstart',e=>{const handle=e.target.closest('.romDragHandle');if(!handle)return;romDraggedTrack=handle.closest('[data-track-row]');romDraggedTrack.classList.add('romDragging');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','track');});container.addEventListener('dragover',e=>{if(!romDraggedTrack)return;e.preventDefault();const target=e.target.closest('[data-track-row]');if(!target||target===romDraggedTrack)return;const rect=target.getBoundingClientRect();container.insertBefore(romDraggedTrack,e.clientY<rect.top+rect.height/2?target:target.nextSibling);});container.addEventListener('drop',e=>{if(romDraggedTrack){e.preventDefault();romDraggedTrack.classList.remove('romDragging');romDraggedTrack=null;updateReleaseTracks()}});container.addEventListener('dragend',()=>{romDraggedTrack?.classList.remove('romDragging');romDraggedTrack=null;updateReleaseTracks()});}
function romTrackUploadStatus(row,text,error=false){const el=row.querySelector('.romTrackProgress');if(el){el.textContent=text;el.classList.toggle('romTrackError',error);row.classList.toggle('romUploadError',error);row.classList.toggle('romUploadDone',text.includes('✓'))}row.querySelector('.romTrackRetry')?.classList.toggle('hidden',!error)}
// One audio upload at a time. The next job is selected in current visual track order.
let romAudioWorkerRunning=false;
async function romProcessAudioQueue(){
 if(romAudioWorkerRunning)return;
 romAudioWorkerRunning=true;
 try{
  while(true){
   const rows=[...document.querySelectorAll('#releaseTracks [data-track-row]')];
   const row=rows.find(r=>romTrackUploads.get(r)?.status==='queued');
   if(!row)break;
   const state=romTrackUploads.get(row);
   state.status='uploading';
   romTrackUploadStatus(row,'Подготовка загрузки…');
   const progress={get textContent(){return ''},set textContent(v){if(romTrackUploads.get(row)===state)romTrackUploadStatus(row,v)}};
   try{
    const url=await uploadRomFile(state.file,'audio',progress);
    if(romTrackUploads.get(row)!==state || !row.isConnected){state.resolve(null);continue;}
    state.url=url;state.status='done';
    if(romTrackUploads.get(row)===state)romTrackUploadStatus(row,'✓ Файл загружен — готов к публикации');
    state.resolve(url);
   }catch(err){
    if(romTrackUploads.get(row)!==state || !row.isConnected){state.resolve(null);continue;}
    state.status='error';state.error=err;
    if(romTrackUploads.get(row)===state){romTrackUploadStatus(row,'Ошибка: '+err.message,true);row.querySelector('.romTrackDetails')?.classList.remove('hidden')}
    state.resolve(null);
    // Other tracks remain queued; continue processing them independently.

    continue;
   }
  }
 }finally{romAudioWorkerRunning=false;}
}
function romStartTrackUpload(row,file){
 if(!file)return;
 const previous=romTrackUploads.get(row);
 if(previous && previous.status!=='done')previous.resolve(null);
 const state={file,url:'',status:'queued',promise:null,resolve:null};
 state.promise=new Promise(resolve=>{state.resolve=resolve});
 romTrackUploads.set(row,state);
 romTrackUploadStatus(row,'В очереди…');
 // Start after the batch has been inserted, preserving top-to-bottom order.
 queueMicrotask(romProcessAudioQueue);
}
function romTrackFileChanged(input){const row=input.closest('[data-track-row]'),file=input.files?.[0];if(!row)return;if(!file){const old=romTrackUploads.get(row);old?.resolve(null);romTrackUploads.delete(row);romTrackUploadStatus(row,'Выберите аудиофайл');queueMicrotask(romProcessAudioQueue);return}if(!row.querySelector('[name="track_title"]').value.trim())row.querySelector('[name="track_title"]').value=romTrackName(file);row.querySelector('.romTrackFilename').textContent=file.name;romStartTrackUpload(row,file)}
function romRetryTrack(button){const row=button.closest('[data-track-row]'),file=row?.querySelector('[name="track_audio"]')?.files?.[0];if(file)romStartTrackUpload(row,file)}
function romAddMultipleTracks(input){const form=document.querySelector('#addReleaseForm');if(!form)return;const files=[...input.files];input.value='';if(!files.length)return;const kind=form.elements.release_type.value,max=30;const rows=[...form.querySelectorAll('[data-track-row]')];let empty=rows.find(r=>!r.querySelector('[name="track_audio"]').files.length&&!romTrackUploads.has(r));let count=rows.length-(empty?1:0);for(const file of files){if(count>=max){toast(`Добавлено максимум ${max} треков для выбранного типа релиза.`);break}let row;if(empty){row=empty;empty=null}else{form.querySelector('#releaseTracks').insertAdjacentHTML('beforeend',releaseTrackRow(count+1));row=form.querySelector('#releaseTracks').lastElementChild}const dt=new DataTransfer();dt.items.add(file);const audio=row.querySelector('[name="track_audio"]');audio.files=dt.files;romTrackFileChanged(audio);count++}updateReleaseTracks()}
function updateReleaseTracks(){romSetupTrackSorting();const form=document.querySelector('#addReleaseForm');if(!form)return;const rows=[...form.querySelectorAll('[data-track-row]')],select=form.elements.release_type,kind=select.value;rows.forEach((row,i)=>{row.querySelector('.trackRowNumber').textContent=String(i+1);row.querySelector('.trackRemove').disabled=false});const effective=kind==='single'&&rows.length===2?'multi_single':kind;const hint=form.querySelector('#releaseTypeHint');hint.textContent=kind==='single'&&rows.length===2?'Два трека — релиз автоматически станет мульти-синглом.':kind==='single'?'Сингл — один трек. Добавь второй для мульти-сингла.':kind==='ep'?'EP — добавляй композиции кнопкой ниже.':'Альбом — добавляй композиции кнопкой ниже.';form.querySelector('#releaseTypeEffective').textContent=effective==='multi_single'?'Мульти-сингл':kind==='single'?'Сингл':kind==='ep'?'EP':'Альбом';form.querySelector('#addTrackButton').disabled=rows.length>=30}
function addReleaseTrack(){const form=document.querySelector('#addReleaseForm');if(!form)return;const picker=form.querySelector('.romBatchTracks input[type=file]');if(picker){picker.click();return}toast('Не найдено поле выбора файлов. Обнови страницу.')}
function removeReleaseTrack(btn){
 const form=document.querySelector('#addReleaseForm');if(!form)return;
 const row=btn.closest('[data-track-row]');if(!row)return;
 const state=romTrackUploads.get(row);
 if(state){state.resolve(null);romTrackUploads.delete(row)}
 if(form.querySelectorAll('[data-track-row]').length>1){row.remove()}
 else{
  row.querySelector('[name=track_title]').value='';
  row.querySelector('[name=track_featuring]').value='';
  row.querySelector('[name=track_audio]').value='';
  row.querySelector('.romTrackFilename').textContent='Нет файла';
  row.querySelector('.romTrackDetails')?.classList.add('hidden');
  romTrackUploadStatus(row,'Выберите аудиофайл');
 }
 updateReleaseTracks();queueMicrotask(romProcessAudioQueue);
}
function changeReleaseType(){const form=document.querySelector('#addReleaseForm');if(!form)return;const kind=form.elements.release_type.value;const rows=form.querySelectorAll('[data-track-row]');if(kind==='single'&&rows.length>2){if(!confirm('Для сингла допускается максимум 2 трека. Удалить остальные треки из формы?')){form.elements.release_type.value=form.dataset.previousType||'album';return}Array.from(rows).slice(2).forEach(r=>{romTrackUploads.get(r)?.resolve(null);romTrackUploads.delete(r);r.remove()})}form.dataset.previousType=kind;updateReleaseTracks()}
async function submitRomUpload(e,endpoint){e.preventDefault();const form=e.currentTarget,btn=form.querySelector('button[type=submit]');btn.disabled=true;try{
 romSyncReleaseDate(form.querySelector('.romDateEditor'));const data=Object.fromEntries(new FormData(form));data.platform_links=romPlatformLinksFromForm(form);const cover=form.elements.cover_file.files[0];
 if(endpoint==='/api/albums'||endpoint==='/api/submissions'){
  const rows=[...form.querySelectorAll('[data-track-row]')];if(!rows.length||rows.length>30)throw Error('Добавь от 1 до 30 треков.');
  const kind=form.elements.release_type.value;if(kind==='single'&&rows.length>2)throw Error('У сингла максимум два трека.');
  const tracks=[];for(let i=0;i<rows.length;i++){const row=rows[i],file=row.querySelector('[name="track_audio"]').files[0];if(!file)throw Error(`Загрузи аудио для трека ${i+1}`);tracks.push({title:row.querySelector('[name="track_title"]').value.trim(),featuring:row.querySelector('[name="track_featuring"]').value.trim(),file,row})}
  data.cover_url=cover?await uploadRomFile(cover,'cover',btn):'';
  data.tracks=[];for(let i=0;i<tracks.length;i++){const t=tracks[i],state=romTrackUploads.get(t.row);if(!state||state.file!==t.file)romStartTrackUpload(t.row,t.file)}
  btn.textContent='Ожидание загрузки аудио…';romProcessAudioQueue();await Promise.all(tracks.map(t=>romTrackUploads.get(t.row).promise));
  for(const t of tracks){const state=romTrackUploads.get(t.row);if(!state||state.status!=='done'||!state.url)throw Error(`Не удалось загрузить «${t.title}». Нажми «Повторить загрузку» возле трека и попробуй снова.`);data.tracks.push({title:t.title,featuring:t.featuring,audio_url:state.url})}
  data.release_type=kind==='single'&&tracks.length===2?'multi_single':kind;
  delete data.cover_file;delete data.track_title;delete data.track_featuring;delete data.track_audio;
 }
 const r=await api(endpoint,{method:'POST',body:JSON.stringify(data)});toast(endpoint==='/api/albums'?'Релиз опубликован!':'Релиз отправлен на рассмотрение!');if(endpoint==='/api/albums'){await loadAlbums();openAlbum(r.id)}else await showSubmissions();
 }catch(err){toast(err.message);alert(err.message)}finally{btn.disabled=false;btn.textContent=endpoint==='/api/albums'?'Опубликовать':'Отправить на рассмотрение →'}
}
async function showAddRelease(){
 if(!currentUser?.is_verified&&!currentUser?.is_admin)return toast('Нужна галочка подтверждённого автора');
 accountPage('Добавить релиз',`<p class="studioLead">Заполни данные релиза и добавь треки, как в кабинете музыкального дистрибьютора.</p><div class="studioGrid"><form id="addReleaseForm" class="settingsCard form studioForm">${releaseFormHtml(false)}<label>Тип релиза<select name="release_type" onchange="changeReleaseType()"><option value="single">Сингл</option><option value="ep">EP</option><option value="album">Альбом</option></select></label><div class="releaseTypeInfo"><span id="releaseTypeEffective">Сингл</span><p id="releaseTypeHint"></p></div>${romReleaseDateFields()}${romRgbControls()}${romPlatformFields()}<label>Комментарий автора (необязательно)<textarea name="author_comment" maxlength="1500" rows="3" placeholder="Несколько слов автора о релизе"></textarea></label><div class="releaseTracksTitle"><h3>Треклист</h3><span>До 40 МБ на трек</span></div><label class="romBatchTracks">Выбрать сразу несколько треков<input type="file" accept="${AUDIO_ACCEPT}" multiple onchange="romAddMultipleTracks(this)"><small>Загрузка начнётся сразу. Пока файлы загружаются, можно изменить названия и feat.</small></label><div id="releaseTracks">${releaseTrackRow(1)}</div><button class="addTrackButton" id="addTrackButton" type="button" onclick="addReleaseTrack()">＋ Добавить трек</button><button class="button" type="submit">Опубликовать</button></form><div class="previewPanel"><p class="eyebrow">ПРЕДПРОСМОТР ОБЛОЖКИ</p><img id="uploadCoverPreview" class="previewImage hidden" alt="Обложка"><div class="previewPlaceholder">♫</div><p class="mutedSmall">PNG/JPG · до 4 МБ. Аудио MP3/FLAC/WAV · до 40 МБ на трек.</p></div></div>`);
 updateReleaseTracks();$('#addReleaseForm').addEventListener('submit',e=>submitRomUpload(e,'/api/albums'));
}


function imagePreview(input,target){const img=document.querySelector(target);if(!img)return;const url=input.value.trim();if(/^https:\/\/[^\s]+$/i.test(url)){img.src=url;img.classList.remove('hidden')}else{img.removeAttribute('src');img.classList.add('hidden')}}
function showTrackSubmission(){
 if(!currentUser)return openAuth();if(!currentUser.is_artist)return toast('Загрузка доступна только артистам с зелёной ноткой.');
 accountPage('Отправить релиз',`<p class="studioLead">Заполни данные релиза и загрузи треки. После отправки заявка появится у модератора ROM — автоматической публикации нет.</p><div class="studioGrid"><form id="addReleaseForm" class="settingsCard form studioForm">${releaseFormHtml(false)}<label>Тип релиза<select name="release_type" onchange="changeReleaseType()"><option value="single">Сингл</option><option value="ep">EP</option><option value="album">Альбом</option></select></label><div class="releaseTypeInfo"><span id="releaseTypeEffective">Сингл</span><p id="releaseTypeHint"></p></div>${romReleaseDateFields()}${romRgbControls()}${romPlatformFields()}<label>Комментарий автора (необязательно)<textarea name="author_comment" maxlength="1500" rows="3" placeholder="Несколько слов автора о релизе"></textarea></label><div class="releaseTracksTitle"><h3>Треклист</h3><span>До 40 МБ на трек</span></div><label class="romBatchTracks">Выбрать сразу несколько треков<input type="file" accept="${AUDIO_ACCEPT}" multiple onchange="romAddMultipleTracks(this)"><small>Загрузка начнётся сразу. Пока файлы загружаются, можно изменить названия и feat.</small></label><div id="releaseTracks">${releaseTrackRow(1)}</div><button class="addTrackButton" id="addTrackButton" type="button" onclick="addReleaseTrack()">＋ Добавить трек</button><button class="button" type="submit">Отправить на рассмотрение</button></form><div class="previewPanel"><p class="eyebrow">ПРЕДПРОСМОТР ОБЛОЖКИ</p><img id="uploadCoverPreview" class="previewImage hidden" alt="Обложка"><div class="previewPlaceholder">♫</div><p class="mutedSmall">Обложка PNG/JPG до 4 МБ. MP3/FLAC/WAV до 40 МБ на трек. Релиз проверяется администрацией.</p></div></div>`);
 updateReleaseTracks();$('#addReleaseForm').addEventListener('submit',e=>submitRomUpload(e,'/api/submissions'));
}

async function showSubmissions(){if(!currentUser)return openAuth();accountPage(currentUser.is_admin?'Модерация треков':'Мои заявки','<div class="empty">Загружаем заявки…</div>');try{const {submissions}=await api('/api/submissions');accountPage(currentUser.is_admin?'Модерация треков':'Мои заявки',`<div class="studioList">${submissions.length?submissions.map(t=>`<article class="submissionCard"><div class="submissionThumb">${t.cover_url?`<img src="${escapeAttr(t.cover_url)}" alt="" loading="lazy" onerror="this.style.display='none'">`:'♫'}</div><div class="submissionInfo"><div class="submissionMeta">${escapeHtml(t.artist_name)} ${t.featuring?`feat. ${escapeHtml(t.featuring)}`:""} ${t.producer?`prod. by ${escapeHtml(t.producer)}`:""} · ${escapeHtml(t.username)}</div><h3>${escapeHtml(t.title)}</h3><p>${escapeHtml(t.description||'Без описания')}</p><p class="mutedSmall">${escapeHtml(({single:'Сингл',multi_single:'Мульти-сингл',ep:'EP',album:'Альбом'})[t.release_type]||'Сингл')} · ${escapeHtml(romReleaseDate(t.release_date))}</p><div class="romSubmissionTracks">${(Array.isArray(t.tracks_json)&&t.tracks_json.length?t.tracks_json:[{title:t.title,audio_url:t.audio_url}]).map((track,i)=>`<div><span>${i+1}. ${escapeHtml(track.title)} ${track.featuring?`· feat. ${escapeHtml(track.featuring)}`:''}</span><a href="${escapeAttr(track.audio_url)}" target="_blank" rel="noopener noreferrer">Аудио ↗</a></div>`).join('')}</div></div><div class="submissionActions"><span class="submissionStatus ${escapeAttr(t.status)}">${{pending:'На рассмотрении',approved:'Одобрено',rejected:'Отклонено'}[t.status]||escapeHtml(t.status)}</span>${currentUser.is_admin&&!t.published_album_id&&t.status!=='rejected'?`<button class="button" onclick="moderateTrack(${Number(t.id)},'approved')">${t.status==='approved'?'Опубликовать':'Одобрить и опубликовать'}</button>${t.status==='pending'?`<button class="button secondary" onclick="moderateTrack(${Number(t.id)},'rejected')">Отклонить</button>`:''}`:''}${t.published_album_id?`<button class="button secondary" onclick="openAlbum(${Number(t.published_album_id)})">Открыть релиз</button>`:''}</div></article>`).join(''):'<div class="emptyState"><h2>Пока нет заявок</h2><p>Здесь появятся отправленные треки.</p></div>'}</div>`)}catch(e){toast(e.message)}}
async function moderateTrack(id,status){
 if(!confirm(status==='approved'?'Опубликовать этот релиз на сайте ROM?':'Отклонить заявку?'))return;
 try{const d=await api(`/api/submissions/${id}`,{method:'PATCH',body:JSON.stringify({status})});toast(status==='approved'?'Релиз опубликован!':'Заявка отклонена');refreshPendingBadge();if(status==='approved')await loadAlbums();showSubmissions()}
 catch(e){toast(e.message)}
}
async function showAdminAlbums(){
 if(!currentUser?.is_admin)return toast('Только администратор');
 accountPage('Релизы · управление','<div class="settingsCard"><h2>Все релизы</h2><p class="mutedSmall">Три точки открывают действия над релизом.</p><div id="romAdminAlbums">Загрузка…</div></div>');
 try{const {albums}=await api('/api/admin/albums');document.querySelector('#romAdminAlbums').innerHTML=albums.map(a=>`<div class="romAdminAlbumItem romAdminAlbumRow">${a.cover_url?`<img src="${escapeAttr(a.cover_url)}" alt="">`:'<span class="romAlbumEmpty">♫</span>'}<span class="romAdminAlbumInfo"><strong>${escapeHtml(a.title)}</strong><small>${escapeHtml(a.artist_name)}</small></span><details class="romAlbumMore"><summary aria-label="Действия с релизом ${escapeAttr(a.title)}" title="Действия">⋮</summary><div class="romAlbumActions"><button type="button" onclick="this.closest('details').open=false;editAdminAlbum(${Number(a.id)})">Изменить</button><button type="button" class="danger" onclick="this.closest('details').open=false;romDeleteAlbum(${Number(a.id)})">Удалить</button></div></details></div>`).join('')||'<p>Релизов пока нет.</p>'}catch(e){toast(e.message)}
}
async function romDeleteAlbum(id){
 if(!currentUser?.is_admin)return;
 if(!confirm('Удалить релиз навсегда? Его оценки, рецензии и треклист тоже будут удалены. Отменить это действие нельзя.'))return;
 try{await api(`/api/admin/albums/${id}`,{method:'DELETE'});toast('Релиз удалён');await loadAlbums();await showAdminAlbums()}catch(e){toast(e.message)}
}
async function editAdminAlbum(id){
 if(!currentUser?.is_admin)return;
 try{
 const {album:a,tracks}=await api(`/api/albums/${id}`);
 accountPage('Изменить релиз',`<div class="studioGrid"><form id="romEditAlbumForm" class="settingsCard form studioForm"><label>Исполнитель<input name="artist_name" maxlength="120" required value="${escapeAttr(a.artist_name)}"></label><label>Название<input name="title" maxlength="200" required value="${escapeAttr(a.title)}"></label><label>Featuring<input name="featuring" maxlength="250" value="${escapeAttr(a.featuring||'')}"></label><label>Продюсер (необязательно)<input name="producer" maxlength="150" value="${escapeAttr(a.producer||'')}" placeholder="Ник продюсера · prod. by"></label><label>Обложка PNG/JPG<input type="file" name="cover_file" accept=".png,.jpg,.jpeg"></label><label>Тип релиза<select name="release_type"><option value="single">Сингл</option><option value="ep">EP</option><option value="album">Альбом</option></select></label>${romReleaseDateFields(a.release_date)}${romRgbControls(a.background_color)}${romPlatformFields(a.platform_links)}<label>Комментарий автора (необязательно)<textarea name="author_comment" maxlength="1500" rows="3" placeholder="Несколько слов автора о релизе">${escapeHtml(a.author_comment||'')}</textarea></label><h3>Треклист</h3><div id="romEditTracks"></div><button type="button" class="addTrackButton" onclick="romAddEditTrack()">＋ Добавить трек</button><button type="submit" class="button">Сохранить изменения</button><button type="button" class="button secondary" onclick="showAdminAlbums()">К списку</button></form><div class="previewPanel"><p class="eyebrow">ОБЛОЖКА</p>${a.cover_url?`<img class="previewImage" src="${escapeAttr(a.cover_url)}" alt="">`:''}<p class="mutedSmall">Можно сохранить старые аудиофайлы или загрузить новые. Оценки и рецензии останутся на месте.</p></div></div>`);
 const f=document.querySelector('#romEditAlbumForm');f.elements.release_type.value=a.release_type==='multi_single'?'single':a.release_type;
 f.dataset.cover=a.cover_url||'';
 f.dataset.albumId=id;
 tracks.forEach(tr=>romAddEditTrack(tr));
 f.addEventListener('submit',romSaveEditAlbum);
 }catch(e){toast(e.message)}
}
function romAddEditTrack(tr={}){
 const target=document.querySelector('#romEditTracks');if(!target)return;
 if(target.children.length>=30)return toast('Максимум 30 треков');
 target.insertAdjacentHTML('beforeend',`<div class="romEditTrackRow" data-audio="${escapeAttr(tr.audio_url||'')}"><label>Название трека<input name="edit_title" required maxlength="200" value="${escapeAttr(tr.title||'')}"></label><label>Featuring<input name="edit_feat" maxlength="250" value="${escapeAttr(tr.featuring||'')}"></label><label>Заменить аудио · MP3/FLAC/WAV<input name="edit_audio" type="file" accept="${AUDIO_ACCEPT}"></label><button type="button" class="button secondary" onclick="this.closest('.romEditTrackRow').remove()">Удалить трек</button></div>`);
}
async function romSaveEditAlbum(e){
 e.preventDefault();const f=e.currentTarget,btn=f.querySelector('[type="submit"]');btn.disabled=true;
 try{
 romSyncReleaseDate(f.querySelector('.romDateEditor'));const data=new FormData(f),cover=data.get('cover_file'),rows=[...f.querySelectorAll('.romEditTrackRow')];if(!rows.length)throw Error('Добавь хотя бы один трек.');
 const cover_url=cover instanceof File&&cover.size?await uploadRomFile(cover,'cover',btn):f.dataset.cover;
 const tracks=[];for(let i=0;i<rows.length;i++){
 const row=rows[i],file=row.querySelector('[name="edit_audio"]').files[0];const audio_url=file&&file.size?await uploadRomFile(file,'audio',btn):row.dataset.audio;
 if(!audio_url)throw Error(`Нужен аудиофайл для трека ${i+1}`);
 tracks.push({title:row.querySelector('[name="edit_title"]').value.trim(),featuring:row.querySelector('[name="edit_feat"]').value.trim(),audio_url});
 }
 let release_type=String(data.get('release_type'));if(release_type==='single'&&tracks.length>2)throw Error('Для сингла максимум 2 трека.');if(release_type==='single'&&tracks.length===2)release_type='multi_single';
 await api(`/api/albums/${f.dataset.albumId}`,{method:'PATCH',body:JSON.stringify({artist_name:data.get('artist_name'),title:data.get('title'),featuring:data.get('featuring'),producer:data.get('producer'),author_comment:data.get('author_comment'),release_date:data.get('release_date'),platform_links:romPlatformLinksFromForm(f),background_color:data.get('background_color'),cover_url,release_type,tracks})});
 toast('Релиз обновлён');await loadAlbums();await openAlbum(Number(f.dataset.albumId));
 }catch(e){toast(e.message)}finally{btn.disabled=false}
}
async function showTestPanel(){
 if(!currentUser?.is_admin)return toast('Только администратор');
 accountPage('Панель управления',`<div class="romAdminDashboard"><div class="romAdminDashboardGrid"><button onclick="showAdminAlbums()"><span class="romAdminDashboardIcon">◈</span><strong>Релизы</strong><small>Изменить или удалить</small></button><button onclick="showAdminReviews()"><span class="romAdminDashboardIcon">✎</span><strong>Рецензии</strong><small>Редактировать и удалить</small></button><button onclick="showAdminHelp()"><span class="romAdminDashboardIcon">✉</span><strong>Помощь</strong><small>Обращения пользователей</small></button><button onclick="showAdminArtistById()"><span class="romAdminDashboardIcon">♫</span><strong>Артисты</strong><small>Выдать роль по ID</small></button><button onclick="romAdminDecorations()"><span class="romAdminDashboardIcon">✧</span><strong>Украшения аватаров</strong><small>Добавить, скрыть или удалить</small></button><button onclick="showAdminFaq()"><span class="romAdminDashboardIcon">?</span><strong>FAQ</strong><small>Вопросы и ответы</small></button><button onclick="showAdminNews()"><span class="romAdminDashboardIcon">▤</span><strong>Новости</strong><small>Публикация и редактирование</small></button><button onclick="showAdminUsernameRequests()"><span class="romAdminDashboardIcon">✉</span><strong>Смена ника</strong><small>Запросы пользователей</small></button></div></div>`);
}
async function romAdminDecorations(){
 if(!currentUser?.is_admin)return toast('Только администратор');
 accountPage('Украшения аватаров',`<div class="settingsCard"><h2>Добавить украшение</h2><p class="mutedSmall">PNG с прозрачным фоном, холст 512 × 512 px, до 4 МБ. Круг аватара — 320 px по центру.</p><form id="romDecorAdminForm" class="form"><label>Название<input name="name" maxlength="80" required placeholder="Например, Кошачьи ушки"></label><label>Описание<textarea name="description" maxlength="300" rows="2" placeholder="Короткое описание"></textarea></label><label>Рецензий для открытия (0 — доступно всем)<input type="number" name="reviews_required" min="0" max="10000" value="0" required></label><label>Украшение (PNG)<input type="file" name="file" accept="image/png,.png" required></label><div class="romDecorAdminPreview"><div class="romDecorAvatar">${romAvatarMarkup(currentUser)}</div><img id="romAdminDecorPreviewImage" class="romDecorPreviewOverlay hidden" alt="Предпросмотр украшения"></div><button class="button" type="submit">Добавить украшение</button></form></div><div class="settingsCard"><h2>Каталог украшений</h2><div id="romDecorAdminList">Загрузка…</div></div>`);
 const form=document.querySelector('#romDecorAdminForm'),file=form.elements.file;
 file.addEventListener('change',()=>{const f=file.files[0],img=document.querySelector('#romAdminDecorPreviewImage');if(!img)return;if(!f){img.classList.add('hidden');return;}img.src=URL.createObjectURL(f);img.classList.remove('hidden')});
 form.addEventListener('submit',async e=>{e.preventDefault();const btn=form.querySelector('[type=submit]');btn.disabled=true;try{
 const f=file.files[0];if(!f||f.type!=='image/png'||f.size>4*1024*1024)throw Error('Нужен PNG до 4 МБ.');
 const image=await uploadRomFile(f,'decoration',btn);
 await api('/api/admin/decorations',{method:'POST',body:JSON.stringify({name:form.elements.name.value.trim(),description:form.elements.description.value.trim(),image,reviews_required:Number(form.elements.reviews_required.value||0)})});
 toast('Украшение добавлено');await romLoadDecorations();romAdminDecorations();
 }catch(err){toast(err.message)}finally{btn.disabled=false}});
 try{const {decorations}=await api('/api/admin/decorations');const el=document.querySelector('#romDecorAdminList');if(!el)return;
 el.innerHTML=decorations.length?decorations.map(d=>`<div class="romDecorAdminItem"><img src="${escapeAttr(d.image)}" alt=""><div><strong>${escapeHtml(d.name)}</strong><p>${escapeHtml(d.description||'Без описания')}</p><small>${d.active?'В каталоге':'Скрыто'} · ${d.reviews_required?`Секретное: ${d.reviews_required} рецензий`:'Доступно всем'}</small></div><div class="romDecorAdminButtons"><button type="button" class="button secondary" onclick="romAdminToggleDecoration(${Number(d.id)},${!d.active})">${d.active?'Скрыть':'Показать'}</button><button type="button" class="button secondary" onclick="romAdminDeleteDecoration(${Number(d.id)})">Удалить</button></div></div>`).join(''):'<p class="mutedSmall">Украшений пока нет.</p>';
 }catch(err){toast(err.message)}
}
async function romAdminToggleDecoration(id,active){try{await api(`/api/admin/decorations/${id}`,{method:'PATCH',body:JSON.stringify({active})});await romLoadDecorations();romAdminDecorations()}catch(e){toast(e.message)}}
async function romAdminDeleteDecoration(id){if(!confirm('Удалить украшение навсегда? У пользователей оно исчезнет из профиля.'))return;try{await api(`/api/admin/decorations/${id}`,{method:'DELETE'});await romLoadDecorations();romAdminDecorations()}catch(e){toast(e.message)}}
async function showAdminNotifications(){
 if(!currentUser?.is_admin)return toast('Только администратор');
 accountPage('Уведомления',`<div class="romAdminDashboardGrid"><button onclick="showSubmissions()"><strong>Заявки на релизы</strong><small>Проверить музыку</small></button><button onclick="showAdminUsernameRequests()"><strong>Запросы смены ника</strong><small>Одобрить или отклонить</small></button><button onclick="showAdminHelp()"><strong>Помощь</strong><small>Обращения пользователей</small></button></div>`);
}
async function showAdminUsernameRequests(){
 if(!currentUser?.is_admin)return toast('Только администратор');
 accountPage('Запросы на смену ника',`<div class="settingsCard"><h2>Заявки пользователей</h2><div id="romAdminRenameList">Загрузка…</div></div>`);
 try{const {requests}=await api('/api/admin/username-requests');const el=document.querySelector('#romAdminRenameList');if(!el)return;
 el.innerHTML=requests.length?requests.map(r=>`<article class="romAdminReviewRow"><div><strong>${escapeHtml(r.current_username)}</strong><p>ID ${Number(r.public_id)} · Новый ник: <strong>${escapeHtml(r.requested_username)}</strong></p><small>${r.status==='pending'?'На рассмотрении':r.status==='approved'?'Одобрено':'Отклонено'}</small></div>${r.status==='pending'?`<div class="romAdminRowControls"><button class="button" onclick="romDecideUsername(${Number(r.id)},'approved')">Одобрить</button><button class="button secondary" onclick="romDecideUsername(${Number(r.id)},'rejected')">Отклонить</button></div>`:''}</article>`).join(''):'<p>Заявок пока нет.</p>';
 }catch(e){toast(e.message)}
}
async function romDecideUsername(id,status){
 if(!confirm(status==='approved'?'Одобрить смену ника?':'Отклонить запрос?'))return;
 try{await api(`/api/admin/username-requests/${id}`,{method:'PATCH',body:JSON.stringify({status})});toast('Решение сохранено');refreshPendingBadge();showAdminUsernameRequests();await loadMe()}
 catch(e){toast(e.message)}
}
async function showAdminReviews(){
 if(!currentUser?.is_admin)return toast('Только администратор');
 accountPage('Управление рецензиями',`<div class="settingsCard"><h2>Рецензии пользователей</h2><div id="romAdminReviews">Загружаем…</div></div>`);
 try{const {reviews}=await api('/api/admin/reviews');window.romAdminReviewCache=reviews;document.querySelector('#romAdminReviews').innerHTML=reviews.length?reviews.map(r=>`<article class="romAdminReviewRow"><div><strong>${escapeHtml(r.username)}</strong><span> · ${escapeHtml(r.artist_name)} — ${escapeHtml(r.album_title)}</span><p>${escapeHtml(r.title||'Без заголовка')} · ${Number(r.rating)} / 90</p></div><div class="romAdminRowControls">${Number(r.id)>0?`<button type="button" class="button secondary" onclick="romEditAdminReview(${Number(r.id)})">Изменить</button>`:""}<button type="button" class="button secondary" onclick="romDeleteAdminReview(${Number(r.id)},${Number(r.user_id)},${Number(r.album_id)})">Удалить</button></div></article>`).join(''):'<p>Рецензий пока нет.</p>'}catch(e){toast(e.message)}
}
function romEditAdminReview(id){
 const r=(window.romAdminReviewCache||[]).find(x=>Number(x.id)===id);if(!r)return;
 accountPage('Редактировать рецензию',`<form class="settingsCard form" id="romReviewEditForm"><p>${escapeHtml(r.username)} · ${escapeHtml(r.album_title)}</p><label>Оценка (1–90)<input name="rating" type="number" min="1" max="90" step="1" required value="${Number(r.rating)}"></label><label>Заголовок<input name="title" maxlength="150" value="${escapeAttr(r.title||'')}"></label><label>Текст<textarea name="body" required rows="8" maxlength="10000">${escapeHtml(r.body||'')}</textarea></label><button class="button" type="submit">Сохранить</button><button class="button secondary" type="button" onclick="showAdminReviews()">Отмена</button></form>`);
 document.getElementById('romReviewEditForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,d=new FormData(f);try{await api(`/api/admin/reviews/${id}`,{method:'PATCH',body:JSON.stringify({title:d.get('title'),body:d.get('body'),rating:Number(d.get('rating'))})});toast('Рецензия сохранена');showAdminReviews()}catch(err){toast(err.message)}});
}
async function romDeleteAdminReview(id,userId,albumId){
 if(!confirm('Удалить рецензию и оценку пользователя без возможности восстановления?'))return;
 try{await api(id?`/api/admin/reviews/${id}`:`/api/admin/ratings/${userId}/${albumId}`,{method:'DELETE'});toast('Рецензия и оценка удалены');await loadAlbums();showAdminReviews()}catch(e){toast(e.message)}
}
function showAdminVerification(){
 if(!currentUser?.is_admin)return toast('Только администратор');
 accountPage('Верификация',`<form id="romVerifyUserForm" class="settingsCard form"><h2>Верификация аккаунта</h2><p>Используй только шестизначный публичный ID. Подтверждение почты не меняется.</p><label>Личный ID пользователя<input name="public_id" required inputmode="numeric" maxlength="6" pattern="[0-9]{6}" placeholder="100001"></label><button class="button" type="submit">Выдать верификацию</button><button class="button secondary" type="button" onclick="romRevokeVerification()">Снять верификацию</button></form>`);
 document.getElementById('romVerifyUserForm').addEventListener('submit',e=>{e.preventDefault();romApplyVerification(true)});
}
async function romApplyVerification(value){
 const id=String(document.querySelector('#romVerifyUserForm [name="public_id"]')?.value||'').trim();if(!/^\d{6}$/.test(id))return toast('Введи шестизначный ID');
 try{const {user}=await api(`/api/admin/users/${id}/verification`,{method:'PATCH',body:JSON.stringify({is_verified:value})});toast(`${user.username}: ${value?'верификация выдана':'верификация снята'}`)}catch(e){toast(e.message)}
}
function romRevokeVerification(){romApplyVerification(false)}
function showAdminArtistById(){
 if(!currentUser?.is_admin)return toast('Только администратор');
 accountPage('Роли артистов',`<form id="romArtistLookup" class="settingsCard form"><h2>Найти пользователя по ID</h2><p>Роль артиста разрешает только отправлять треки на модерацию. Она не даёт права публиковать релизы напрямую.</p><label>Личный ID пользователя<input name="user_id" type="text" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" required placeholder="100001"></label><button class="button" type="submit">Найти аккаунт</button><div id="romArtistLookupResult"></div></form>`);
 document.getElementById('romArtistLookup').addEventListener('submit',async e=>{e.preventDefault();const id=new FormData(e.currentTarget).get('user_id');try{const {user}=await api('/api/admin/users/by-id',{method:'POST',body:JSON.stringify({id})});document.querySelector('#romArtistLookupResult').innerHTML=`<div class="romArtistFound"><strong>${escapeHtml(user.username)}</strong><small>ID ${Number(user.public_id)} · ${user.is_artist?'Артист':'Обычный аккаунт'}</small><button type="button" class="button" onclick="romArtistSetById(${Number(user.public_id)},${!user.is_artist})">${user.is_artist?'Снять роль':'Выдать роль артиста'}</button></div>`}catch(err){toast(err.message)}});
}
async function romArtistSetById(id,value){
 if(!confirm(value?'Выдать этому аккаунту роль артиста?':'Снять с аккаунта роль артиста?'))return;
 try{await api(`/api/admin/users/${id}/artist`,{method:'PATCH',body:JSON.stringify({is_artist:value})});toast('Роль обновлена');showAdminArtistById()}catch(err){toast(err.message)}
}
async function showAdminNews(){
 if(!currentUser?.is_admin)return toast('Только администратор');
 accountPage('Управление новостями',`<div class="romNewsAdminGrid"><form id="romNewsForm" class="settingsCard form"><h2 id="romNewsFormTitle">Новая публикация</h2><input type="hidden" name="post_id"><label>Заголовок<input name="title" maxlength="180" required></label><label>Краткое описание<input name="summary" maxlength="500"></label><label>Текст новости<textarea name="body" rows="10" required></textarea></label><label>Обложка · PNG/JPG до 4 МБ<input type="file" name="cover_file" accept=".png,.jpg,.jpeg"></label><label class="romNewsPublish"><input type="checkbox" name="published" checked> Опубликовать сразу</label><button class="button" type="submit">Сохранить новость</button><button class="button secondary" type="button" onclick="showAdminNews()">Очистить форму</button></form><div class="settingsCard"><h2>Публикации</h2><div id="romAdminNewsList">Загрузка…</div></div></div>`);
 document.querySelector('#romNewsForm').addEventListener('submit',romSaveNews);
 try{const d=await api('/api/admin/news');window.romAdminNewsCache=d.posts;document.querySelector('#romAdminNewsList').innerHTML=d.posts.length?d.posts.map(n=>`<div class="romAdminNewsRow"><div><strong>${escapeHtml(n.title)}</strong><small>${n.published?'Опубликовано':'Черновик'} · ${new Date(n.created_at).toLocaleDateString('ru-RU')}</small></div><div><button type="button" class="button secondary" onclick="romEditNews(${Number(n.id)})">Изменить</button><button type="button" class="button secondary" onclick="romDeleteNews(${Number(n.id)})">Удалить</button></div></div>`).join(''):'<p class="mutedSmall">Пока нет новостей.</p>'}catch(e){toast(e.message)}
}
function romEditNews(id){
 const n=(window.romAdminNewsCache||[]).find(x=>Number(x.id)===Number(id));if(!n)return;
 const f=document.querySelector('#romNewsForm');if(!f)return;
 f.elements.post_id.value=n.id;f.elements.title.value=n.title;f.elements.summary.value=n.summary;f.elements.body.value=n.body;f.elements.published.checked=n.published;
 f.dataset.cover=n.cover_url||'';document.querySelector('#romNewsFormTitle').textContent='Редактирование новости';f.scrollIntoView({behavior:'smooth',block:'start'});
}
async function romSaveNews(e){
 e.preventDefault();const f=e.currentTarget,btn=f.querySelector('[type="submit"]');btn.disabled=true;
 try{
  const data=new FormData(f),file=data.get('cover_file'),id=Number(data.get('post_id')||0);
  let cover_url=f.dataset.cover||'';
  if(file instanceof File&&file.size)cover_url=await uploadRomFile(file,'cover',btn);
  const payload={title:data.get('title'),summary:data.get('summary'),body:data.get('body'),cover_url,published:data.get('published')==='on'};
  await api(id?`/api/admin/news/${id}`:'/api/admin/news',{method:id?'PATCH':'POST',body:JSON.stringify(payload)});
  toast('Новость сохранена');showAdminNews();
 }catch(err){toast(err.message)}finally{btn.disabled=false}
}
async function romDeleteNews(id){
 if(!confirm('Удалить новость без возможности восстановления?'))return;
 try{await api(`/api/admin/news/${id}`,{method:'DELETE'});toast('Новость удалена');showAdminNews()}catch(err){toast(err.message)}
}
async function setArtist(id,is_artist){try{await api(`/api/admin/users/${id}/artist`,{method:'PATCH',body:JSON.stringify({is_artist})});toast('Роль обновлена');await loadMe();showTestPanel()}catch(e){toast(e.message)}}

window.addEventListener('popstate', () => { void romNavigateHash(); });
window.addEventListener('hashchange', () => { void romNavigateHash(); });

(async function init() {
  try{await loadMe()}catch(e){toast('Не удалось подключиться к API: '+e.message)}
  await loadAlbums();
  await romNavigateHash();
  romScheduleBackground();
  const verify = new URLSearchParams(location.search).get('verify');
  if(verify==='success'){toast('Почта подтверждена!');await loadMe();history.replaceState({},'','/')}
  if(verify==='invalid'){toast('Ссылка подтверждения недействительна или устарела');history.replaceState({},'','/')}
})();

async function romOpenInfoPage(event,kind){
 event?.preventDefault();
 if(kind==='help'){showHelpPage();return;}
 const category=kind==='faq-artist'?'artist':'user';
 const title=category==='artist'?'FAQ для артиста':'FAQ для пользователя';
 accountPage(title,'<div class="settingsCard"><div id="romFaqPublic">Загрузка…</div></div>');
 try{
  const {items}=await api(`/api/faq?category=${category}`);
  document.querySelector('#romFaqPublic').innerHTML=items.length?items.map(item=>`<article class="romFaqItem"><h3>${escapeHtml(item.question)}</h3><p>${escapeHtml(item.answer).replace(/\n/g,'<br>')}</p></article>`).join(''):'<p>Ответы на вопросы скоро появятся.</p>';
 }catch(e){toast(e.message)}
}
async function showAdminFaq(category){
 if(!currentUser?.is_admin)return toast('Только администратор');
 if(!category){accountPage('FAQ · управление','<div class="romAdminDashboardGrid"><button onclick="showAdminFaq(\'user\')"><strong>Для пользователей</strong><small>Вопросы и ответы</small></button><button onclick="showAdminFaq(\'artist\')"><strong>Для артистов</strong><small>Вопросы и ответы</small></button></div>');return;}
 window.romFaqCategory=category;
 accountPage(category==='user'?'FAQ · для пользователей':'FAQ · для артистов',`<div class="settingsCard"><button type="button" class="button secondary" onclick="showAdminFaq()">← Назад</button><h2>Вопросы и ответы</h2><div id="romAdminFaqList">Загрузка…</div><h3 id="romFaqFormTitle">Добавить вопрос</h3><form class="form" id="romFaqForm"><input type="hidden" name="id"><label>Вопрос<input name="question" maxlength="250" required></label><label>Ответ<textarea name="answer" maxlength="5000" rows="5" required></textarea></label><button type="submit" class="button">Сохранить</button><button type="button" class="button secondary" onclick="romFaqReset()">Очистить</button></form></div>`);
 document.querySelector('#romFaqForm').addEventListener('submit',romFaqSave);
 await romFaqLoad();
}
async function romFaqLoad(){
 try{const {items}=await api(`/api/admin/faq?category=${window.romFaqCategory}`);window.romFaqItems=items;document.querySelector('#romAdminFaqList').innerHTML=items.length?items.map(i=>`<article class="romFaqItem"><h3>${escapeHtml(i.question)}</h3><p>${escapeHtml(i.answer)}</p><div class="romAdminRowControls"><button class="button secondary" onclick="romFaqEdit(${Number(i.id)})">Изменить</button><button class="button secondary" onclick="romFaqDelete(${Number(i.id)})">Удалить</button></div></article>`).join(''):'<p>Пока нет вопросов.</p>';}catch(e){toast(e.message)}
}
function romFaqEdit(id){const item=(window.romFaqItems||[]).find(i=>Number(i.id)===id);if(!item)return;const f=document.querySelector('#romFaqForm');f.elements.id.value=id;f.elements.question.value=item.question;f.elements.answer.value=item.answer;document.querySelector('#romFaqFormTitle').textContent='Редактировать вопрос';f.scrollIntoView({behavior:'smooth',block:'center'});}
function romFaqReset(){document.querySelector('#romFaqForm')?.reset();document.querySelector('#romFaqFormTitle').textContent='Добавить вопрос';}
async function romFaqSave(e){e.preventDefault();const f=e.currentTarget,id=f.elements.id.value;try{await api(id?`/api/admin/faq/${id}`:'/api/admin/faq',{method:id?'PATCH':'POST',body:JSON.stringify({category:window.romFaqCategory,question:f.elements.question.value.trim(),answer:f.elements.answer.value.trim()})});toast('FAQ сохранён');romFaqReset();await romFaqLoad()}catch(err){toast(err.message)}}
async function romFaqDelete(id){if(!confirm('Удалить этот вопрос?'))return;try{await api(`/api/admin/faq/${id}`,{method:'DELETE'});toast('Вопрос удалён');await romFaqLoad()}catch(e){toast(e.message)}}

function showHelpPage(){
 accountPage('Помощь',`<div id="romMyHelpRequests"></div><div class="settingsCard romHelpCard"><form class="form" id="romHelpForm"><label>Тема<input name="subject" maxlength="50" required autocomplete="off" placeholder="Кратко опиши проблему"></label><label>Ваш вопрос<textarea name="message" maxlength="300" rows="6" required placeholder="Расскажи, что случилось"></textarea></label><button type="submit" class="button">Отправить</button></form><div id="romHelpResult" class="mutedSmall"></div></div>`);
 romLoadMyHelpRequests();
 document.querySelector('#romHelpForm').addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,btn=f.querySelector('[type="submit"]');btn.disabled=true;try{const d=new FormData(f);await api('/api/help',{method:'POST',body:JSON.stringify({subject:String(d.get('subject')).trim(),message:String(d.get('message')).trim()})});f.reset();document.querySelector('#romHelpResult').textContent='Обращение отправлено. Спасибо!';toast('Вопрос отправлен в поддержку');romLoadMyHelpRequests()}catch(err){toast(err.message)}finally{btn.disabled=false}});
}
async function romLoadMyHelpRequests(){
 const el=document.querySelector('#romMyHelpRequests');if(!el)return;
 try{const {requests}=await api('/api/help/mine');if(!el.isConnected)return;
 el.innerHTML=requests.length?`<div class="settingsCard"><h2>Мои обращения</h2>${requests.map(r=>`<button type="button" class="romHelpHistoryItem" onclick="romOpenHelpThread(${Number(r.id)})"><strong>${escapeHtml(r.subject)}</strong><small>${r.admin_reply?'Есть ответ администрации':'Ожидает ответа'} · ${new Date(r.created_at).toLocaleDateString('ru-RU')}</small></button>`).join('')}</div>`:'';
 }catch(e){console.warn('Help history:',e.message)}
}
async function showAdminHelp(){
 if(!currentUser?.is_admin)return toast('Только администратор');
 accountPage('Помощь · обращения','<div class="settingsCard"><h2>Вопросы пользователей</h2><div id="romAdminHelpList">Загрузка…</div></div>');
 try{const {requests}=await api('/api/admin/help');const el=document.querySelector('#romAdminHelpList');if(!el)return;el.innerHTML=requests.length?requests.map(r=>`<article class="romAdminReviewRow"><div><strong>${escapeHtml(r.subject)}</strong><p>${escapeHtml(r.message)}</p><small>${escapeHtml(r.username||'Пользователь')} · ID ${escapeHtml(String(r.public_id||'—'))} · ${new Date(r.created_at).toLocaleString('ru-RU')}</small>${r.admin_reply?`<div class="romHelpMessage romHelpAdminMessage"><strong>Твой ответ</strong><p>${escapeHtml(r.admin_reply)}</p></div>`:''}${r.user_followup?`<div class="romHelpMessage"><strong>Уточнение пользователя</strong><p>${escapeHtml(r.user_followup)}</p></div>`:''}${!r.admin_reply?`<form class="romAdminHelpReplyForm" onsubmit="romSendAdminHelpReply(event,${Number(r.id)})"><textarea maxlength="2000" rows="3" required placeholder="Ответ пользователю…"></textarea><button class="button" type="submit">Отправить ответ</button></form>`:''}</div></article>`).join(''):'<p>Обращений пока нет.</p>'}catch(err){toast(err.message)}
}
async function romSendAdminHelpReply(e,id){
 e.preventDefault();const form=e.currentTarget,btn=form.querySelector('button');btn.disabled=true;
 try{await api(`/api/admin/help/${id}/reply`,{method:'POST',body:JSON.stringify({message:form.querySelector('textarea').value.trim()})});toast('Ответ отправлен в уведомления пользователя');refreshPendingBadge();await showAdminHelp()}catch(err){toast(err.message);btn.disabled=false}
}
async function romCloseHelp(id){try{await api(`/api/admin/help/${id}`,{method:'PATCH',body:JSON.stringify({status:'closed'})});toast('Обращение закрыто');refreshPendingBadge();showAdminHelp()}catch(err){toast(err.message)}}
