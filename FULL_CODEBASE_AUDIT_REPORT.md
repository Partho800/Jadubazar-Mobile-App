# JaduBazar Customer App — Full Codebase Audit Report (A to Z)

**Repository:** `d:\jaduBazar-Customer-App-main`  
**Stack:** React Native `0.88.0` · Expo `~58.0.19` · TypeScript `~6.0.3` · Redux Toolkit `^2.13.0` · React Navigation `^7.x` · NativeWind `^4.2.7`  
**Audit Scope:** 100% of `src/` (**218 files**, **59,303 lines** of `.ts`/`.tsx`/`.js`/`.jsx`), root configs (`app.json`, `eas.json`, `package.json`, `tsconfig.json`, `metro.config.js`, `babel.config.js`, `tailwind.config.js`, `index.ts`, `App.tsx`, `.env`, `.gitignore`), and Android native configs (`android/app/build.gradle`, `AndroidManifest.xml`).

---

## 1. Executive Summary & Health Scorecard

`npx tsc --noEmit` exits with **0 errors** (`strict: true`), and the app covers an ambitious multi-vertical commerce platform (Ecommerce, Grocery, Food Delivery, Pharmacy, Services) with live API integration, WebSocket real-time updates, push notifications, bilingual EN/BN support, and dark/light theming.

However, the codebase suffers from **critical security exposures**, **high-severity functional bugs in checkout/payment/tracking**, **architectural fragmentation** (competing state and API layers), and **heavy dead-code / copy-paste bloat** (~50+ unused component files and 3,000+ line monolithic screens).

| Category | Status | Key Metrics / Findings |
|---|---|---|
| **TypeScript Build** | 🟢 Compiles | `npx tsc --noEmit` exits `0`, but **755** `: any` / `as any` / `<any>` usages in `src/` |
| **Security & Privacy** | 🔴 Critical | Plaintext `EXPO_PUBLIC_API_SECRET` in `eas.json` & `.env`; unencrypted tokens/PII in `AsyncStorage`; client-trusted fake payment callback; WebView HTML/JS & PDF HTML injection risks |
| **Core Flows (Cart/Checkout/Orders)** | 🔴 High Risk | Double-navigation + cart-clear-on-failure in `CheckoutScreen`; broken WebView map updates; `bookService` drops request body; `SET_DEFAULT` HTTP method mismatch |
| **Architecture & State** | 🟠 Fragmented | 3 overlapping state systems (RTK + custom pub/sub `*Store.ts` + React Contexts) and 2 competing API layers (`client.ts`/`services/*` vs `rtk/*`) |
| **Code Quality & Maintainability** | 🟠 Needs Refactor | **121** `console.*` calls; 8 monolithic files (1,271–3,284 lines); ~50+ unused files & 7 identical 265-line clones |
| **Performance** | 🟡 Moderate Risk | 0 `FlatList` usage across 85 vertical components; 6/9 Contexts unmemoized; N+1 order image waterfall; un-debounced search |

---

## 2. Build, Root Config & Native Android Audit

### Findings
1. **Plaintext API Secrets in `eas.json` & `.env` (`eas.json:20-24, 33-37, 46-50`):**
   - `EXPO_PUBLIC_API_SECRET` and `API_SECRET_KEY` are hardcoded in plaintext inside `eas.json` across `preview`, `preview-simulator`, and `production` profiles.
   - Any `EXPO_PUBLIC_*` variable is inlined into the client JS bundle by Expo and can be extracted from the `.apk`/`.aab`.
   - `.env` is properly ignored by `.gitignore:31` and untracked in git, and uses `https://` / `wss://` endpoints.
2. **Android Release Signing & Backup (`android/app/build.gradle:115`, `AndroidManifest.xml:19`):**
   - `buildTypes.release` uses `signingConfig signingConfigs.debug` (`debug.keystore`), and `minifyEnabled` defaults to `false` (`build.gradle:69, 118`).
   - `AndroidManifest.xml:19` sets `android:allowBackup="true"`, allowing ADB backups of unencrypted app storage.
   - `AndroidManifest.xml:9` includes `SYSTEM_ALERT_WINDOW` permission.
   - A 71.9 MB `JaduBazar-v1.0.0.aab` artifact is sitting in the repository root.
