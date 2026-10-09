# JaduBazar Customer App — Comprehensive Codebase Analysis Report

> **Project Name:** JaduBazar Customer App (`jadubazar`)  
> **Platform Target:** iOS, Android & Web (Universal Expo / React Native)  
> **Repository Scale:** 129 Source Files | ~34,500 Lines of Code | 5 Super-App Verticals  
> **Audit Date:** October 2026  
> **Report Version:** 1.0.0-PROD-AUDIT  

---

## 1. Executive Summary

**JaduBazar** is an all-in-one multi-vertical on-demand customer application designed specifically for the Bangladeshi market. It integrates five distinct retail and on-demand services into a single unified mobile experience:
1. **E-Commerce (ই-কমার্স)** — Electronics, fashion, cosmetics, watches, home decor.
2. **Daily Grocery (কাঁচা বাজার ও মুদি)** — Fresh vegetables, pantry staples, dairy, daily essentials.
3. **Food Delivery (ফুড ডেলিভারি)** — Kacchi biryani, burgers, pizza, gourmet meals, desserts.
4. **Online Pharmacy (ফার্মেসী)** — OTC healthcare, medicines, baby care, medical devices.
5. **Home Services (সার্ভিসেস)** — AC/appliance repair, plumbing, electrical, cleaning, salon, laundry.

### Key Technical Metrics

| Metric | Measurement / Details |
| :--- | :--- |
| **Framework & Engine** | React Native 0.86.3 + Expo ~57.0.22 + React 19.2.3 |
| **Styling Architecture** | NativeWind v4.2.7 + Tailwind CSS v3.4.19 + CSS Variables |
| **Animation Engine** | React Native Reanimated 4.5.1 + Native Animated API |
| **Navigation** | React Navigation v7 (Stack + Bottom Tabs + Custom Floating Bar) |
| **Typography System** | Bilingual Dual-Font (Geist for English & Li Ador Noirrit for Bengali) |
| **Total Source Code** | 129 files (113 `.tsx`, 13 `.ts`, 3 `.json`) |
| **Source Code Lines** | **~34,500 LOC** (Components: 19,019, Screens: 9,161, Data: 4,242) |
| **Build Health** | **17 TypeScript Compilation Errors** (requires immediate remediation) |
| **Readiness Status** | **Alpha / Advanced Prototype** (Feature-complete UI; mock data backend) |

---

## 2. Architecture & Design Patterns

### 2.1 System Architecture Diagram

```mermaid
graph TD
    App[App.tsx<br/>Font Loading & Providers Stack] --> Nav[AppNavigator.tsx]
    
    subgraph Context_Layer [Context & State Management]
        ThemeCtx[ThemeContext<br/>Light/Dark Token Switcher]
        LangCtx[LanguageContext<br/>Bilingual EN/BN Engine]
        UserCtx[UserContext<br/>User Profile & Session]
        CatCtx[CategoryContext<br/>Active Vertical State]
        ProdCtx[ProductContext<br/>Product Detail Modal]
        ServCtx[ServiceContext<br/>Service Detail Modal]
        DrawerCtx[MenuDrawerContext<br/>Navigation Drawer]
    end

    subgraph Store_Layer [Observer Stores]
        CartStore[cartStore.ts<br/>Cart CRUD & Persistent Storage]
        AuthStore[authStore.ts<br/>Tokens & Auth State]
        WishlistStore[wishlistStore.ts<br/>Wishlist Toggle & Sync]
        UserStore[userStore.ts<br/>Addresses In-Memory Store]
    end

    Nav --> MainNav[MainNavigator.tsx<br/>Native Stack]
    Nav --> Overlays[Global Overlays<br/>CategorySheet, MenuDrawer, SupportChat]

    MainNav --> BottomTabs[BottomTabNavigator.tsx<br/>CustomTabBar.tsx]
    MainNav --> AuthScreens[Auth Stack<br/>Login, Register, ForgotPassword]
    MainNav --> StackFlows[Checkout, OrderSuccess, Tracking, Orders, Wishlist, Profile]

    BottomTabs --> HomeScreen[HomeScreen.tsx]
    HomeScreen --> V1[EcommercePage]
    HomeScreen --> V2[GroceryPage]
    HomeScreen --> V3[FoodDeliveryPage]
    HomeScreen --> V4[PharmacyPage]
    HomeScreen --> V5[ServicesPage]
```

