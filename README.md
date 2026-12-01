# موقع هاجر 💗

## الإعداد
1. من @BotFather في Telegram: أنشئ بوت بـ `/newbot` وخد الـ Token.
2. افتح البوت وتكلم معاه (Start) من حسابك، ثم افتح في المتصفح: `https://api.telegram.org/bot<TOKEN>/getUpdates` وخد `chat.id` (هذا هو TELEGRAM_CHAT_ID). لا تشارك هذا الرابط مع أحد.
3. في Netlify: Site settings ← Environment variables، أضف `TELEGRAM_BOT_TOKEN` و `TELEGRAM_CHAT_ID`.

## النشر
الدوال (Functions) ما كتخدمش مع السحب والإفلات البسيط، استعمل أحد الطريقتين:
- ربط المشروع بـ GitHub ثم Import في Netlify.
- أو: `npm i -g netlify-cli && netlify deploy --prod`

## التجربة محلياً
انسخ `.env.example` إلى `.env` وعمر القيم ثم: `netlify dev`

## الهيكل
- `public/`: الواجهة (index.html, style.css, app.js, questions.js)
- `netlify/functions/send.js`: الـ API الآمن اللي كيبعت لـ Telegram
- `netlify/functions/questions.json`: الأسئلة (المصدر الوحيد، الدالة كتتحقق منها)
> إلا بدلتي سؤال، عاود ولد `public/questions.js` من نفس الملف.