3. **Entrypoint & Bundler (`index.ts`, `metro.config.js`, `babel.config.js`, `app.json`):**
   - `metro.config.js:19` enables `inlineRequires: true` for faster cold starts.
   - `index.ts:20` uses `cssInterop(Ionicons as any, ...)`.
   - `App.tsx:74` mounts `<NavigationContainer ref={navigationRef}>` with **no `linking` configuration**, even though `app.json:5` and `AndroidManifest.xml:33` declare the `jadubazar://` scheme.

---

## 3. Critical & High-Severity Security Findings

1. **Client-Trusted Payment Bypass & Fake Success (`src/components/Checkout/PaymentGatewayModal.tsx:145-166`, `src/api/rtk/paymentApi.ts:110-121, 156-168`):**
   - `PaymentGatewayModal` does **not** load a real bKash/Nagad/SSLCommerz WebView. It is a simulated 3-step native modal that only checks input length (`otpCode.length >= 4` despite saying 6-digit OTP; `pinCode.length >= 4`), generates a random `BNK-*` ID, hardcodes `status: 'success'`, swallows all API errors in `catch {}`, and unconditionally invokes `onSuccess` after 1,200ms.
   - `paymentApi.ts` also catches errors in `initiatePayment` and `paymentCallback` and returns `{ success: true }` / `paymentStatus: 'paid'`.
   - Raw card numbers (`cardNumber`), `cardCvv`, and `pinCode` are held in React component state, while L565 claims `"256-Bit SSL Encrypted & 100% Secure Transaction"`.
2. **Plaintext Token & PII Storage (`src/storage/storage.ts`, `src/context/UserContext.tsx`):**
   - `auth_token`, `auth_user`, `jadubazar_user_profile`, and `user_cache_${email|phone}` are stored unencrypted in `AsyncStorage` / `window.localStorage` instead of `expo-secure-store`.
   - `UserContext.tsx:356-389` (`logoutUser`) removes `jadubazar_is_logged_in`, `jadubazar_user_profile`, `auth_token`, and `auth_user`, but **never clears `user_cache_${email}` / `user_cache_${phone}`**.
3. **Deterministic Google Auth Fallback Password (`src/screens/Auth/Login/LoginScreen.tsx:99, 124-166`):**
   - If `/auth/google` fails, `LoginScreen` falls back to `loginMutation`/`registerMutation` using a predictable password: ``JGB_GoogleAuth@${cleanEmail}``.
4. **WebView & PDF HTML/JS Injection Risks:**
   - `src/screens/Orders/LiveTrackingMapScreen.tsx:311, 315, 317, 470, 480, 494` interpolates `customerInfo.address`, `hubInfo.name`, and `riderInfo.name` into inline HTML/JS `<script>` with only single-quote escaping (`originWhitelist={['*']}`, `javaScriptEnabled={true}`).
   - `src/utils/invoiceDownload.ts:68-74, 249-259, 307` interpolates customer names, phones, addresses, and item names into printable HTML without HTML escaping.
5. **JWT in WebSocket Query String (`src/api/websocketClient.ts:34-35`):**
   - Sends `?token=<jwt>` in the WebSocket URL query string, which can be logged by proxies/load balancers.
6. **Hardcoded Developer Email Fallback (`src/components/common/Header/AccountSideDrawer.tsx:90-91`):**
   - Falls back to `'Raju'` and `'parthosamadder00@gmail.com'` when user fields are missing.

---

## 4. API, Networking & Real-Time Layer (`src/api/`, `src/services/`)

### Architecture & Duplication
The app maintains **two competing API layers** with inconsistent behavior and cross-layer coupling:
- **Layer A (`src/api/client.ts` + `src/api/services/*`):** Custom `fetch` wrapper with a 12s `AbortController` timeout, 401 token purge, and ERP 200-OK body-error detection (`success === false`, `status === 'error'`).
- **Layer B (`src/api/rtk/baseApi.ts` + 16 RTK slices):** `fetchBaseQuery` with **no timeout**, **no 401 purge**, and **no global 200-OK error check**.
- **Hybrid Coupling:** `retailApi.ts:22-32`, `foodApi.ts:84-94`, `pharmacyApi.ts:75-85`, and `reviewApi.ts:12-50` wrap `services/*` inside RTK `queryFn`.