### 2.2 Navigation Architecture

The app uses a hybrid navigation approach:
1. **[AppNavigator.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/navigation/AppNavigator.tsx)**: Root coordinator that mounts status bar configurations, the main stack navigator, and 3 global modal overlays:
   - `CategoryBottomSheetModal`: Bottom sheet for browsing categories across verticals.
   - `MenuDrawerModal`: Slide-down full-featured drawer menu.
   - `SupportChatFloatingButton`: 24/7 floating support desk widget.
2. **[MainNavigator.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/navigation/MainNavigator.tsx)**: Root `createNativeStackNavigator` configuring push-transitions for authentication (`Login`, `Register`, `ForgotPassword`) and secondary screens (`Checkout`, `OrderSuccess`, `OrderTracking`, `Orders`, `Wishlist`, `Profile`). Route aliases are registered (e.g. both `Checkout` and `CheckoutTab`) to prevent navigation crashes from mixed navigation paths.
3. **[BottomTabNavigator.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/navigation/BottomTabNavigator.tsx) & [CustomTabBar.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/navigation/CustomTabBar.tsx)**:
   - Features an elevated circular active tab with pop-up animations, spring-loaded badge counters, and category-accent coloring matching the active vertical.
   - The tab bar dynamically filters the displayed items to 5 core tabs: `HomeTab`, `CategoriesTab`, `OffersTab`, `CartTab`, and `SearchTab`.
   - Tapping `CategoriesTab` triggers `openCategorySheet()` bottom sheet directly rather than forcing a standard screen push.

### 2.3 The Multi-Vertical Switcher Engine

The core differentiator of JaduBazar is its vertical architecture:
- **`CategoryContext`** tracks the active vertical: `'ecommerce'`, `'grocery'`, `'food'`, `'pharmacy'`, or `'services'`.
- Each vertical has a signature primary color token:
  - **E-Commerce:** `#2563EB` (Royal Blue)
  - **Grocery:** `#059669` (Emerald Green)
  - **Food Delivery:** `#FF6B00` (Vibrant Orange)
  - **Pharmacy:** `#009689` (Teal Green)
  - **Services:** `#432DD7` (Deep Indigo)
- **[HomeScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Home/HomeScreen.tsx)** utilizes `React.memo` around all 5 vertical pages (`EcommercePageMemo`, `GroceryPageMemo`, `FoodPageMemo`, `PharmacyPageMemo`, `ServicesPageMemo`).
- A fast 140ms skeleton loader (`FastCategorySkeleton`) provides smooth transitions between vertical switches, eliminating scroll thrashing.
- An animated auto-hiding category pill header hides when the user scrolls down and reappears when scrolling up.

### 2.4 Bilingual Typography Engine

- Custom typography component **[AppText.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/common/AppText.tsx)** wraps React Native's `Text` with `nativewind`'s `cssInterop`.
- Font management:
  - **English:** `Geist` (`Geist-Regular`, `Geist-Medium`, `Geist-SemiBold`, `Geist-Bold`).
  - **Bengali:** `Li Ador Noirrit` (`LiAdorNoirrit-Regular`, `LiAdorNoirrit-SemiBold`, `LiAdorNoirrit-Bold`).
- Automatic font weighting strips raw numeric/string `fontWeight` style values on the fly to avoid Android font lookup bugs where custom fonts fail to render bold weights.
- Preserves vector icon fonts (Ionicons, MaterialIcons, Feather, etc.) without font-family collision.

---

## 3. Directory Breakdown & Code Metrics

