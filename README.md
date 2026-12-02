# تشغيل البرنامج أونلاين (مرة واحدة)

## 1) Firebase
1. ادخل https://console.firebase.google.com ← **Add project**.
2. **Build ← Authentication ← Get started** ← فعّل **Email/Password**.
3. **Build ← Firestore Database ← Create database** ← Production mode.
4. تبويب **Rules**: امسح الموجود والصق محتوى `firestore.rules` ← **Publish**.
5. **Project settings ← Your apps ← Web (</>)** ← سجّل التطبيق، وانسخ `apiKey` و`authDomain` و`projectId` و`appId` داخل `public/firebase-config.js`.

## 2) أول مدير
1. **Authentication ← Users ← Add user**: بريدك ورقم سري قوي. انسخ **User UID**.
2. **Firestore ← Start collection**: اسمها `users`، و**Document ID** = الـ UID، وبه الحقول:
   - `role` (string) = `admin`
   - `active` (boolean) = `true`
   - `name` (string) = اسمك

## 3) GitHub (الرابط)
1. أنشئ Repository جديد.
2. ارفع **محتويات** فولدر `public` (الأربع ملفات) في أول مستوى بالـ Repository.
3. **Settings ← Pages ← Deploy from a branch ← main / root ← Save**.
4. بعد دقيقة يظهر الرابط: `https://USERNAME.github.io/REPO/`

## 4) أول استخدام
1. من البرنامج القديم: الإعدادات ← **تنزيل نسخة احتياطية**.
2. افتح الرابط ← **دخول المدير** ← الإعدادات ← النسخ الاحتياطي ← **استرجاع نسخة**.
3. الإعدادات ← الشركة واللوجو ← ارفع اللوجو.
4. الإعدادات ← **المستخدمون وكلمة السر** ← إضافة مالك ← حدد الشهور والشاشات والمحتوى.

## ملاحظات
- المالك يرى نسخة جاهزة يجهزها جهاز المدير بعد كل حفظ. اترك الصفحة مفتوحة حتى تظهر **محدّث للملاك ✓**.
- أسماء الملاك واسم الشركة واللوجو تظهر في شاشة الدخول لأي شخص معه الرابط.
- الرقم السري للمالك 6 خانات على الأقل.
- عند تغيير رقم مالك، يُستبدل حسابه بحساب جديد. الحساب القديم يفقد كل صلاحية، ويمكن حذفه من Firebase Authentication.
- لا ترفع النسخة الاحتياطية (ملف البيانات) على GitHub أبداً.
