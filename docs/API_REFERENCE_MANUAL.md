# JaduBazar Customer App — Agent API Reference Manual

> **Purpose:** Practical, copy-pasteable reference guide for agents and engineers when integrating backend ERP APIs and Redux RTK Query hooks into React Native screens and components.  
> **Backend Base URL:** `https://jaduerp.aamardokan.online/api/ecommerce`  
> **Security Protocol:** Auto-injected `x-api-secret` (from `.env`) + `Authorization: Bearer <token>` (from storage)  
> **Architecture:** Redux Toolkit Query (`baseApi`) + Typed Redux Hooks (`useAppDispatch`, `useAppSelector`)

---

## Table of Contents
1. [Core Redux Setup & Typed Hooks](#1-core-redux-setup--typed-hooks)
2. [Authentication & Customer Session API](#2-authentication--customer-session-api)
3. [Customer Saved Addresses API](#3-customer-saved-addresses-api)
4. [Retail (E-Commerce) Storefront API](#4-retail-e-commerce-storefront-api)
5. [Food Delivery Vertical API](#5-food-delivery-vertical-api)
6. [Pharmacy Vertical API](#6-pharmacy-vertical-api)
7. [Orders, Cart & Live Rider Tracking API](#7-orders-cart--live-rider-tracking-api)
8. [Global State Slices (Cart, Auth, Wishlist)](#8-global-state-slices-cart-auth-wishlist)
9. [Standard Error Handling & Fallback Pattern](#9-standard-error-handling--fallback-pattern)

---

## 1. Core Redux Setup & Typed Hooks

Always import typed hooks from `src/store/hooks.ts` instead of generic `react-redux`:

```typescript
import { useAppDispatch, useAppSelector } from '../../store/hooks';
```

---

## 2. Authentication & Customer Session API

**File:** [src/api/rtk/authApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/authApi.ts)

### Available Hooks
- `useLoginMutation()`
- `useRegisterMutation()`
- `useGetMeQuery()` / `useLazyGetMeQuery()`
- `useLogoutMutation()`
- `useChangePasswordMutation()`
- `useForgotPasswordMutation()`
- `useResetPasswordMutation()`
- `useCheckConnectionQuery()`

### Example: Implementing Login in `LoginScreen.tsx`
```tsx
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useLoginMutation } from '../../../api/rtk/authApi';
import { useAppDispatch } from '../../../store/hooks';
import { setCredentials } from '../../../store/slices/authSlice';
import { AppText as Text } from '../../../components/common/AppText';

export const LoginScreen = ({ navigation }: any) => {
  const dispatch = useAppDispatch();
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');

  const [login, { isLoading }] = useLoginMutation();

  const handleLogin = async () => {
    if (!emailOrPhone.trim() || !password.trim()) {
      Alert.alert('Required', 'Please enter email/phone and password');
      return;
    }

    try {
      const response = await login({
        emailOrPhone: emailOrPhone.trim(),
        password: password.trim(),
      }).unwrap();

      if (response?.token) {
        dispatch(setCredentials({
          user: response.user || response.data?.user || {},
          token: response.token,
        }));
        navigation.navigate('MainTabs', { screen: 'ProfileTab' });
      }
    } catch (err: any) {
      Alert.alert('Login Failed', err?.data?.error || err?.message || 'Invalid credentials');
    }
  };

  return (
    <View className="p-4">
      <TextInput
        placeholder="Email or Phone"
        value={emailOrPhone}
        onChangeText={setEmailOrPhone}
        className="border p-3 rounded-lg mb-3"
      />
      <TextInput
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        className="border p-3 rounded-lg mb-3"
      />
      <TouchableOpacity
        onPress={handleLogin}
        disabled={isLoading}
        className="bg-blue-600 p-4 rounded-lg items-center"
      >
        {isLoading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text className="text-white font-bold">Sign In</Text>
        )}
      </TouchableOpacity>
    </View>
  );
};
```

---

## 3. Customer Saved Addresses API

**File:** [src/api/rtk/addressApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/addressApi.ts)

### Available Hooks
- `useGetAddressesQuery()`
- `useAddAddressMutation()`
- `useUpdateAddressMutation()`
- `useDeleteAddressMutation()`
- `useSetDefaultAddressMutation()`

### Example: Implementing Address List & Default Switcher in `ProfileScreen.tsx`
```tsx
import React from 'react';
import { View, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import {
  useGetAddressesQuery,
  useSetDefaultAddressMutation,
  useDeleteAddressMutation,
} from '../../api/rtk/addressApi';
import { AppText as Text } from '../../components/common/AppText';
import { Ionicons } from '@expo/vector-icons';

export const AddressesSection = () => {
  const { data: addresses = [], isLoading, refetch } = useGetAddressesQuery();
  const [setDefault, { isLoading: isSettingDefault }] = useSetDefaultAddressMutation();
  const [deleteAddress] = useDeleteAddressMutation();

  if (isLoading) return <ActivityIndicator size="large" color="#2563EB" />;

  return (
    <FlatList
      data={addresses}
      keyExtractor={(item) => item.id}
      onRefresh={refetch}
      refreshing={isLoading}
      renderItem={({ item }) => (
        <View className="p-4 border rounded-xl mb-3 flex-row items-center justify-between">
          <View className="flex-1">
            <View className="flex-row items-center gap-2">
              <Text className="font-bold text-base">{item.title}</Text>
              {item.isDefault && (
                <View className="bg-emerald-100 px-2 py-0.5 rounded-full">
                  <Text className="text-emerald-700 text-xs font-bold">Default</Text>
                </View>
              )}
            </View>
            <Text className="text-slate-500 text-sm mt-1">{item.addressLine}</Text>
          </View>

          <View className="flex-row items-center gap-2">
            {!item.isDefault && (
              <TouchableOpacity
                onPress={() => setDefault(item.id)}
                className="px-3 py-1.5 bg-blue-50 rounded-lg"
              >
                <Text className="text-blue-600 text-xs font-bold">Set Default</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => deleteAddress(item.id)}>
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
            </TouchableOpacity>
          </View>
        </View>
      )}
    />
  );
};
```

---

## 4. Retail (E-Commerce) Storefront API

**File:** [src/api/rtk/retailApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/retailApi.ts)

### Available Hooks
- `useGetRetailHomeQuery()`
- `useGetRetailMegamenuQuery()`
- `useGetRetailProductsQuery(filter?: RetailProductFilter)`
- `useGetRetailProductDetailQuery(slug: string)`
- `useGetRetailCategoriesQuery()`
- `useGetRetailBrandsQuery()`
- `useGetFlashDealsQuery({ page?: number, limit?: number })`
- `useGetBestSellersQuery({ page?: number, limit?: number })`
- `useGetNewArrivalsQuery({ page?: number, limit?: number })`

### Example: Implementing Storefront Feed in `EcommercePage.tsx`
```tsx
import React from 'react';
import { View, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useGetRetailHomeQuery } from '../../api/rtk/retailApi';
import { FlashDeal } from './FlashDeal';
import { ShopByCategory } from './ShopByCategory';
import { SmartElectronics } from './SmartElectronics';
import { TrendyFashion } from './TrendyFashion';

export const EcommercePage = () => {
  const { data: homeData, isLoading, refetch, isFetching } = useGetRetailHomeQuery();

  if (isLoading && !homeData) {
    return (
      <View className="flex-1 items-center justify-center p-10">
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <ScrollView
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}
    >
      {/* 1. Flash Deals */}
      <FlashDeal
        items={homeData?.flashDeals?.items}
        title={homeData?.flashDeals?.title}
        countdown={homeData?.flashDeals?.countdown}
      />

      {/* 2. Categories 2x2 Grid */}
      <ShopByCategory categories={homeData?.categories} />

      {/* 3. Gadgets & Electronics */}
      <SmartElectronics items={homeData?.gadgets} />

      {/* 4. Fashion & Apparel */}
      <TrendyFashion items={homeData?.fashion} />
    </ScrollView>
  );
};
```

---

## 5. Food Delivery Vertical API

**File:** [src/api/rtk/foodApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/foodApi.ts)

### Available Hooks
- `useGetFoodHomeQuery()`
- `useGetFoodPageFeedQuery()` *(Aggregated full storefront feed)*
- `useGetFoodRestaurantsQuery({ page, limit, search })`
- `useGetFoodRestaurantDetailQuery(slug: string)`
- `useGetFoodDishesQuery({ page, limit, category, search, restaurantSlug })`
- `useGetFoodCategoriesQuery()`

### Example: Implementing Food Storefront in `FoodDeliveryPage.tsx`
```tsx
import React from 'react';
import { View, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useGetFoodPageFeedQuery } from '../../api/rtk/foodApi';
import { FoodHero } from './FoodHero';
import { FoodFavouriteCuisines } from './FoodFavouriteCuisines';
import { FoodPopularKitchens } from './FoodPopularKitchens';
import { FoodAuthenticKacchi } from './FoodAuthenticKacchi';

export const FoodDeliveryPage = () => {
  const { data: foodFeed, isLoading, refetch, isFetching } = useGetFoodPageFeedQuery();

  if (isLoading && !foodFeed) {
    return (
      <View className="flex-1 items-center justify-center py-20">
        <ActivityIndicator size="large" color="#FF6B00" />
      </View>
    );
  }

  return (
    <ScrollView
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={refetch} />}
    >
      <FoodHero heroData={foodFeed?.hero} />
      <FoodFavouriteCuisines categories={foodFeed?.categories} />
      <FoodPopularKitchens restaurants={foodFeed?.restaurants} />
      <FoodAuthenticKacchi dishes={foodFeed?.kacchiDishes} />
    </ScrollView>
  );
};
```

---

## 6. Pharmacy Vertical API

**File:** [src/api/rtk/pharmacyApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/pharmacyApi.ts)

### Available Hooks
- `useGetPharmacyHomeQuery()`
- `useGetPharmacyPageFeedQuery()` *(Aggregated full medicine feed)*
- `useGetPharmacyProductsQuery({ search, category, generic, group, page, limit })`
- `useGetPharmacyGenericsQuery({ search, page, limit })`
- `useGetPharmacyGroupsQuery({ search, page, limit })`
- `useSubmitPrescriptionMutation()`

### Example: Submitting a Doctor Prescription in `PrescriptionUploadModal.tsx`
```tsx
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useSubmitPrescriptionMutation } from '../../api/rtk/pharmacyApi';
import { AppText as Text } from '../common/AppText';

export const PrescriptionSubmitBox = ({ imageUri, onClose }: any) => {
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [notes, setNotes] = useState('');

  const [submitPrescription, { isLoading }] = useSubmitPrescriptionMutation();

  const handleSubmit = async () => {
    try {
      const res = await submitPrescription({
        patientName: patientName.trim(),
        patientAge: patientAge.trim() || undefined,
        image: imageUri,
        notes: notes.trim() || undefined,
      }).unwrap();

      Alert.alert('Success', 'Prescription submitted successfully for pharmacist review!');
      onClose();
    } catch (err: any) {
      Alert.alert('Failed', err?.data?.error || err?.message || 'Failed to submit prescription');
    }
  };

  return (
    <View className="p-4 bg-white rounded-2xl">
      <TextInput
        placeholder="Patient Name"
        value={patientName}
        onChangeText={setPatientName}
        className="border p-3 rounded-lg mb-2"
      />
      <TextInput
        placeholder="Patient Age"
        keyboardType="numeric"
        value={patientAge}
        onChangeText={setPatientAge}
        className="border p-3 rounded-lg mb-2"
      />
      <TextInput
        placeholder="Notes (optional dosage or specific medicines)"
        value={notes}
        onChangeText={setNotes}
        multiline
        className="border p-3 rounded-lg mb-4 h-24"
      />
      <TouchableOpacity
        onPress={handleSubmit}
        disabled={isLoading}
        className="bg-teal-600 p-4 rounded-xl items-center"
      >
        {isLoading ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-bold">Submit Prescription</Text>}
      </TouchableOpacity>
    </View>
  );
};
```

---

## 7. Orders, Cart & Live Rider Tracking API

**File:** [src/api/rtk/orderApi.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/api/rtk/orderApi.ts)

### Available Hooks
- `useValidateCartMutation()`
- `useValidateCouponMutation()`
- `useGetOrdersQuery()`
- `useGetOrderByIdQuery(id: string)`
- `useCancelOrderMutation()`
- `useGetRiderByOrderQuery(orderId: string)`

### Example: Live Promo Code Validation in `CheckoutScreen.tsx`
```tsx
import React, { useState } from 'react';
import { View, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useValidateCouponMutation } from '../../api/rtk/orderApi';
import { AppText as Text } from '../../components/common/AppText';

export const PromoCodeSection = ({ subtotal, onDiscountApplied }: any) => {
  const [couponCode, setCouponCode] = useState('');
  const [validateCoupon, { isLoading }] = useValidateCouponMutation();

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;

    try {
      const res = await validateCoupon({
        code: couponCode.trim(),
        subtotal,
      }).unwrap();

      if (res?.valid) {
        onDiscountApplied(res.discountAmount || 0);
        Alert.alert('Applied!', `Discount: ৳${res.discountAmount}`);
      } else {
        Alert.alert('Invalid Coupon', res?.message || 'Coupon code not applicable');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.data?.message || 'Could not validate coupon');
    }
  };

  return (
    <View className="flex-row items-center gap-2 my-3">
      <TextInput
        placeholder="Enter Promo Code"
        value={couponCode}
        onChangeText={setCouponCode}
        className="flex-1 border p-3 rounded-xl uppercase font-bold"
      />
      <TouchableOpacity
        onPress={handleApplyCoupon}
        disabled={isLoading}
        className="bg-blue-600 px-5 py-3 rounded-xl"
      >
        {isLoading ? <ActivityIndicator color="#fff" /> : <Text className="text-white font-bold">Apply</Text>}
      </TouchableOpacity>
    </View>
  );
};
```

---

## 8. Global State Slices (Cart, Auth, Wishlist)

### Cart Slice
**File:** [src/store/slices/cartSlice.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/store/slices/cartSlice.ts)

```tsx
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  addItem,
  removeItem,
  updateQuantity,
  clearCart,
  selectCartItems,
  selectCartTotalPrice,
  selectCartTotalCount,
} from '../../store/slices/cartSlice';

export const CartBadgeComponent = () => {
  const dispatch = useAppDispatch();
  const cartItems = useAppSelector(selectCartItems);
  const totalCount = useAppSelector(selectCartTotalCount);
  const totalPrice = useAppSelector(selectCartTotalPrice);

  const handleAdd = (product: any) => {
    dispatch(addItem({
      id: product.id,
      name: product.title,
      price: product.price,
      image: product.imageUrl,
    }));
  };

  return (
    <Text>{totalCount} items (৳{totalPrice})</Text>
  );
};
```

### Auth Slice
**File:** [src/store/slices/authSlice.ts](file:///c:/Users/Raju/Desktop/jaduBazar-Customer-App-main/src/store/slices/authSlice.ts)

```tsx
import { useAppSelector } from '../../store/hooks';
import { selectCurrentUser, selectIsLoggedIn } from '../../store/slices/authSlice';

export const ProfileHeader = () => {
  const user = useAppSelector(selectCurrentUser);
  const isLoggedIn = useAppSelector(selectIsLoggedIn);

  return (
    <Text>{isLoggedIn ? `Welcome, ${user.name}` : 'Welcome, Guest'}</Text>
  );
};
```

---

## 9. Standard Error Handling & Fallback Pattern

When an endpoint fails (e.g. offline, timeout, or empty list):
1. **Never throw uncaught exceptions to the UI.**
2. **Provide fallback arrays:** `const products = data?.products || [];`
3. **Use the `refetch` function** on user pull-to-refresh (`RefreshControl`).
4. **Use optimistic/skeleton loaders** when `isLoading` is true.