```
src/
├── assets/          (7 TTF font files, 11 WebP/JPEG images)
├── components/      (87 components | 19,019 LOC)
│   ├── Category/    (CategoryBottomSheetModal - 464 LOC)
│   ├── Ecommerce/   (14 section components - 3,221 LOC)
│   ├── FoodDelivery/(20 section components - 4,520 LOC)
│   ├── Grocery/     (16 section components - 3,664 LOC)
│   ├── Pharmacy/    (6 section components  - 1,229 LOC)
│   ├── Services/    (16 section components - 3,278 LOC)
│   ├── common/      (Header, Text, Avatars, Badges, Chat - 1,587 LOC)
│   ├── order/       (RiderChatModal - 402 LOC)
│   └── product/     (ProductDetailView - 654 LOC)
├── context/         (7 context providers | 1,064 LOC)
├── data/            (3 mock JSON files + loader | 4,242 LOC)
├── hooks/           (useWishlist hook | 57 LOC)
├── navigation/      (6 navigation files | 516 LOC)
├── screens/         (17 screen files across 12 flows | 9,161 LOC)
├── storage/         (Universal storage wrapper | 50 LOC)
├── store/           (4 Observer pattern stores | 223 LOC)
├── theme/           (Light/Dark design tokens & typography | 96 LOC)
└── utils/           (Hardware permission helpers | 75 LOC)
```

---

## 4. Feature Audit by Module

### 4.1 E-Commerce (`src/components/Ecommerce/`)
- **Components:** Flash Deals, Summer Collection Banner, Best Sellers, New Arrivals, Smart Electronics, Trendy Fashion, Beauty Cosmetics, Watches & Accessories, Home Decor, Trust Badges, Feature Grid.
- **Interactivity:** Horizontal product carousels with arrow pagination buttons, quick "Add to Cart", wishlist heart toggles, discount percentage badges.
- **Deep Linking:** "View All" on any section sets `activeSubCategory` and redirects to the catalog screen.

### 4.2 Grocery (`src/components/Grocery/`)
- **Components:** Grocery Hero, Shop By Category, Daily Essentials, Fresh Picks, Unilever Week, Snacks & Noodles, Happy Hour Flash Sale, Hot Trending, Today's Featured, Special Savings, Meat & Fish Banners.
- **Weight Variant Selector:** Interactive dropdown to select packaging weight (e.g. `1kg` @ ৳320 vs `500gm` @ ৳165), with dynamic price updating.

### 4.3 Food Delivery (`src/components/FoodDelivery/`)
- **Components:** Food Hero, Banner Carousel, Daily Deals, Authentic Kacchi, Popular Biryani, Fast Food Burgers, Desserts & Shakes, Favourite Cuisines, Heavy Discount Combos, Popular Kitchens.
- **Visual Badges:** Spice indicators, "Chef's Special", "HOT" flames, and delivery time estimations (25–35 min).

### 4.4 Pharmacy (`src/components/Pharmacy/`)
- **Components:** Pharmacy Hero, Healthcare Services (Doctor Consult, Diagnostic, Ambulance), Shop By Category (Prescription Drugs, Baby Care, OTC, Supplements), Trust Features.
- **Safety Elements:** "100% Genuine Medicine" badges, prescription upload CTA button.

### 4.5 Services (`src/components/Services/`)
- **Components:** Popular Bookings, Appliance Care, Plumbing & Sanitary, Electrical Wiring, Carpentry & Painting, Deep Cleaning & Pest Control, Personal Care & Salon, Laundry Doorstep, Subscription Packages.
- **Booking Flow:** Detail modal with warranty badges, price estimates, inspection charges, and booking button.

### 4.6 Cart, Checkout & Orders
- **Shopping Cart (`CartScreen.tsx`):**
  - Multi-select item checkboxes, quantity adjusters, dynamic subtotal.
  - Free delivery progress bar (threshold: ৳1,000).
- **Checkout (`CheckoutScreen.tsx`):**
  - Automated GPS address detection using `expo-location` and reverse geocoding.
  - Multi-option delivery addresses (Saved, Current GPS, Manual).
  - Promo code verification system (e.g., `JADUFIRST`, `GROCERY50`).
  - Payment method selector: Cash on Delivery (COD), bKash, Nagad, Visa/Mastercard.
