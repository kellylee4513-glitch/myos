'use strict';

const $ = (selector) => document.querySelector(selector);
const pageLinks = [...document.querySelectorAll('[data-nav]')];

function renderPage() {
  const target = location.hash.slice(1) || 'home';
  const explore = target === 'explore';
  $('#home').hidden = explore;
  $('#explore').hidden = !explore;
  for (const link of pageLinks) {
    if (link.dataset.nav === (explore ? 'explore' : 'home')) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  requestAnimationFrame(() => {
    if (target === 'home' || explore) window.scrollTo(0, 0);
    else document.getElementById(target)?.scrollIntoView({ block: 'start' });
  });
}

function say(text) {
  $('#chat-message').textContent = '샘플 요청 · ' + text;
  $('#assistant').classList.add('is-open');
}

function dialog(title, text) {
  $('#dialog-title').textContent = title;
  $('#dialog-text').textContent = text;
  $('#demo-dialog').showModal();
}

window.addEventListener('hashchange', renderPage);
renderPage();

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-assistant')) $('#assistant').classList.toggle('is-open');
  if (button.dataset.info) dialog(button.dataset.info, '미리보기 화면입니다. 실제 앱의 해당 기능에 연결할 수 있어요.');
  if (button.dataset.prompt) say(button.dataset.prompt);
  if (button.hasAttribute('data-add')) {
    button.textContent = '샘플에서 선택됨';
    button.disabled = true;
  }
  if (button.hasAttribute('data-review')) {
    dialog('승인 · 발행', '이 미리보기에서는 승인 화면만 확인할 수 있습니다.');
  }
  if (button.dataset.filter) {
    document.querySelectorAll('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.querySelectorAll('[data-category]').forEach(card => {
      card.hidden = button.dataset.filter !== '추천' && !card.dataset.category.split(' ').includes(button.dataset.filter);
    });
    $('.myai-more').hidden = ![...$('#explore .myai-cards').children].some(card => !card.hidden);
  }
});

for (const form of document.querySelectorAll('[data-chat]')) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = form.querySelector('input').value.trim();
    if (!text) return;
    say(text);
    form.reset();
  });
}

$('.myai-record').addEventListener('submit', (event) => {
  event.preventDefault();
  const note = event.currentTarget.querySelector('textarea').value.trim();
  if (!note) return;
  $('#record-status').textContent = '미리보기에서 기록을 확인했어요.';
  event.currentTarget.reset();
});