### Specific Bugs & Gaps
- **Dropped Request Body (`src/api/rtk/servicesApi.ts:109-115`):** `bookService` accepts `payload` in `query: (payload) => ({ url: ..., method: 'POST' })` and **never passes `body: payload`**.
- **HTTP Method Mismatch (`src/api/rtk/addressApi.ts:69` vs `src/api/services/address.service.ts:359`):** `SET_DEFAULT` uses `POST` in RTK vs `PATCH` in `address.service.ts`.
- **Dead `requiresAuth` Flag (`src/api/client.ts:14, 21`):** Destructured and ignored; Bearer token is attached to every request whenever present.
- **Incomplete 401 Handling (`src/api/client.ts:99-106`, `baseApi.ts`):** `client.ts` purges storage keys on 401 (except login/register) but does not reset Redux `authSlice` / RTK cache (`baseApi.util.resetApiState()`) or redirect to Login. `baseApi.ts` has no 401/403 handling at all. No token refresh flow exists.
- **Silent Fake Successes:** `uploadApi.ts:96-103`, `upload.service.ts:91-98`, `wishlistApi.ts:121-207`, `address.service.ts:211-233, 298-320, 334-348, 363-380`, and `review.service.ts:291-298` catch errors and return mocked/local success.
- **N+1 Waterfall (`src/api/rtk/orderApi.ts:127-209`):** `getOrders` fires up to 12 `GET /orders/:id` calls plus `GET /retail/products?limit=100` whenever order items lack images.
- **WebSocket Reconnect-after-Disconnect (`src/api/websocketClient.ts:72-76, 133-142`):** `disconnect()` calls `this.ws.close()`, which asynchronously triggers `onclose` -> `scheduleReconnect()`. `onmessage` also lacks per-handler `try/catch`, and there is no heartbeat/ping-pong.
- **Push Notifications (`src/services/pushNotificationService.ts`):**
  - `getOrGenerateDeviceToken` (`L75-102`) caches a synthetic `fcm_${Platform.OS}_*` token in `storage` if native token fetch fails, preventing future real token registration.
  - `registerDevicePushToken` (`L115-176`) uses raw `fetch` (no timeout) and does not ensure `/api/ecommerce` is appended like `client.ts`/`baseApi.ts`.
  - `setupNotificationListeners` (`L206-221`) lacks cleanup, cold-start tap handling (`getLastNotificationResponseAsync`), foreground listeners, and token rotation listeners.
- **Dead API Code:** `src/api/services/catalog.service.ts` (0 imports), `uploadApi.ts` (`useUploadImageMutation`), `notificationApi.ts` (`useRegisterPushTokenMutation`), `authApi.ts` (`useCheckConnectionQuery`, `useGetMeQuery`, `useLazyGetMeQuery`, `useUpdateProfileMutation`), `servicesApi.ts` (`useBookServiceMutation`).

---

## 5. State, Storage, Navigation, Contexts & Utils (`src/store/`, `src/navigation/`, `src/context/`, `src/utils/`)

### State Management & Storage
- **Tri-Layered State:**
  - `cartStore` (`src/store/cartStore.ts`) and `wishlistStore` (`src/store/wishlistStore.ts`) are the **active sources of truth**, mirroring one-way into Redux (`cartSlice`, `wishlistSlice`) via `hydrateCart`/`hydrateWishlist`.
  - `UserContext` (`src/context/UserContext.tsx`) is the **active source of truth** for auth/profile, duplicating state into React state, `globalIsLoggedIn`, `storage`, and Redux `authSlice`.
  - **Dead State Files:** `src/store/authStore.ts`, `src/store/userStore.ts`, `src/store/hooks.ts` (`useAppDispatch`, `useAppSelector`), and most slice actions (`cartSlice` `addItem`/`removeItem`/`updateQuantity`/`clearCart`, `wishlistSlice` `toggleWishlist`/`clearWishlist`) are unused.
- **Native Cold-Start Persistence Bug (`ThemeContext.tsx:14-17`, `LanguageContext.tsx:606-609`, `storage.ts:7-16`):**
  - `getItemSync` only checks `window.localStorage` and `inMemoryStorage` (never `AsyncStorage`). Neither `ThemeContext` nor `LanguageContext` calls async `storage.getItem()` in a `useEffect`, so saved theme and language preferences are **not restored on native mobile cold starts**.