- **Live Order Tracking (`OrderTrackingScreen.tsx`):**
  - 5-step visual delivery progress pipeline (Confirmed -> Preparing -> Ready -> Out for Delivery -> Delivered).
  - Rider card with direct phone dialer (`Linking.openURL('tel:...')`) and embedded live Rider Chat modal.

### 4.7 Customer Support & Account Management
- **Profile Screen (`ProfileScreen.tsx`):**
  - Comprehensive 2,057 LOC multi-tab interface: Dashboard, Profile Settings, Delivery Management, Saved Addresses, My Reviews, and Notification History.
- **Support Chat (`SupportChatFloatingButton.tsx`):**
  - Floating 24/7 widget with canned FAQ quick answers and interactive message bubble exchange.

---

## 5. Critical Issues, Bugs & Compiler Errors

Running TypeScript typechecking (`npx tsc --noEmit`) revealed **17 compiler errors** that prevent clean builds:

### 5.1 Category Modal: Type Mismatch (1 Error)
* **File:** [CategoryBottomSheetModal.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Category/CategoryBottomSheetModal.tsx#L232)
* **Error:** `Property 'absoluteFillObject' does not exist on type 'typeof StyleSheet'. Did you mean 'absoluteFill'?`
* **Cause:** `StyleSheet.absoluteFillObject` is not defined in the project's React Native types.
* **Fix:** Change `StyleSheet.absoluteFillObject` to `StyleSheet.absoluteFill`.

### 5.2 E-Commerce Components: Undeclared `setFavorites` (6 Errors)
* **Files:**
  - [BeautyCosmetics.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/BeautyCosmetics.tsx#L61)
  - [HomeDecor.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/HomeDecor.tsx#L62)
  - [NewArrivals.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/NewArrivals.tsx#L61)
  - [SmartElectronics.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/SmartElectronics.tsx#L62)
  - [TrendyFashion.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/TrendyFashion.tsx#L61)
  - [WatchesAccessories.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Ecommerce/WatchesAccessories.tsx#L63)
* **Error:** `Cannot find name 'setFavorites'. Parameter 'prev' implicitly has an 'any' type.`
* **Cause:** An obsolete helper function `toggleFavorite` was left behind when the codebase migrated to `useWishlist`.
* **Fix:** Remove the dead `toggleFavorite` function since the JSX already binds directly to `toggleWishlist({...})`.

### 5.3 Food Delivery Components: `toggleWishlist` Parameter Type (3 Errors)
* **Files:**
  - [FoodAuthenticKacchi.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodAuthenticKacchi.tsx#L218)
  - [FoodDessertsShakes.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodDessertsShakes.tsx#L197)
  - [FoodFastFoodBurgers.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/FoodDelivery/FoodFastFoodBurgers.tsx#L211)
* **Error:** `Argument of type 'string' is not assignable to parameter of type 'ToggleWishlistItemInput'.`
* **Cause:** `toggleWishlist(item.id)` was called with a raw string ID, whereas the hook expects an object (`{ id, title, price, imageUrl }`).
* **Fix:** Pass `{ id: item.id, title: item.title, price: item.price, imageUrl: item.imageUrl }`.

### 5.4 Grocery Components: Undeclared `activePrice` (7 Errors)
* **Files:**
  - [GroceryDailyEssentials.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Grocery/GroceryDailyEssentials.tsx#L249)
  - [GroceryFreshPicks.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Grocery/GroceryFreshPicks.tsx#L249)
  - [GroceryHappyHour.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Grocery/GroceryHappyHour.tsx#L268)
  - [GroceryHotTrending.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Grocery/GroceryHotTrending.tsx#L238)
  - [GrocerySnacksNoodles.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Grocery/GrocerySnacksNoodles.tsx#L241)
  - [GroceryTodaysFeatured.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Grocery/GroceryTodaysFeatured.tsx#L222)
  - [GroceryUnileverWeek.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/components/Grocery/GroceryUnileverWeek.tsx#L234)
* **Error:** `Cannot find name 'activePrice'.`
* **Cause:** When building the wishlist item payload, `price: activePrice` was referenced instead of the computed variant price `currentVariant.price`.
* **Fix:** Replace `price: activePrice` with `price: currentVariant.price`.

---

## 6. Architectural Bottlenecks & Design Gaps

### 6.1 State Management Fragmentation
The app currently maintains four different state layers that do not coordinate:
1. **`UserContext`**: Keeps user profile in React State. **Does not persist on app reload**; user reverts to `isLoggedIn = false`.
2. **`authStore`**: Observer store that persists `auth_token` and `auth_user` into `AsyncStorage`, but is **not connected to `UserContext`**.
3. **`userStore`**: Holds delivery addresses in memory, losing data on restart.
4. **`cartStore`**: Fully persistent via `AsyncStorage`.

> **Recommendation:** Consolidate user authentication and addresses under a unified persistent store (or hydrate `UserContext` directly from `authStore` on app mount).

### 6.2 Dead Code & Orphaned Files
- **[NotificationsScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Notifications/NotificationsScreen.tsx)**: Orphaned screen (168 LOC). The navigation drawer routes notifications to `ProfileScreen` under `{ viewMode: 'notifications' }`. `NotificationsScreen` is never rendered.
- **[SplashScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Splash/SplashScreen.tsx)**: Orphaned screen (30 LOC). `App.tsx` handles splash screen inline during `useFonts` loading.
- **[AuthNavigator.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/navigation/AuthNavigator.tsx)**: Dead file (7 LOC). Not imported anywhere in the project.
- **[types.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/navigation/types.ts)**: Outdated boilerplate types (`RootTabParamList` declaring `Wallet`, `Transactions`, etc., which do not belong to this application).

### 6.3 Deprecated API Usage
- **[OffersScreen.tsx](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/screens/Offers/OffersScreen.tsx#L9)**: Imports `Clipboard` directly from `react-native`, which is deprecated and will trigger runtime warnings or fail on certain React Native versions. Should use `expo-clipboard`.

### 6.4 Permissions in `app.json`
- In [app.json](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/app.json#L41-L42), `READ_CONTACTS` and `RECORD_AUDIO` are declared in the Android permissions list.
- The app has no voice recording or contacts picker features. Unused sensitive permissions can cause app rejection on the Google Play Store.

---

## 7. Actionable Remediation Roadmap

```mermaid
gantt
    title Remediation & Release Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1: Stability
    Fix 17 TypeScript Compilation Errors       :active, p1_1, 2026-10-10, 2d
    Remove Dead Code (AuthNav, Splash, Notif)   :p1_2, 2026-10-11, 1d
    Clean up app.json sensitive permissions     :p1_3, 2026-10-11, 1d
    section Phase 2: Architecture
    Hydrate UserContext from authStore         :p2_1, 2026-10-12, 2d
    Persist Orders & Sync from Checkout        :p2_2, 2026-10-14, 2d
    Replace deprecated Clipboard with Expo API :p2_3, 2026-10-15, 1d
    section Phase 3: Production Readiness
    Integrate Real Backend REST API (Axios/RQ) :p3_1, 2026-10-16, 7d
    Implement Real Payment Gateway Webhooks     :p3_2, 2026-10-23, 5d
```

### Immediate Quick Wins:
1. **Resolve TypeScript build errors** in `CategoryBottomSheetModal`, `Ecommerce/*`, `FoodDelivery/*`, and `Grocery/*`.
2. **Synchronize `UserContext` with `authStore`** so user logins persist across app restarts.
3. **Connect Checkout orders to `OrdersScreen`** so placed orders appear in the user's order history.
4. **Remove `READ_CONTACTS` and `RECORD_AUDIO`** from `app.json` for Play Store compliance.
5. **Install `expo-clipboard`** and replace `Clipboard.setString` in `OffersScreen.tsx`.

---

## 8. Summary & Conclusion

The **JaduBazar Customer App** demonstrates exceptional UI polish, advanced localization for the Bangladeshi market (including specialized typography and Bengali translations), and a well-engineered multi-vertical architecture. The application code is structured cleanly into modular component domains.

By resolving the **17 TypeScript compilation issues** and establishing **state persistence across authentication and orders**, this codebase will be fully primed for live API backend integration and production store release.
