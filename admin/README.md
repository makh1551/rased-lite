# لوحة تحكم موقع رايا لوب

- الرابط: https://rayaloop.wasl.uk/admin (غير مرتبطة من الموقع، noindex)
- `app.html`: واجهة اللوحة، يقرؤها Worker «rayaloop-admin» من هذا الفرع (تخزين مؤقت دقيقة).
- `worker.js`: نسخة مرجعية من كود الـ Worker (المنشور في Cloudflare، حساب makh1551، مسارات `rayaloop.wasl.uk/admin*`).
- الحفظ ينشئ commit على الفرع `rayaloop-site` عبر GitHub API بمفتاح يضيفه المالك من «الإعدادات» (مخزّن مشفّرًا في KV).
- كلمة المرور مخزّنة كبصمة PBKDF2 في KV، والأسرار (SESSION_KEY, ENC_KEY) في إعدادات الـ Worker، لا شيء منها في المستودع.