### Navigation (`src/navigation/`)
- **Stale Types (`src/navigation/types.ts:1-7`):** `RootTabParamList` defines `{ Home, Wallet, Transactions, Notifications, Profile }` — completely mismatched with actual routes (`HomeTab`, `CategoriesTab`, `OffersTab`, `CartTab`, `SearchTab`, etc.). `navigationRef.ts:3` is typed as `<any>`.
- **Dead & Duplicate Routes:** `AuthNavigator.tsx` is dead code. `MainNavigator.tsx` has no auth gating and duplicates tab routes (`CheckoutTab`/`Checkout`, `OrdersTab`/`Orders`, `ProfileTab`/`Profile`, etc.).
- **Route Name Mismatch:** `MenuDrawerModal.tsx:150` and `AccountSideDrawer.tsx:150` navigate to `'Notifications'`, whereas `HomeStyleHeader.tsx:67` navigates to `'NotificationsTab'`.
- **`CustomTabBar.tsx`:** Only renders 5 of 12 registered tab routes; `MenuTab` logic (`L43-44, 113-114, 155, 177-180`) is unreachable.

### Contexts, Hooks & Utils
- **Unmemoized Context Providers:** 6 of 9 contexts (`UserContext`, `MenuDrawerContext`, `ThemeContext`, `ProductContext`, `ServiceContext`, `FlyToCartContext`) pass fresh inline `value={{ ... }}` objects on every render, causing unnecessary consumer re-renders.
- **Utils Bugs:**
  - `formatPrice.ts:9`: Strips `-` signs, formatting negative numbers as positive.
  - `groceryAdapter.ts:43, 78-79`: Uses `Math.random()` for missing IDs and `||` instead of `??` for `rating`/`reviewsCount` (overwriting `0` with `4.8`/`24`).
  - `permissionHelper.ts:49-70`: `requestMicrophonePermission` only checks Android and unconditionally returns `true` on iOS without requesting permission.
  - `AppText.tsx:76-83`: Maps Bangla non-bold text to `LiAdorNoirrit-SemiBold` instead of `Regular`.

---

## 6. Screens & Core Components Audit (`src/screens/`, `src/components/`)

### Major Functional Bugs Found
1. **Checkout Double-Navigation & Cart-Clear-on-Failure (`src/screens/Checkout/CheckoutScreen.tsx:840-871`):**
   - `handlePaymentSuccess` clears the cart and navigates to `OrderSuccessTab` inside `try`, and then **unconditionally clears the cart and navigates to `OrderSuccessTab` a second time outside `try/catch`** — even if `createOrderMutation` fails and shows an error Alert.
   - `CheckoutScreen.tsx:476-484` also applies hardcoded `JADUFIRST`/`JADU200` 20% discounts if `validateCouponMutation` fails, and hardcodes `deliveryCharge = 45` (`L261`) while `CartScreen.tsx:104` makes delivery free for `subtotal >= 1000`.
2. **WebView Map Full-Reload on Every GPS Poll (`OrderTrackingScreen.tsx:318-534`, `LiveTrackingMapScreen.tsx:303-572`):**
   - `miniMapHtml` and `mapHtml` include `liveGpsCoords` in their `useMemo` dependency arrays, forcing the entire `WebView` to reload every 3–4 seconds instead of letting `injectJavaScript('window.updateRiderPosition(...)')` update the marker smoothly.
3. **Unreachable Sort Modal & Stale Slider (`src/screens/Category/CategoryScreen.tsx:1044, 1085-1119, 1964-2045`):**
   - `setIsSortModalOpen(true)` is never called anywhere in the toolbar, making the Sort Modal unreachable. `PanResponder` price sliders capture initial min/max prices and hardcode track width `250`.
4. **No-Op Food Add-to-Cart (`src/components/FoodDelivery/FoodDeliveryPage.tsx:73-79`):**
   - `handleAddToCart` only calls `externalAddToCart` if provided and never calls `cartStore.addItem`.
