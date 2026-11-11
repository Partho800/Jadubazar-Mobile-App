# 📱 JaduBazar Customer App – Google Play Store প্রকাশনা নির্দেশিকা (Complete 0 to 100% Master Guide)

> **প্রকল্প:** JaduBazar Customer App (`com.jadubazar.app`)  
> **প্রযুক্তি ফ্রেমওয়ার্ক:** React Native (v0.88.0) + Expo SDK 58 + TypeScript + NativeWind  
> **প্রস্তুতকারক:** Mobile Architecture & DevOps Release Engineering  
> **সর্বশেষ হালনাগাদ:** নভেম্বর ২০২৬ (Google Play 2026 Policy Compliant)  

---

## 📑 সূচিপত্র (Table of Contents)
1. [কোডবেজ ও পলিসি অডিট (Critical Policy & Permission Audit)](#1-কোডবেজ-ও-পলিসি-অডিট)
2. [ফেজ ০: অ্যাকাউন্ট, ভেরিফিকেশন ও লিগ্যাল ডকুমেন্টস (Prerequisites)](#2-ফেজ-০-অ্যাকাউন্ট-ভেরিফিকেশন-ও-লিগ্যাল-ডকুমেন্টস)
3. [ফেজ ১: কোডবেজ ফিক্স ও পারমিশন ছাঁটাই (Code & Manifest Optimization)](#3-ফেজ-১-কোডবেজ-ফিক্স-ও-পারমিশন-ছাঁটাই)
4. [ফেজ ২: প্লে স্টোর গ্রাফিক্স, কপিরাইটিং ও মেটাডাটা (Store Listing Assets)](#4-ফেজ-২-প্লে-স্টোর-গ্রাফিক্স-কপিরাইটিং-ও-মেটাডাটা)
5. [ফেজ ৩: প্রোডাকশন বিল্ড (AAB তৈরি ও Keystore ব্যাকআপ)](#5-ফেজ-৩-প্রোডাকশন-বিল্ড-aab-তৈরি-ও-keystore-ব্যাকআপ)
6. [ফেজ ৪: Google Play Console সেটআপ ও পলিসি ডিক্লারেশন](#6-ফেজ-৪-google-play-console-সেটআপ-ও-পলিসি-ডিক্লারেশন)
7. [ফেজ ৫: সম্পূর্ণ Data Safety ফর্ম উত্তরপত্র (Comprehensive Data Safety)](#7-ফেজ-৫-সম্পূর্ণ-data-safety-ফর্ম-উত্তরপত্র)
8. [ফেজ ৬: গুগল সাইন-ইন Dual SHA-1 ফিক্স (Google OAuth & Firebase)](#8-ফেজ-৬-গুগল-সাইন-ইন-dual-sha-1-ফিক্স)
9. [ফেজ ৭: ক্লোজড টেস্টিং (১২/২০ টেস্টার পলিসি) ও প্রোডাকশন রিলিজ](#9-ফেজ-৭-ক্লোজড-টেস্টিং-ও-প্রোডাকশন-রিলিজ)
10. [ফেজ ৮: EAS Submit দিয়ে অটোমেটিক প্লে-স্টোর আপলোড](#10-ফেজ-৮-eas-submit-দিয়ে-অটোমেটিক-প্লে-স্টোর-আপলোড)
11. [সাধারণ ভুল, রিজেকশন প্রতিরোধ ও জরুরি চেকলিস্ট](#11-সাধারণ-ভুল-রিজেকশন-প্রতিরোধ-ও-জরুরি-চেকলিস্ট)

---

## 1. কোডবেজ ও পলিসি অডিট

JaduBazar অ্যাপের কোডবেজ এবং ডিপেনডেন্সি পুঙ্খানুপুঙ্খভাবে বিশ্লেষণের পর নিচের বিষয়গুলো চিহ্নিত করা হয়েছে:

### ⚠️ বিপজ্জনক পারমিশন চিহ্নিতকরণ:
1. **`CALL_PHONE` ও `READ_CONTACTS`:**
   - **সমস্যা:** অ্যাপের `app.json` এবং `AndroidManifest.xml`-এ এই পারমিশন দুটি দেওয়া আছে।
   - **বাস্তবতা:** কোডবেজ চেক করে দেখা গেছে অ্যাপ কোথাও ইউজারের কন্টাক্ট বুক পড়ে না, এবং ফোন কলের জন্য অলরেডি `Linking.openURL('tel:...')` ব্যবহার করা হয়েছে।
   - **সিদ্ধান্ত:** গুগল প্লে স্টোর সাধারণ গ্রোসারি/ই-কমার্স অ্যাপে এই সংবেদনশীল পারমিশন অনুমোদন দেয় না। এগুলো **অবিলম্বে বাদ দিতে হবে**।
2. **`RECORD_AUDIO`:**
   - **সমস্যা:** ম্যানিফেস্টে `RECORD_AUDIO` পারমিশন রয়েছে।
   - **বাস্তবতা:** কোডে কোনো অডিও রেকর্ডিং বা ভয়েস নোট ফিচার ব্যবহৃত হচ্ছে না।
   - **সিদ্ধান্ত:** মাইক্রোফোন পারমিশন অপ্রয়োজনীয় হওয়ায় এটি বাদ দিতে হবে।
3. **`CAMERA`:**
   - এটি বৈধ (Legitimate), কারণ প্রেসক্রিপশন ছবি তোলা এবং প্রোফাইল পিকচার তোলার জন্য এটি সরাসরি প্রয়োজন।

### 📱 Android 15 & 16 KB Page Size সাপোর্ট:
- গুগল প্লে ২০২৬ সালে অ্যাপসমূহে **16 KB memory page size** সাপোর্ট নিশ্চিত করার নির্দেশনা দিচ্ছে।
- আপনার প্রজেক্টটি **React Native 0.88** এবং **Expo SDK 58** ব্যবহার করছে, যা আধুনিক NDK r27+ এবং 16 KB ELF alignment সমর্থন করে। ফলে নেটিভ মেমোরি ক্র্যাশের কোনো ঝুঁকি নেই।

---

## 2. ফেজ ০: অ্যাকাউন্ট, ভেরিফিকেশন ও লিগ্যাল ডকুমেন্টস

### ১. Google Play Developer Account ($25 USD)
- **ফি:** এককালীন ২৫ ডলার (আন্তর্জাতিক ডুয়াল কারেন্সি কার্ড দিয়ে পরিশোধযোগ্য)।
- **ব্যক্তিগত অ্যাকাউন্ট ভেরিফিকেশন (Personal Account Verification):**
  - এনআইডি (NID) বা পাসপোর্ট আপলোড।
  - ব্যাংক স্টেটমেন্ট বা ইউটিলিটি বিল দিয়ে ঠিকানা ভেরিফিকেশন।
  - **মোবাইল ভেরিফিকেশন:** গুগল এখন একটি আসল অ্যান্ড্রয়েড ফোনে **Google Play Console App** ইনস্টল করে নোটিফিকেশন ট্যাপের মাধ্যমে ২-স্টেপ ভেরিফিকেশন নিশ্চিত করায়।
- **কোম্পানি অ্যাকাউন্ট (Organization Account):**
  - রেজিস্টার্ড কোম্পানি ও **D-U-N-S (Dun & Bradstreet)** নম্বর থাকলে অর্গানাইজেশন অ্যাকাউন্ট নেওয়া উত্তম। এতে ১২/২০ জন টেস্টার ও ১৪ দিন অপেক্ষার ঝামেলা থাকে না।

### ২. বাংলাদেশে ফার্মেসি ও ওষুধ বিক্রির বৈধতা (DGDA Compliance)
- JaduBazar-এ প্রেসক্রিপশন আপলোড ও ওষুধ ডেলিভারির ফিচার থাকায় গুগল রিভিউ টিম এবং স্থানীয় কর্তৃপক্ষ কর্তৃক লাইসেন্স সংক্রান্ত প্রশ্ন উঠতে পারে।
- **প্রয়োজনীয় কাগজপত্র:** আপনার পার্টনার ফার্মেসি বা নিজস্ব প্রতিষ্ঠানের **DGDA (Directorate General of Drug Administration)** ড্রাগ লাইসেন্স ও ট্রেড লাইসেন্স রেডি রাখুন।
- প্রেসক্রিপশন-ওনলি ওষুধের ক্ষেত্রে অ্যাপে স্পষ্ট বার্তা রাখুন যে "রেজিস্টার্ড ফার্মাসিস্ট দ্বারা প্রেসক্রিপশন যাচাইয়ের পর অর্ডার কনফার্ম করা হবে।"

### ৩. ব্যাকএন্ডে ফিক্সড টেস্ট একাউন্ট ও স্ট্যাটিক OTP
- **সমস্যা:** গুগল প্লে রিভিউ টিম সাধারণত ইউএসএ (USA), আয়ারল্যান্ড বা ভারতের বিভিন্ন ডেটা সেন্টার থেকে অটোমেটেড ও ম্যানুয়াল টেস্ট চালায়। তারা বাংলাদেশি মোবাইল নম্বরে পাঠানো এসএমএস ওটিপি (SMS OTP) গ্রহণ করতে পারবে না।
- **সমাধান:** প্রোডাকশন ব্যাকএন্ডে একটি নির্দিষ্ট টেস্ট অ্যাকাউন্ট ও ফিক্সড ওটিপি বাধ্যতামূলকভাবে সক্রিয় রাখুন:
  - **Phone:** `01700000000` (বা আপনার নির্ধারিত টেস্ট নম্বর)
  - **Fixed OTP:** `123456`
  - এই ক্রেডেনশিয়ালটি প্লে কনসোলের **App Access** সেকশনে দিতে হবে।

### ৪. লাইভ ওয়েব পেজসমূহ (ডোমেইন সামঞ্জস্যতা)
গুগল পলিসি অনুযায়ী দুটি পাবলিক HTTPS লিঙ্ক প্রস্তুত থাকতে হবে:
- **Privacy Policy URL:** `https://jadubazar.com/privacy-policy`
- **Account Deletion Request URL:** `https://jadubazar.com/delete-account`
> [!TIP]
> ব্যাকএন্ড API ডোমেইন (`jaduerp.aamardokan.online`) এবং পলিসি সাইটের ডোমেইন যদি মূল ব্র্যান্ড `jadubazar.com`-এর সাথে মিল রেখে সাজানো যায় (যেমন: `api.jadubazar.com`), তবে রিভিউয়ারদের কাছে বিশ্বাসযোগ্যতা অনেক বৃদ্ধি পায়।

---

## 3. ফেজ ১: কোডবেজ ফিক্স ও পারমিশন ছাঁটাই

### পদক্ষেপ ১.১: `app.json` থেকে অপ্রয়োজনীয় পারমিশন ছাঁটাই
`app.json`-এর `android.permissions` সেকশন থেকে `CALL_PHONE`, `READ_CONTACTS`, এবং `RECORD_AUDIO` সম্পূর্ণরূপে মুছে দিন।

সংশোধিত `app.json` কনফিগারেশন:
```json
"android": {
  "package": "com.jadubazar.app",
  "adaptiveIcon": {
    "backgroundColor": "#FFBE00",
    "foregroundImage": "./assets/icon.png"
  },
  "predictiveBackGestureEnabled": false,
  "permissions": [
    "ACCESS_FINE_LOCATION",
    "ACCESS_COARSE_LOCATION",
    "CAMERA",
    "POST_NOTIFICATIONS"
  ]
}
```

### পদক্ষেপ ১.২: নিরাপদ ফোন কল ফ্লো (`Linking.openURL`)
Android 11+ (API 30+) এ Package Visibility বিধিনিষেধের কারণে `Linking.canOpenURL('tel:...')` অনেক সময় ফলস নেগেটিভ (`false`) রিটার্ন করে ডায়াল কল ব্লক করে দেয়। তাই সরাসরি `try/catch` বা `.catch()` দিয়ে `Linking.openURL()` কল করাই সেরা প্র্যাকটিস:

```typescript
import { Linking, Alert } from 'react-native';

export const safeMakeCall = async (phoneNumber: string, isBangla: boolean = false) => {
  if (!phoneNumber) {
    Alert.alert(isBangla ? 'ত্রুটি' : 'Error', isBangla ? 'ফোন নম্বর পাওয়া যায়নি।' : 'Phone number not found.');
    return;
  }
  
  const cleanNumber = phoneNumber.replace(/[^0-9+]/g, '');
  const url = `tel:${cleanNumber}`;

  try {
    await Linking.openURL(url);
  } catch (err) {
    console.warn('Dialer opening failed:', err);
    Alert.alert(
      isBangla ? 'কল করা যায়নি' : 'Unable to Call',
      isBangla ? `অনুগ্রহ করে সরাসরি ডায়াল করুন: ${cleanNumber}` : `Please manually dial: ${cleanNumber}`
    );
  }
};
```

### পদক্ষেপ ১.৩: Target SDK ও `expo-build-properties`
গুগল প্লে স্টোরে নতুন অ্যাপ আপলোড করার জন্য সর্বনিম্ন Target API Level ৩২/৩৪/৩৫ প্রয়োজন হয়। যদি এক্সপো প্রি-বিল্ডে কাস্টম টার্গেট এসডিকে নিয়ন্ত্রণ করতে চান, তবে `expo-build-properties` প্লাগইন ব্যবহার করা যায়:

```bash
npx expo install expo-build-properties
```
`app.json`-এর `plugins` সেকশনে:
```json
[
  "expo-build-properties",
  {
    "android": {
      "compileSdkVersion": 35,
      "targetSdkVersion": 35,
      "buildToolsVersion": "35.0.0"
    }
  }
]
```

### পদক্ষেপ ১.৪: ফাইনাল Merged Manifest পরীক্ষা (Must-Check)
কিছু এক্সপো বা থার্ড-পার্টি প্লাগইন ব্যাকগ্রাউন্ডে নিজস্ব পারমিশন ইনজেক্ট করে দিতে পারে। তাই AAB বিল্ড তৈরি হওয়ার পর অবশ্যই যাচাই করুন যে `CALL_PHONE` বা `READ_CONTACTS` ঢুকে যায়নি:

- **লোকাল বিল্ডের ক্ষেত্রে ফাইলটি দেখুন:**  
  `android/app/build/intermediates/merged_manifests/release/AndroidManifest.xml`
- অথবা টার্মিনালে সার্চ করুন:
  ```powershell
  Get-Content android\app\build\intermediates\merged_manifests\release\AndroidManifest.xml | Select-String -Pattern "CALL_PHONE|READ_CONTACTS|RECORD_AUDIO"
  ```
  *(আউটপুট সম্পূর্ণ ফাঁকা থাকা উচিত)*

---

## 4. ফেজ ২: প্লে স্টোর গ্রাফিক্স, কপিরাইটিং ও মেটাডাটা

### ১. মেটাডাটা (Title & Description)

- **App Name (সর্বোচ্চ ৩০ অক্ষর):**
  - ❌ `JaduBazar: Online Grocery & Pharmacy` (৩৬ অক্ষর – রিজেক্ট হবে)
  - ✅ **সঠিক:** `JaduBazar: Grocery & Pharmacy` (২৯ অক্ষর – পারফেক্ট)
- **Short Description (সর্বোচ্চ ৮০ অক্ষর):**
  - `Order fresh groceries, daily essentials, and medicines fast at JaduBazar.` (৭৩ অক্ষর)
- **Full Description (সর্বোচ্চ ৪০০০ অক্ষর):**
  - JaduBazar-এর সম্পূর্ণ ফিচার তালিকা: তাজা শাকসবজি, মাছ-মাংস, গ্রোসারি আইটেম, প্রেসক্রিপশন অনুযায়ী নির্ভরযোগ্য ওষুধ ডেলিভারি, লাইভ রাইডার ট্র্যাকিং, ক্যাশ অন ডেলিভারি ও ডিজিটাল পেমেন্ট সুবিধা।

### ২. গ্রাফিক্স স্পেসিফিকেশন

| অ্যাসেট | সাইজ ও ফরম্যাট | গুরুত্বপূর্ণ নিয়ম |
| :--- | :--- | :--- |
| **High-Res App Icon** | `512 x 512 px`, 32-bit PNG, অনূর্ধ্ব 1 MB | **পুরো স্কোয়ার (Square)** রাখুন। নিজে থেকে কোণা গোল করবেন না (Google নিজ থেকে squircle মাস্ক বসাবে)। এতে আলফা/ট্রান্সপারেন্সি অনুমোদিত। |
| **Feature Graphic** | `1024 x 500 px`, JPG বা 24-bit PNG, অনূর্ধ্ব 15 MB | **কোনো আলফা বা স্বচ্ছ ব্যাকগ্রাউন্ড থাকা যাবে না (No Alpha Channel)**। JaduBazar ব্যানার ও মূল স্লোগান সম্বলিত আকর্ষণীয় ব্যানার। |
| **Phone Screenshots** | সর্বনিম্ন ২টি (প্রস্তাবিত ৪-৮টি), 16:9 বা 18:9 (যেমন: `1080 x 2400 px`), PNG/JPG | হোমপেজ, প্রোডাক্ট ক্যাটালগ, প্রেসক্রিপশন আপলোড, কার্ট চেকআউট, এবং লাইভ ট্র্যাকিং ম্যাপের স্পষ্ট স্ক্রিনশট। |

---

## 5. ফেজ ৩: প্রোডাকশন বিল্ড (AAB তৈরি ও Keystore ব্যাকআপ)

### অটোমেটিক ভার্সনিং (`autoIncrement`):
আপনার `eas.json` ফাইলে ইতিমধ্যে:
```json
"cli": {
  "appVersionSource": "remote"
},
"production": {
  "autoIncrement": true
}
```
সেট করা আছে। এর ফলে প্রতিবার ক্লাউড বিল্ড নেওয়ার সময় এক্সপো সার্ভার স্বয়ংক্রিয়ভাবে `versionCode` ১ করে বাড়িয়ে দেবে (হাতে বাড়ানো লাগবে না)।

---

### বিল্ড পদ্ধতি ১: EAS Cloud Build (প্রস্তাবিত)

```powershell
# ১. EAS CLI ইনস্টল (যদি আগে না করা থাকে)
npm install -g eas-cli

# ২. Expo অ্যাকাউন্টে লগইন
eas login

# ৩. প্রোডাকশন AAB বিল্ড শুরু
eas build --platform android --profile production
```
বিল্ড শেষ হলে টার্মিনালে ডাউনলোড লিঙ্ক পাওয়া যাবে, যেখান থেকে সরাসরি প্রোডাকশন `.aab` ফাইল ডাউনলোড করা যাবে।

#### 🔑 EAS Keystore ব্যাকআপ রাখা (অত্যন্ত জরুরি):
EAS ক্লাউডে বিল্ড তৈরির সময় একটি সাইনিং কী (Android Keystore) স্বয়ংক্রিয়ভাবে জেনারেট হয়। এটি হারিয়ে গেলে ভবিষ্যতে আপডেট দেওয়া অসম্ভব হয়ে যাবে। তাই এটি ব্যাকআপ করে রাখুন:
```powershell
eas credentials
```
মেনু থেকে: `Android` -> `production` -> `Keystore: Manage everything related to your signing credentials` -> **`Download Keystore`** নির্বাচন করে আপনার পিসিতে ও নিরাপদ ক্লাউড ড্রাইভে সংরক্ষণ করুন।

---

### বিল্ড পদ্ধতি ২: নিজস্ব পিসিতে লোকাল গ্র্যাডল বিল্ড (অফলাইন)

১. **Release Keystore তৈরি:**
```powershell
keytool -genkeypair -v -keystore android/app/jadubazar-release-key.keystore -alias jadubazar-key-alias -keyalg RSA -keysize 2048 -validity 10000
```
> [!CAUTION]
> এই keystore ফাইল এবং পাসওয়ার্ড অন্তত ৩টি ভিন্ন সুরক্ষিত স্থানে ব্যাকআপ রাখুন (Google Drive, Password Manager, ইত্যাদি)। এটি হারালে প্লে স্টোর থেকে অ্যাপ ডিলিট করা ছাড়া কোনো উপায় থাকে না।

২. **`android/gradle.properties` ফাইলে যুক্ত করুন:**
```properties
MYAPP_UPLOAD_STORE_FILE=jadubazar-release-key.keystore
MYAPP_UPLOAD_KEY_ALIAS=jadubazar-key-alias
MYAPP_UPLOAD_STORE_PASSWORD=আপনার_নির্ধারিত_পাসওয়ার্ড
MYAPP_UPLOAD_KEY_PASSWORD=আপনার_নির্ধারিত_পাসওয়ার্ড
```

৩. **AAB বান্ডেল কমান্ড:**
```powershell
cd android
./gradlew bundleRelease
```
ফাইল লোকেশন: `android/app/build/outputs/bundle/release/app-release.aab`

---

## 6. ফেজ ৪: Google Play Console সেটআপ ও পলিসি ডিক্লারেশন

[Google Play Console](https://play.google.com/console)-এ লগইন করে **Create App** চাপুন:
- **App Name:** `JaduBazar: Grocery & Pharmacy`
- **Default Language:** English (United States)
- **App or Game:** App
- **Free or Paid:** Free

এরপর ড্যাশবোর্ডের বাম পাশের মেনু থেকে **App Content**-এর প্রতিটি ফর্ম সতর্কতার সাথে পূরণ করুন:

### ১. App Access (টেস্ট একাউন্ট লগইন তথ্য)
- সিলেক্ট করুন: **"All or some functionality is restricted"**
- **Add credential:**
  - *Account name / Instructions:* `Reviewer Demo Login`
  - *Phone / Username:* `01700000000`
  - *Password / Static OTP:* `123456`
  - *Remarks:* `Use this test number and static OTP to verify home catalog, medicine prescription ordering, and checkout flows without requiring real SMS.`

### ২. Health Apps Declaration (নতুন ও অত্যন্ত গুরুত্বপূর্ণ)
JaduBazar-এ প্রেসক্রিপশন ও ফার্মেসি সেবা থাকায় এটি পূরণ বাধ্যতামূলক:
- **Does your app provide health features?** -> **Yes**
- **Category:** **Medicine and treatment management / Pharmacy delivery services** (Non-clinical e-commerce).
- ঘোষণা করুন যে অ্যাপটি কোনো চিকিৎসা পরামর্শ দেয় না, এটি শুধুমাত্র লাইসেন্সপ্রাপ্ত অংশীদার ফার্মেসি থেকে অনুমোদিত ওষুধ অর্ডারের প্ল্যাটফর্ম।

### ৩. Financial Features Declaration
- সিলেক্ট করুন: **"My app provides financial features"** -> নির্বাচন করুন: **"E-commerce store that accepts electronic payments for physical goods/services"** (bKash/Nagad/Cards integration).

### ৪. Advertising ID (বিজ্ঞাপন সংক্রান্ত ঘোষণা)
- আপনার অ্যাপে কোনো অ্যাড নেটওয়ার্ক (যেমন: AdMob) না থাকলেও গুগলের নতুন নিয়মে ফর্মটি সাবমিট করতে হয়:
- নির্বাচন করুন: **No** (The app does not use Advertising ID for advertising/marketing).

### ৫. Ads
- নির্বাচন করুন: **"No, my app does not contain ads"**.

### ৬. Target Audience and Content
- টার্গেট বয়স: **18 and above** (যেহেতু আর্থিক লেনদেন ও ওষুধ ক্রয় জড়িত)।
- **Appeal to children:** No.

---

## 7. ফেজ ৫: সম্পূর্ণ Data Safety ফর্ম উত্তরপত্র

Data Safety ফর্মে ভুল বা অসম্পূর্ণ তথ্য দেওয়া বর্তমান গুগল প্লে স্টোরের সবচেয়ে বড় রিজেকশন কারণ। JaduBazar-এর জন্য নিচের তালিকা অনুযায়ী নিখুঁতভাবে ফর্ম পূরণ করুন:

| ডেটা ক্যাটাগরি | স্পেসিফিক ডেটা টাইপ | কেন নেওয়া হয়? (Purpose) | ডেটা কি শেয়ার হয়? |
| :--- | :--- | :--- | :--- |
| **Location** | Approximate & Precise Location | **App Functionality:** ডেলিভারি অ্যাড্রেস নিশ্চিত করা এবং লাইভ রাইডার লোকেশন দেখানোর জন্য। | No (Third-party শেয়ার হয় না) |
| **Personal Info** | Name, Email Address, Phone Number, Physical Address | **App Functionality & Account Management:** অ্যাকাউন্ট তৈরি, অর্ডার কনফার্মেশন ও পার্সেল ডেলিভারির জন্য। | No |
| **Health & Fitness** | **Health Info** (Prescription details / Medicine list) | **App Functionality:** প্রেসক্রিপশন যাচাই ও সঠিক ওষুধ সরবরাহের জন্য। | No |
| **Financial Info** | **Purchase History** (Order invoices, total amount, payment method) | **App Functionality & Fraud Prevention:** অর্ডারের রসিদ, চালান তৈরি ও হিসাব সংরক্ষণের জন্য। | No |
| **Photos & Videos** | Photos (Prescription images, profile avatar) | **App Functionality:** প্রেসক্রিপশন আপলোড এবং কাস্টমার প্রোফাইল ছবি যুক্ত করার জন্য। | No |
| **App Info & Performance** | Crash logs, Diagnostics, Performance data (যদি Sentry/Firebase/Analytics থাকে) | **Analytics & App Performance:** অ্যাপের কারিগরি ত্রুটি ও ক্র্যাশ দূর করার জন্য। | Shared (Firebase/Crashlytics SDK) |
| **Device or other IDs** | Device ID / Expo Push Token | **App Functionality:** পুশ নোটিফিকেশন অ্যালার্ট ও সেশন সিকিউরিটির জন্য। | Shared (Expo Push / Google FCM) |

### অতিরিক্ত সুরক্ষা ডিক্লারেশন:
- **Data Encrypted in Transit?** -> **Yes** (HTTPS/TLS এর মাধ্যমে এনক্রিপ্ট হয়ে সার্ভারে যায়)।
- **Data Deletion Request?** -> **Yes**, ব্যবহারকারী `https://jadubazar.com/delete-account` বা অ্যাপের ভেতর থেকে অ্যাকাউন্ট ও যাবতীয় ডেটা মুছে ফেলার আবেদন করতে পারেন।

---

## 8. ফেজ ৬: গুগল সাইন-ইন Dual SHA-1 ফিক্স

JaduBazar অ্যাপে `@react-native-google-signin/google-signin` প্যাকেজ রয়েছে। গুগল সাইন-ইন সচল রাখতে **দুটি ভিন্ন SHA-1 কী** গুগল ক্লাউড কনসোলে যোগ করতে হবে:

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Upload Key SHA-1 (EAS / Local Keystore)                  │
│    -> ব্যবহৃত হয়: Development, Preview APK & Internal Tests │
├─────────────────────────────────────────────────────────────┤
│ 2. Play App Signing Key SHA-1 (Google Cloud Key)            │
│    -> ব্যবহৃত হয়: Play Store থেকে ডাউনলোড করা রিলিজ অ্যাপে  │
└─────────────────────────────────────────────────────────────┘
```

### ধাপসমূহ:
1. **Google Play Console**-এ যান -> **App Integrity** -> **Play App Signing**।
2. **App signing key certificate** এর **SHA-1 fingerprint** কপি করুন।
3. আপনার লোকাল বা EAS বিল্ডের **Upload key certificate** এর **SHA-1 fingerprint**-ও কপি করুন।
4. [Google Cloud Console](https://console.cloud.google.com/)-এ যান -> আপনার প্রজেক্ট ওপেন করুন -> **APIs & Services** -> **Credentials**।
5. **Android Client ID** সেকশনে গিয়ে দুটি ক্লায়েন্ট আইডি বা একই আইডি-তে দুটি আলাদা ফিঙ্গারপ্রিন্ট যোগ করুন (প্যাকেজ নেম: `com.jadubazar.app`)।
6. যদি Firebase Authentication ব্যবহার করেন, তবে Firebase Console -> Project Settings -> General-এ গিয়ে দুটি SHA-1 যোগ করুন এবং নতুন `google-services.json` ডাউনলোড করে প্রোজেক্টে রিপ্লেস করুন।

---

## 9. ফেজ ৭: ক্লোজড টেস্টিং ও প্রোডাকশন রিলিজ

### পার্সোনাল অ্যাকাউন্টের ক্ষেত্রে (টানা ১৪ দিন টেস্টিং শর্ত):
গুগলের ২০২৩ পরবর্তী পলিসি অনুযায়ী ব্যক্তিগত অ্যাকাউন্টে অ্যাপ সরাসরি প্রোডাকশনে যায় না:

1. **Closed Testing Track তৈরি:** Play Console -> **Testing** -> **Closed testing** -> **Create track**।
2. **টেস্টার সংখ্যা:** আপনার প্লে কনসোল ড্যাশবোর্ডে যে সংখ্যা চাওয়া হবে (গুগলের পলিসি অনুযায়ী সাধারণত ১২ থেকে ২০ জন টেস্টার) সেই সংখ্যক জিমেইল অ্যাড্রেস নিয়ে একটি ইমেইল লিস্ট তৈরি করুন।
3. **AAB আপলোড:** আপনার তৈরি করা প্রোডাকশন `.aab` ফাইলটি আপলোড করুন।
4. **Send changes for review** চাপুন।
5. গুগল টেস্ট ট্র্যাকটি অ্যাপ্রুভ করার পর টেস্টারদের কাছে অপ্ট-ইন লিংক (`Join on the web` বা `Join on Android`) পাঠান।
6. **বাধ্যতামূলক শর্ত:** নির্ধারিত সংখ্যক টেস্টারকে অ্যাপটি ফোনে ইনস্টল করে **একটানা ১৪ দিন** ডিভাইসে রাখতে হবে এবং নিয়মিত ওপেন করে দেখতে হবে।
7. ১৪ দিন অতিবাহিত হলে প্লে কনসোল ড্যাশবোর্ডে **"Apply for production"** বাটনটি সক্রিয় হবে। তখন ফাইনাল প্রোডাকশনের জন্য আবেদন করা যাবে।

*(নোট: কোম্পানি/Organization অ্যাকাউন্টে এই অপেক্ষার প্রয়োজন নেই, সরাসরি Production ট্র্যাকে সাবমিট করা যায়।)*

---

## 10. ফেজ ৮: EAS Submit দিয়ে অটোমেটিক প্লে-স্টোর আপলোড

বারবার ব্রাউজারে ঢুকে ম্যানুয়ালি AAB আপলোড করার ঝামেলা এড়াতে EAS CLI-এর `submit` কমান্ড ব্যবহার করতে পারেন:

### ১. গুগল সার্ভিস অ্যাকাউন্ট কী তৈরি:
1. Google Cloud Console-এ যান -> **IAM & Admin** -> **Service Accounts**।
2. একটি সার্ভিস অ্যাকাউন্ট তৈরি করুন এবং রোল দিন **Service Account User**।
3. Google Play Console -> **API access**-এ গিয়ে উক্ত সার্ভিস অ্যাকাউন্টকে অ্যাড করে **Admin** বা **Release manager** পারমিশন দিন।
4. Google Cloud থেকে সার্ভিস অ্যাকাউন্টের একটি **JSON Key** ডাউনলোড করুন (যেমন: `play-service-account.json`)।

### ২. কমান্ডের মাধ্যমে সাবমিট:
```powershell
eas submit --platform android --path ./android/app/build/outputs/bundle/release/app-release.aab
```
অথবা সরাসরি ক্লাউড বিল্ড থেকেই সাবমিট করতে:
```powershell
eas build --platform android --profile production --auto-submit
```

---

## 11. সাধারণ ভুল, রিজেকশন প্রতিরোধ ও জরুরি চেকলিস্ট

| সম্ভাব্য রিজেকশন কারণ | কিভাবে প্রতিরোধ করবেন? |
| :--- | :--- |
| **রিভিউয়ার লগইন করতে না পারা** | ব্যাকএন্ডে টেস্ট নম্বর `01700000000` এবং ওটিপি `123456` ২৪ ঘণ্টা ওপেন রাখুন। |
| **অপ্রয়োজনীয় পারমিশন রিকুয়েস্ট** | `CALL_PHONE`, `READ_CONTACTS`, `RECORD_AUDIO` কোড ও ম্যানিফেস্টে যেন একেবারেই না থাকে। |
| **প্রাইভেসি পলিসি অসম্পূর্ণ থাকা** | পলিসিতে স্পষ্ট লিখতে হবে: কোন ডেটা নেওয়া হচ্ছে, কেন নেওয়া হচ্ছে, কতদিন ডেটা রাখা হয় এবং ডিলিট করার নিয়ম কী। |
| **অ্যাকাউন্ট ডিলিটেশন লিঙ্ক মিসিং** | অ্যাপে এবং ওয়েব পেজে ইউজারদের নিজস্ব ডেটা রিমুভ করার ব্যবস্থা নিশ্চিত করুন। |
| **ক্র্যাশ বা লোডিং আটকে যাওয়া** | প্রোডাকশন ব্যাকএন্ড API (`jaduerp.aamardokan.online`) যেন হাই-ট্রাফিকে ডাউন না হয় এবং SSL সার্টিফিকেট কার্যকর থাকে। |
| **গুগল সাইন-ইন না চলা** | ক্লাউড কনসোলে Play App Signing Key-এর SHA-1 যোগ না থাকলে সরাসরি এরর ১০ আসবে। |

---

### 🏁 ফাইনাল চেকলিস্ট (Submitting Checklist):
- [ ] অ্যাপের নাম ২৯ অক্ষরে চূড়ান্ত: `JaduBazar: Grocery & Pharmacy`
- [ ] `app.json` থেকে `CALL_PHONE`, `READ_CONTACTS`, `RECORD_AUDIO` মুছে ফেলা হয়েছে
- [ ] `safeMakeCall()` ফাংশনে সরাসরি `Linking.openURL('tel:...').catch()` ব্যবহৃত হয়েছে
- [ ] Merged Manifest-এ কোনো অতিরিক্ত পারমিশন নেই
- [ ] ৫১২x৫১২ স্কয়ার আইকন (নিজে রাউন্ড না করা) এবং ১০২৪x৫০০ ব্যানার প্রস্তুত
- [ ] ৪-৮টি আকর্ষণীয় স্ক্রিনশট রেডি
- [ ] DGDA ড্রাগ লাইসেন্স ও হেলথ অ্যাপ ডিক্লারেশন প্রস্তুত
- [ ] লাইভ প্রাইভেসি পলিসি ও অ্যাকাউন্ট ডিলিটেশন পেজ প্রস্তুত
- [ ] ব্যাকএন্ডে ফিক্সড ওটিপি ও টেস্ট ইউজার চালু
- [ ] EAS Credentials বা লোকাল Keystore সুরক্ষিতভাবে একাধিক স্থানে ব্যাকআপ রাখা হয়েছে
- [ ] Google Cloud Console-এ Upload Key ও Play Signing Key উভয়ের SHA-1 এন্ট্রি করা হয়েছে
- [ ] `.aab` ফাইল সফলভাবে তৈরি ও প্লে কনসোলে আপলোড করা হয়েছে
