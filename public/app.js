(() => {
const Q = window.QUESTIONS, KA = 'hajar.answers.v1', KS = 'hajar.sent.v1', KD = 'hajar.done.v1';
const $ = s => document.querySelector(s), pad = n => String(n).padStart(2, '0');
const load = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let ans = load(KA), sent = load(KS), done = load(KD), busy = false, skip = 0, skipSig = '';
const val = n => (ans[n] || '').trim();
const cards = [];

function toast(t) {
  const e = $('#toast'); e.textContent = t; e.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3400);
}
function hearts(k = 16) {
  for (let i = 0; i < k; i++) {
    const h = document.createElement('span');
    h.className = 'heart'; h.textContent = ['💗', '💖', '🌸', '✨'][i % 4];
    h.style.cssText = `left:${Math.random() * 100}vw;animation-delay:${Math.random() * .8}s;font-size:${16 + Math.random() * 18}px`;
    document.body.append(h); setTimeout(() => h.remove(), 4000);
  }
}
const encourage = ['كلام زوين 💗', 'ها هي كتحلاو 🌸', 'صراحتك غالية 💖'];
function refresh() {
  let c = 0;
  cards.forEach((el, i) => {
    const n = i + 1, has = !!val(n), isSent = has && sent[n] === val(n), b = el.querySelector('button');
    if (has) c++;
    el.classList.toggle('sent', isSent);
    if (!b.disabled) b.textContent = isSent ? '💌 إعادة الإرسال' : '💌 إرسال الجواب';
  });
  $('#cnt').textContent = `${c} من ${Q.length} أسئلة تمت الإجابة عنها`;
  $('#bar').style.width = (c / Q.length * 100) + '%';
}
async function post(body) {
  const r = await fetch('https://hajar-relay.abdoblmlih4.workers.dev/questions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(30000),
  });
  let d = {}; try { d = await r.json(); } catch {}
  if (!r.ok || !d.ok) { const e = new Error(d.error || 'fail'); e.sent = d.sent || 0; throw e; }
  return d;
}
async function sendOne(n, btn) {
  const t = val(n);
  if (!t) return toast('كتبي جوابك الأول، بعدها ارسليه 💗');
  if (busy) return;
  if (sent[n] === t) return toast('هاد الجواب وصلني من قبل ❤️');
  busy = true; btn.disabled = true; btn.textContent = 'جاري الإرسال...';
  try {
    await post({ type: 'single', n, answer: t });
    sent[n] = t; put(KS, sent); hearts(6);
    toast('وصلني جوابك بنجاح، شكراً على صراحتك ❤️');
  } catch { toast('فشل الإرسال 😔 تأكدي من الإنترنت وعاودي المحاولة'); }
  finally { busy = false; btn.disabled = false; refresh(); }
}

Q.forEach((q, i) => {
  const n = i + 1, c = document.createElement('article');
  c.className = 'card'; c.id = 'q' + n;
  c.innerHTML = `<span class="num">السؤال رقم ${pad(n)}</span><p class="q"></p>
    <textarea maxlength="5000" aria-label="جواب السؤال ${n}" placeholder="كتبي ليا جوابك من قلبك هنا... 💗"></textarea>
    <div class="row"><span class="badge">✓ تم الإرسال</span><button class="btn sm"></button></div>`;
  c.querySelector('.q').textContent = q;
  const ta = c.querySelector('textarea'), btn = c.querySelector('button');
  ta.value = ans[n] || '';
  ta.addEventListener('input', () => {
    const was = !!val(n); ans[n] = ta.value; put(KA, ans); refresh();
    if (!was && val(n) && Math.random() < .35) toast(encourage[Math.floor(Math.random() * 3)]);
  });
  btn.addEventListener('click', () => sendOne(n, btn));
  $('#list').append(c); cards.push(c);
});

const items = () => Q.map((_, i) => ({ n: i + 1, answer: val(i + 1) })).filter(x => x.answer);
$('#all').onclick = () => {
  const a = items();
  if (!a.length) return toast('ما كاين حتى جواب باش يتبعت 💗');
  if (done.sig === JSON.stringify(a)) { $('#end').hidden = false; return toast('هاد الأجوبة وصلاتني من قبل ❤️'); }
  $('#dsum').textContent = `جاوبتي على ${a.length} من ${Q.length} سؤال، و${Q.length - a.length} فارغين غادي يتخطاو. واش نرسل؟`;
  $('#dlg').showModal();
};
$('#no').onclick = () => $('#dlg').close();
$('#ok').onclick = async () => {
  if (busy) return;
  const a = items(), sig = JSON.stringify(a), b = $('#ok');
  if (sig !== skipSig) skip = 0;
  busy = true; b.disabled = true; b.textContent = 'جاري الإرسال...';
  try {
    await post({ type: 'all', items: a, skip });
    skip = 0; a.forEach(x => sent[x.n] = x.answer); put(KS, sent);
    done = { sig }; put(KD, done);
    $('#dlg').close(); refresh(); $('#end').hidden = false; hearts(26);
  } catch (e) {
    skip = e.sent || 0; skipSig = sig;
    toast('فشل الإرسال 😔 عاودي الضغط على تأكيد، ما غادي يتعاودو حتى الرسائل اللي وصلات');
  } finally { busy = false; b.disabled = false; b.textContent = '💌 تأكيد وإرسال'; }
};
$('#back').onclick = () => { $('#end').hidden = true; };
$('#reset').onclick = () => {
  if (!confirm('واش متأكدة بغيتي تمسحي كل الإجابات؟')) return;
  ans = {}; sent = {}; done = {}; put(KA, ans); put(KS, sent); put(KD, done);
  document.querySelectorAll('textarea').forEach(t => t.value = '');
  refresh(); scrollTo({ top: 0 });
};
addEventListener('scroll', () => $('#up').classList.toggle('on', scrollY > 600), { passive: true });
$('#up').onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
refresh();
})();