5. **Booking Unavailable Service Slots (`src/components/Services/ServiceDetailView.tsx:98, 118, 426-473`):**
   - Computes `slot.available`, then ignores it in the UI (no `disabled`), allowing users to select and book unavailable slots. Also `parseFloat(...) || 500` overwrites `0` prices with `500`.
6. **Product Detail State & Fake Discount (`src/components/product/ProductDetailView.tsx:160, 529, 745-751`):**
   - `selectedSizeIndex` is never reset when switching products.
   - `discountBadge || '20% OFF'` displays a fake 20% discount ribbon on any product without a badge.
   - Wishlist toggle skips the `isLoggedIn` check (unlike Add to Cart / Buy Now).
7. **Wishlist Sync & Badge Bugs (`src/screens/Wishlist/WishlistScreen.tsx:46, 103-118, 370-374`):**
   - Always renders `"In Stock"` badge even when `!item.inStock`; never clears local `wishlistStore` if the API returns an empty array; `handleAddAllToCart` adds out-of-stock items.
8. **Mocked / Dead UI States:**
   - `ProfileScreen.tsx:155, 315-332`: `'notifications'` tab is dead (`setNotifications` is never called); `recentOrdersList` falls back to 2 hardcoded mock orders (`JB-716920`, `JB-285156`).
   - `OrdersScreen.tsx:92, 1160-1257`: Ignores `isOrdersLoading`; fallback tracking modal shows hardcoded `"Delivery agent Md. Karim is on the way"`.
   - `SupportChatFloatingButton.tsx`: Voice call modal has no WebRTC/VoIP audio stream (`isMuted`/`isSpeaker` are UI-only state; `callDuration` is a local `setInterval`).
   - `PrescriptionUploadModal.tsx:150, 174-176`: Missing validation for required `*` phone/age/address fields; falls back to embedding multi-MB base64 images directly in JSON if upload fails.
   - `AccountSideDrawer.tsx:74`: Returns `null` when closed, preventing its closing slide-out animation from ever running.
   - `CartScreen.tsx:145-152`: `validateCart` is fire-and-forget; navigation proceeds without awaiting validation.
   - `SearchScreen.tsx:98-109`: No input debouncing; ignores `isError`.

---

## 7. Code Duplication, Monoliths & Dead Code Inventory

### Monolithic Files (>1,000 lines)
| File | Lines | Size | Concern |
|---|---:|---:|---|
| `src/screens/Orders/OrderTrackingScreen.tsx` | 3,284 | ~117 KB | Map, QR/OTP, timeline, chat, cancel, invoice in one file |
| `src/screens/Profile/ProfileScreen.tsx` | 3,123 | ~138 KB | 6-in-1 screen (dashboard, settings, delivery, addresses, reviews, notifications) |
| `src/screens/Checkout/CheckoutScreen.tsx` | 2,070 | ~85 KB | Contact, GPS/address, prescription, slots, coupons, payment |
| `src/screens/Category/CategoryScreen.tsx` | 2,048 | ~90 KB | Multi-vertical catalog, filters, custom slider, modals |
| `src/components/product/ProductDetailView.tsx` | 1,561 | ~66 KB | Gallery, variants, cart/buy, tabs, reviews, related carousel |
| `src/screens/Orders/OrdersScreen.tsx` | 1,439 | ~64 KB | Order list, split-order merge, invoice modal, tracking fallback |
| `src/components/common/SupportChatFloatingButton.tsx` | 1,408 | ~52 KB | Floating button + chat modal + VoIP call modal + global singletons |
| `src/screens/Offers/OffersScreen.tsx` | 1,271 | ~40 KB | Offers list, search, tabs, coupon validation, guide |

### Unused & Copy-Pasted Vertical Components (~50+ Files)
- **Ecommerce (`src/components/Ecommerce/`, 12 of 21 files unused):** `BeautyCosmetics.tsx`, `HomeDecor.tsx`, `NewArrivals.tsx`, `SmartElectronics.tsx`, `TrendyFashion.tsx`, `WatchesAccessories.tsx` (6 identical **359-line** clones), `BestSellers.tsx`, `ShopByCategory.tsx`, `FlashSaleBanner.tsx`, `SummerCollectionBanner.tsx`, `FeatureGrid.tsx`, `TrustBadges.tsx`.
- **Grocery (`src/components/Grocery/`, 16 of 17 files unused):** Only `GroceryPage.tsx` is used (it delegates to `Ecommerce/` components). The other 16 files—including 6 copy-pasted 372–403-line grid components—are completely unused.
- **FoodDelivery (`src/components/FoodDelivery/`, 15 of 22 files unused):** Only 7 files are active; 15 section files are unused.
- **Pharmacy (`src/components/Pharmacy/`, 5 of 8 files unused):** Only `PharmacyPage.tsx`, `PharmacyPrescriptionBanner.tsx`, and `PrescriptionUploadModal.tsx` are active.
- **Services (`src/components/Services/`):** 7 active section components (`ServicesApplianceCare.tsx`, `ServicesCarpentryPainting.tsx`, `ServicesDeepCleaningPest.tsx`, `ServicesElectricalWiring.tsx`, `ServicesLaundryDoorstep.tsx`, `ServicesPersonalCareSalon.tsx`, `ServicesPlumbingSanitary.tsx`) are **identical 265-line clones** differing only in title/key/label. `ServicesAssuranceGuarantee.tsx` and `ServicesHero.tsx` are unused.

---

## 8. Prioritized Action Plan

### P0 — Immediate (Security & Production Blockers)
1. **Remove `EXPO_PUBLIC_API_SECRET` / `API_SECRET_KEY` from `eas.json` and client bundle**; move secret-authenticated operations behind backend/session auth and rotate the exposed key.
2. **Replace `PaymentGatewayModal` simulation** with a real server-verified payment gateway (SSLCommerz/bKash/Nagad WebView + server-side webhook/IPN verification) and remove fake-success `catch` blocks in `paymentApi.ts`.
3. **Fix `CheckoutScreen.tsx:840-871`** so `cartStore.clearCart()` and `OrderSuccessTab` navigation only execute after `createOrderMutation` succeeds.
4. **Move `auth_token` to `expo-secure-store`**, clear `user_cache_*` on logout, and configure a proper release `signingConfig` + `android:allowBackup="false"` in `android/`.
5. **Sanitize HTML/JS interpolations** in `LiveTrackingMapScreen.tsx` and `invoiceDownload.ts` (escape HTML/JSON-serialize values).

### P1 — High Priority (Correctness & UX)
6. **Fix API layer bugs:** pass `body: payload` in `servicesApi.ts:109-115`; align `SET_DEFAULT` HTTP method (`addressApi.ts` vs `address.service.ts`); fix `websocketClient.ts` `disconnect()` reconnect loop; add `baseApi.ts` 401 handling + timeout.
7. **Fix WebView map reloads:** remove `liveGpsCoords` from `miniMapHtml`/`mapHtml` `useMemo` deps in `OrderTrackingScreen.tsx` and `LiveTrackingMapScreen.tsx` so `injectJavaScript` updates markers smoothly.
8. **Fix broken UI logic:** restore async `storage.getItem` in `ThemeContext`/`LanguageContext`; wire `Sort` button in `CategoryScreen`; reset `selectedSizeIndex` and remove fake `'20% OFF'` fallback in `ProductDetailView`; disable unavailable slots in `ServiceDetailView`; fix `FoodDeliveryPage.handleAddToCart`; remove hardcoded mock orders/timelines in `ProfileScreen`/`OrdersScreen`.

### P2 — Medium Priority (Architecture, Performance & Cleanup)
9. **Consolidate state & API:** retire `authStore.ts`, `userStore.ts`, `AuthNavigator.tsx`, `catalog.service.ts`, and `RootTabParamList`; standardize on either RTK Query or `services/*` (not both).
10. **Delete ~50+ unused vertical component files** and replace the 7 cloned `Services/*` components with a single parameterized `<ServiceSectionGrid />` component.
11. **Split monolithic screens** (`OrderTrackingScreen`, `ProfileScreen`, `CheckoutScreen`, `CategoryScreen`, `ProductDetailView`) into focused sub-components.
12. **Improve performance & code hygiene:** switch long lists/grids to `FlatList`, memoize Context `value` objects, debounce `SearchScreen`, fix `orderApi.ts` N+1 waterfall, strip the 121 `console.*` calls, and progressively replace the 755 `any` usages.
