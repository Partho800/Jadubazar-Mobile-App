import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Alert,
  Modal,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect, useRoute } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useCategory } from '../../context/CategoryContext';
import { useUser } from '../../context/UserContext';
import { useMenuDrawer } from '../../context/MenuDrawerContext';
import { Header } from '../../components/common/Header/Header';
import { EmptyBagCard } from '../../components/common/EmptyBagCard';
import { cartStore, CartItem } from '../../store/cartStore';
import { requestLocationPermission } from '../../utils/permissionHelper';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { AppText as Text } from '../../components/common/AppText';
import { addressService } from '../../api/services/address.service';
import { useGetAddressesQuery } from '../../api/rtk/addressApi';
import { useValidateCouponMutation, useCreateOrderMutation } from '../../api/rtk/orderApi';
import { useInitiatePaymentMutation, usePaymentCallbackMutation } from '../../api/rtk/paymentApi';
import { PaymentGatewayModal } from '../../components/Checkout/PaymentGatewayModal';
import { resolveImageUrl } from '../../api/config';
import { foodData } from '../../data/productsData';

export const CheckoutScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { isDarkMode } = useTheme();
  const { t, isBangla } = useLanguage();
  const { activeCategory, activeCategoryColor } = useCategory();
  const { user, isLoggedIn } = useUser();
  const { openMenuDrawer } = useMenuDrawer();

  const { data: rtkAddresses } = useGetAddressesQuery();
  const [validateCouponMutation] = useValidateCouponMutation();
  const [createOrderMutation, { isLoading: isCreatingOrder }] = useCreateOrderMutation();
  const [initiatePaymentMutation] = useInitiatePaymentMutation();
  const [paymentCallbackMutation] = usePaymentCallbackMutation();

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [paymentSession, setPaymentSession] = useState<{
    orderId: string;
    amount: number;
    transactionId: string;
    paymentMethod: 'bkash' | 'nagad' | 'card' | 'sslcommerz';
  } | null>(null);

  // Cart State - Pre-select all items in cart by default
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    return cartStore.getItems().map((item) => ({
      ...item,
      image: resolveImageUrl(item.image || (item as any).imageUrl) || '',
    }));
  });
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>(() => {
    return cartStore.getItems().map((i) => i.id);
  });
  const [promoCode, setPromoCode] = useState<string>('');
  const [appliedDiscount, setAppliedDiscount] = useState<number>(0);
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [showCoupons, setShowCoupons] = useState<boolean>(false);

  // Form State
  const [fullName, setFullName] = useState<string>(user.name || '');
  const [phoneNumber, setPhoneNumber] = useState<string>(user.phone || '');
  const [emailAddress, setEmailAddress] = useState<string>(user.email || '');
  const [addressOption, setAddressOption] = useState<'saved' | 'location' | 'custom'>('location');
  const [savedAddress, setSavedAddress] = useState<string>(user.address || '');
  const [customAddress, setCustomAddress] = useState<string>('');
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [detectedAddress, setDetectedAddress] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bkash' | 'nagad' | 'card'>('bkash');
  const [orderNotes, setOrderNotes] = useState<string>('');
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Pharmacy Prescription State
  const [prescriptionUri, setPrescriptionUri] = useState<string | null>(null);
  const [isUploadingPrescription, setIsUploadingPrescription] = useState<boolean>(false);

  // Food Delivery Receive Time State (shown only for Food category orders)
  const [foodDeliveryTime, setFoodDeliveryTime] = useState<string>('ASAP (30-45 mins)');
  const [customFoodDeliveryTime, setCustomFoodDeliveryTime] = useState<string>('');

  useEffect(() => {
    if (user.address && user.address.trim()) {
      setSavedAddress(user.address.trim());
    } else if (rtkAddresses && rtkAddresses.length > 0) {
      const defaultItem = rtkAddresses.find((a) => a.isDefault) || rtkAddresses[0];
      if (defaultItem?.addressLine) {
        setSavedAddress(defaultItem.addressLine);
      }
    } else {
      addressService.getCachedAddresses().then((list) => {
        const defaultItem = list.find((a) => a.isDefault) || list[0];
        if (defaultItem?.addressLine) {
          setSavedAddress(defaultItem.addressLine);
        }
      });
    }
  }, [user.address, rtkAddresses]);

  const handleUseCurrentLocation = async () => {
    setAddressOption('location');
    setIsLocating(true);
    setDetectedAddress('');

    try {
      const hasPermission = await requestLocationPermission(isBangla);
      if (!hasPermission) {
        setIsLocating(false);
        return;
      }

      // Check if device GPS / Location services are turned on
      const isLocationServicesEnabled = await Location.hasServicesEnabledAsync();
      if (!isLocationServicesEnabled) {
        setIsLocating(false);
        Alert.alert(
          isBangla ? 'জিপিএস বন্ধ রয়েছে' : 'Location Services Disabled',
          isBangla
            ? 'দয়া করে ফোনের জিপিএস (GPS/Location) অন করুন এবং পুনরায় চেষ্টা করুন।'
            : 'Please enable GPS / Location services on your device and try again.'
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const { latitude, longitude } = position.coords;

      // 1. Try Expo reverse geocoding
      let addressFound = false;
      try {
        const reverseAddresses = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });

        if (reverseAddresses && reverseAddresses.length > 0) {
          const addr = reverseAddresses[0];
          const parts = [
            addr.name,
            addr.street,
            addr.district || addr.subregion,
            addr.city,
            addr.region,
            addr.postalCode,
          ].filter(Boolean);

          const formattedAddress = parts.join(', ');
          if (formattedAddress.length > 3) {
            setDetectedAddress(formattedAddress);
            setValidationError(null);
            addressFound = true;
          }
        }
      } catch (geocodeErr) {
        console.log('Reverse geocoding error:', geocodeErr);
      }

      // 2. If reverse geocoding did not return a complete address, try OpenStreetMap reverse API
      if (!addressFound) {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
            {
              headers: {
                'User-Agent': 'JaduBazarApp/1.0 (contact@jadubazar.com)',
              },
            }
          );
          const data = await res.json();
          if (data && data.display_name) {
            setDetectedAddress(data.display_name);
            setValidationError(null);
            addressFound = true;
          }
        } catch (e) {
          console.log('Nominatim fetch error:', e);
        }
      }

      // 3. Fallback coordinates if no address name returned
      if (!addressFound) {
        setDetectedAddress(`GPS: Lat ${latitude.toFixed(5)}, Lon ${longitude.toFixed(5)}`);
        setValidationError(null);
      }
    } catch (error: any) {
      console.log('Location fetch error:', error);
      Alert.alert(
        isBangla ? 'অ্যাড্রেস সনাক্ত করা যায়নি' : 'Location Not Found',
        isBangla
          ? 'আপনার বর্তমান অবস্থান সনাক্ত করা সম্ভব হয়নি। দয়া করে ফোনের জিপিএস চালু আছে কি না পরীক্ষা করুন অথবা ম্যানুয়ালি ঠিকানা লিখুন।'
          : 'Could not detect your current location. Please verify GPS is enabled or enter your address manually.'
      );
    } finally {
      setIsLocating(false);
    }
  };

  // Whenever user navigates to or opens Checkout page, ensure all products in cart are selected by default
  useFocusEffect(
    useCallback(() => {
      const currentItems = cartStore.getItems().map((item) => ({
        ...item,
        image: resolveImageUrl(item.image || (item as any).imageUrl) || '',
      }));
      setCartItems(currentItems);
      setSelectedItemIds(currentItems.map((i) => i.id));
    }, [])
  );

  useEffect(() => {
    let items = cartStore.getItems();
    const validItems = items.map((item) => ({
      ...item,
      image: resolveImageUrl(item.image || (item as any).imageUrl) || '',
    }));

    setCartItems(validItems);
    setSelectedItemIds(validItems.map((i) => i.id));

    return cartStore.subscribe(() => {
      const currentItems = cartStore.getItems().map((item) => ({
        ...item,
        image: resolveImageUrl(item.image || (item as any).imageUrl) || '',
      }));
      setCartItems(currentItems);
      // Ensure all current items in cart stay selected by default when cart changes
      setSelectedItemIds((prev) => {
        const currentIds = currentItems.map((i) => i.id);
        // If there are new items added, include them
        const newIds = currentIds.filter((id) => !prev.includes(id));
        const keptExisting = prev.filter((id) => currentIds.includes(id));
        return [...keptExisting, ...newIds];
      });
    });
  }, []);

  const selectedItems = cartItems.filter((i) => selectedItemIds.includes(i.id));
  const subtotal = selectedItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const deliveryCharge = subtotal > 0 ? 45 : 0;
  const grandTotal = Math.max(0, subtotal + deliveryCharge - appliedDiscount);

  const categoryTitle = useMemo(() => {
    switch (activeCategory) {
      case 'grocery':
        return isBangla ? 'গ্রোসারী' : 'Grocery';
      case 'food':
        return isBangla ? 'ফুড ডেলিভারি' : 'Food Delivery';
      case 'pharmacy':
        return isBangla ? 'ফার্মেসি' : 'Pharmacy';
      case 'services':
        return isBangla ? 'সার্ভিসেস' : 'Services';
      case 'ecommerce':
      default:
        return isBangla ? 'ই-কমার্স' : 'E-Commerce';
    }
  }, [activeCategory, isBangla]);

  // Pharmacy orders detection
  const isPharmacyOrder = useMemo(() => {
    return (
      activeCategory === 'pharmacy' ||
      selectedItems.some(
        (i: any) =>
          i.category === 'pharmacy' ||
          i.category?.toLowerCase() === 'pharmacy' ||
          String(i.id).toLowerCase().includes('pharmacy') ||
          String(i.id).toLowerCase().includes('med-')
      )
    );
  }, [activeCategory, selectedItems]);

  // Pre-Order orders detection (100% full advance payment required, no COD)
  const isPreOrder = useMemo(() => {
    if ((route?.params as any)?.isPreOrder === true) return true;
    const preorderIds = new Set(
      ((foodData?.preorderPlatters as any[]) || []).map((p: any) => String(p.id))
    );
    return selectedItems.some((i: any) => {
      const idStr = String(i.id || '').toLowerCase();
      const catStr = String(i.category || '').toLowerCase();
      const nameStr = String(i.name || '').toLowerCase();
      return (
        i.isPreOrder === true ||
        preorderIds.has(String(i.id)) ||
        catStr.includes('pre-order') ||
        catStr.includes('preorder') ||
        nameStr.includes('pre-order') ||
        nameStr.includes('preorder') ||
        idStr.includes('preorder') ||
        idStr.includes('pre-order')
      );
    });
  }, [route?.params, selectedItems]);

  useEffect(() => {
    if (isPreOrder && paymentMethod === 'cod') {
      setPaymentMethod('bkash');
    }
  }, [isPreOrder, paymentMethod]);

  const isFoodOrder = useMemo(() => {
    return (
      activeCategory === 'food' ||
      isPreOrder ||
      selectedItems.some((i: any) => {
        const cat = String(i.category || '').toLowerCase();
        return (
          cat.includes('food') ||
          cat.includes('platter') ||
          cat.includes('biriyani') ||
          cat.includes('kacchi') ||
          cat.includes('burger') ||
          cat.includes('dessert') ||
          cat.includes('cuisine') ||
          String(i.id).toLowerCase().includes('food')
        );
      })
    );
  }, [activeCategory, isPreOrder, selectedItems]);

  // Identify specific items in cart that require prescription as per API result
  const rxRequiredItems = useMemo(() => {
    if (!isPharmacyOrder) return [];
    return selectedItems.filter((i: any) => {
      return Boolean(
        i.prescriptionRequired === true ||
        i.requiresPrescription === true ||
        i.isRx === true ||
        i.specifications?.RequiresPrescription === 'Yes' ||
        i.specifications?.requiresPrescription === true ||
        (i as any).requires_prescription === true
      );
    });
  }, [isPharmacyOrder, selectedItems]);

  // Prescription is ONLY mandatory if the API result states that one or more products require prescription
  const isPrescriptionRequired = useMemo(() => {
    return isPharmacyOrder && rxRequiredItems.length > 0;
  }, [isPharmacyOrder, rxRequiredItems]);

  const handlePickPrescriptionImage = async () => {
    try {
      setIsUploadingPrescription(true);
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          isBangla ? 'অনুমতি প্রয়োজন' : 'Permission Required',
          isBangla
            ? 'প্রেসক্রিপশন আপলোড করতে ফটো গ্যালারির অনুমতি দিন।'
            : 'Please grant permission to access your photo gallery.'
        );
        setIsUploadingPrescription(false);
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        setPrescriptionUri(uri);
        setValidationError(null);
      }
    } catch (err) {
      console.warn('[Checkout] Pick image error:', err);
    } finally {
      setIsUploadingPrescription(false);
    }
  };

  const handleTakePrescriptionPhoto = async () => {
    try {
      setIsUploadingPrescription(true);
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          isBangla ? 'ক্যামেরা অনুমতি প্রয়োজন' : 'Camera Permission Required',
          isBangla
            ? 'প্রেসক্রিপশনের ছবি তুলতে ক্যামেরার অনুমতি দিন।'
            : 'Please grant camera permission to capture your prescription.'
        );
        setIsUploadingPrescription(false);
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        setPrescriptionUri(uri);
        setValidationError(null);
      }
    } catch (err) {
      console.warn('[Checkout] Camera capture error:', err);
    } finally {
      setIsUploadingPrescription(false);
    }
  };

  const handleApplyPromo = async (codeToApply?: string) => {
    const code = (codeToApply || promoCode).trim().toUpperCase();
    if (!code) {
      Alert.alert(
        isBangla ? 'কুপন কোড লিখুন' : 'Enter Coupon Code',
        isBangla ? 'অনুগ্রহ করে একটি কুপন কোড প্রবেশ করান।' : 'Please enter a coupon code.'
      );
      return;
    }

    try {
      const res = await validateCouponMutation({ code, subtotal }).unwrap();
      const discount = res?.discount || Math.round(subtotal * 0.2);
      setAppliedDiscount(discount);
      setPromoCode(code);
      setAppliedCouponCode(code);
      Alert.alert(
        isBangla ? 'প্রোমো প্রয়োগ সফল!' : 'Promo Applied!',
        isBangla
          ? `${res?.message || `ছাড় (৳${discount}) আপনার বিলে যুক্ত করা হয়েছে।`}`
          : `${res?.message || `Discount (৳${discount}) applied to your order.`}`
      );
      return;
    } catch (err: any) {
      if (code === 'JADUFIRST' || code === 'JADU200') {
        const discount = Math.round(subtotal * 0.2);
        setAppliedDiscount(discount);
        setPromoCode(code);
        setAppliedCouponCode(code);
        Alert.alert(
          isBangla ? 'প্রোমো প্রয়োগ সফল!' : 'Promo Applied!',
          isBangla ? `২০% ছাড় (৳${discount}) আপনার বিলে যুক্ত করা হয়েছে।` : `20% discount (৳${discount}) applied to your order.`
        );
      } else {
        Alert.alert(
          isBangla ? 'অকার্যকর কোড' : 'Invalid Code',
          isBangla ? 'কোডটি সঠিক নয়। ২০% ছাড়ের জন্য "JADUFIRST" ব্যবহার করুন।' : 'Code not valid. Try using "JADUFIRST" for 20% off.'
        );
      }
    }
  };

  const handleRemovePromo = () => {
    setAppliedDiscount(0);
    setPromoCode('');
    setAppliedCouponCode(null);
    Alert.alert(
      isBangla ? 'কুপন বাতিল করা হয়েছে' : 'Coupon Removed',
      isBangla ? 'কুপন কোড সফলভাবে সরিয়ে ফেলা হয়েছে।' : 'Coupon discount has been removed from your bill.'
    );
  };

  const handleToggleSelectAll = () => {
    if (selectedItemIds.length === cartItems.length) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(cartItems.map((i) => i.id));
    }
  };

  const handleToggleItemSelect = (id: string) => {
    if (selectedItemIds.includes(id)) {
      setSelectedItemIds(selectedItemIds.filter((i) => i !== id));
    } else {
      setSelectedItemIds([...selectedItemIds, id]);
    }
  };

  const handlePlaceOrder = async () => {
    setValidationError(null);

    if (!isLoggedIn) {
      openMenuDrawer();
      return;
    }

    // 1. Full Name Validation
    if (!fullName.trim()) {
      const msg = isBangla
        ? 'আপনার পুরো নাম (Full Name) প্রদান করা বাধ্যতামূলক।'
        : 'Full Name is required! Please enter your full name.';
      setValidationError(msg);
      Alert.alert(isBangla ? 'আবশ্যিক তথ্য বাকি' : 'Required Field Missing', msg);
      return;
    }

    // Phone Number Validation
    const activePhone = phoneNumber.trim() || user?.phone || '';
    if (!activePhone) {
      const msg = isBangla
        ? 'ডেলিভারির জন্য আপনার মোবাইল নম্বর (Phone Number) দেওয়া বাধ্যতামূলক।'
        : 'Phone number is required for delivery! Please enter your mobile number.';
      setValidationError(msg);
      Alert.alert(isBangla ? 'মোবাইল নম্বর আবশ্যিক' : 'Phone Number Required', msg);
      return;
    }

    // 2. Delivery Address Validation
    let isAddressValid = false;
    let addressMsg = '';

    if (addressOption === 'saved') {
      if (savedAddress && savedAddress.trim()) {
        isAddressValid = true;
      } else {
        addressMsg = isBangla
          ? 'সংরক্ষিত কোনো ঠিকানা নেই! জিপিএস দিয়ে অটো ডিটেক্ট করুন অথবা কাস্টম ঠিকানা প্রদান করুন।'
          : 'No saved address available! Auto-detect via GPS or enter custom address.';
      }
    } else if (addressOption === 'location') {
      if (detectedAddress && detectedAddress.trim()) {
        isAddressValid = true;
      } else {
        addressMsg = isBangla
          ? 'জিপিএস ঠিকানা সনাক্ত করা হয়নি! "Use Current Location" বাটনে ক্লিক করে ঠিকানা সনাক্ত করুন।'
          : 'GPS location not detected! Please click "Use Current Location" button.';
      }
    } else if (addressOption === 'custom') {
      if (customAddress && customAddress.trim()) {
        isAddressValid = true;
      } else {
        addressMsg = isBangla
          ? 'কাস্টম ঠিকানার ঘরটিতে আপনার পুরো ডেলিভারি ঠিকানা লিখুন।'
          : 'Please type your house, road and area in custom address.';
      }
    }

    if (!isAddressValid) {
      setValidationError(addressMsg);
      Alert.alert(isBangla ? 'ঠিকানা আবশ্যিক' : 'Delivery Address Required', addressMsg);
      return;
    }

    // 3. Items Selection Validation
    if (selectedItemIds.length === 0) {
      const msg = isBangla
        ? 'অর্ডার প্রসেস করতে অন্তত ১টি পণ্য সিলেক্ট করুন।'
        : 'Please select at least 1 item for checkout.';
      setValidationError(msg);
      Alert.alert(isBangla ? 'পণ্য সিলেক্ট করুন' : 'No Items Selected', msg);
      return;
    }

    // 4. Pharmacy Prescription Validation (MANDATORY ONLY IF API RESULT MARKS PRODUCT AS PRESCRIPTION REQUIRED)
    if (isPrescriptionRequired && !prescriptionUri) {
      const rxItemNames = rxRequiredItems.map((i) => i.name).join(', ');
      const msg = isBangla
        ? `আপনার কার্টের প্রেসক্রিপশন-প্রয়োজনীয় ওষুধের (${rxItemNames}) জন্য ডাক্তারের প্রেসক্রিপশন আপলোড করা বাধ্যতামূলক।`
        : `Prescription upload is required for: ${rxItemNames}`;
      setValidationError(msg);
      Alert.alert(isBangla ? 'প্রেসক্রিপশন আবশ্যক' : 'Prescription Required', msg);
      return;
    }

    const newOrderId = `JB-${Math.floor(100000 + Math.random() * 900000)}`;
    const finalAmount = grandTotal;

    const deliveryAddr =
      addressOption === 'saved'
        ? savedAddress
        : addressOption === 'location'
        ? detectedAddress
        : customAddress;

    const finalCustomerPhone = phoneNumber.trim() || user?.phone || '';
    const finalCustomerName = fullName.trim() || user?.name || 'Customer';

    const structuredAddress = {
      recipientName: finalCustomerName,
      phone: finalCustomerPhone,
      addressLine: deliveryAddr || 'Dhaka, Bangladesh',
      city: 'Dhaka',
      district: null,
    };

    const mappedItems = selectedItems.map((item) => ({
      itemId: item.id,
      id: item.id,
      productId: item.id,
      name: item.name,
      price: item.price,
      unitPrice: item.price,
      quantity: item.quantity,
      image: item.image || (item as any).imageUrl || '',
      imageUrl: item.image || (item as any).imageUrl || '',
      variantId: (item as any).variantId || null,
    }));

    const resolvedDeliveryTime =
      foodDeliveryTime === 'Custom Time'
        ? customFoodDeliveryTime.trim() || 'Custom Time'
        : foodDeliveryTime;

    const noteParts: string[] = [];
    if (orderNotes.trim()) noteParts.push(orderNotes.trim());
    if (isFoodOrder) noteParts.push(`[Delivery Time: ${resolvedDeliveryTime}]`);
    if (isPharmacyOrder && prescriptionUri) noteParts.push('[Prescription Attached]');

    const orderPayload = {
      orderId: newOrderId,
      items: mappedItems,
      customer: {
        name: finalCustomerName,
        email: emailAddress.trim() || user?.email || undefined,
        phone: finalCustomerPhone,
      },
      deliveryAddress: structuredAddress,
      paymentMethod: paymentMethod.toUpperCase(),
      subtotal,
      deliveryCharge,
      discount: appliedDiscount,
      total: finalAmount,
      notes: noteParts.length > 0 ? noteParts.join(' ') : undefined,
      prescriptionImage: isPharmacyOrder && prescriptionUri ? prescriptionUri : undefined,
    };

    // 1. If Cash on Delivery (COD), place order directly (blocked for Pre-Order)
    if (paymentMethod === 'cod') {
      if (isPreOrder) {
        Alert.alert(
          isBangla ? 'অ্যাডভান্স পেমেন্ট প্রযোজ্য' : 'Full Advance Payment Required',
          isBangla
            ? 'প্রি-অর্ডার আইটেমের জন্য ক্যাশ অন ডেলিভারি (COD) প্রযোজ্য নয়। অনুগ্রহ করে অনলাইন পেমেন্ট নির্বাচন করুন।'
            : 'Cash on Delivery is not available for Pre-Order items. Please pay 100% in advance.'
        );
        setPaymentMethod('bkash');
        return;
      }
      try {
        const serverRes = await createOrderMutation({
          ...orderPayload,
          paymentStatus: 'UNPAID',
        }).unwrap();

        const finalOrderId =
          serverRes?.order?.saleNumber ||
          serverRes?.orders?.[0]?.saleNumber ||
          serverRes?.order?.id ||
          newOrderId;

        cartStore.clearCart();

        navigation.navigate('OrderSuccessTab', {
          orderId: finalOrderId,
          totalAmount: finalAmount,
          paymentMethod: 'cod' as any,
          paymentStatus: 'pending',
          estimatedDelivery: isBangla ? '৪৫ মিনিট' : '45 Minutes',
        });
      } catch (e: any) {
        console.error('[Checkout] createOrder server rejection:', e);
        const errMsg =
          e?.data?.message ||
          e?.message ||
          (isBangla
            ? 'সার্ভারে অর্ডার পাঠাতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
            : 'Could not place order on server. Please try again.');
        Alert.alert(isBangla ? 'অর্ডার ব্যর্থ হয়েছে' : 'Order Placement Failed', errMsg);
      }
      return;
    }

    // 2. For Digital MFS / Gateway (bKash / Nagad / SSLCommerz): Initiate Payment Session
    try {
      const initRes = await initiatePaymentMutation({
        orderId: newOrderId,
        amount: finalAmount,
        paymentMethod: paymentMethod as 'bkash' | 'nagad' | 'card' | 'sslcommerz',
        customer: {
          name: finalCustomerName,
          email: emailAddress.trim() || user?.email,
          phone: finalCustomerPhone,
        },
      }).unwrap();

      setPaymentSession({
        orderId: newOrderId,
        amount: finalAmount,
        transactionId: initRes?.transactionId || `TRX-${paymentMethod.toUpperCase()}-${Date.now()}`,
        paymentMethod: paymentMethod as any,
      });
      setIsPaymentModalOpen(true);
    } catch (err) {
      console.warn('[Checkout] initiatePayment fallback session:', err);
      setPaymentSession({
        orderId: newOrderId,
        amount: finalAmount,
        transactionId: `TRX-${paymentMethod.toUpperCase()}-${Math.floor(100000 + Math.random() * 900000)}`,
        paymentMethod: paymentMethod as any,
      });
      setIsPaymentModalOpen(true);
    }
  };

  const handlePaymentSuccess = async (result: { transactionId: string; paymentMethod: string }) => {
    setIsPaymentModalOpen(false);

    const deliveryAddr =
      addressOption === 'saved'
        ? savedAddress
        : addressOption === 'location'
        ? detectedAddress
        : customAddress;

    const finalCustomerPhone = phoneNumber.trim() || user?.phone || '';
    const finalCustomerName = fullName.trim() || user?.name || 'Customer';

    const structuredAddress = {
      recipientName: finalCustomerName,
      phone: finalCustomerPhone,
      addressLine: deliveryAddr || 'Dhaka, Bangladesh',
      city: 'Dhaka',
      district: null,
    };

    const mappedItems = selectedItems.map((item) => ({
      itemId: item.id,
      id: item.id,
      productId: item.id,
      name: item.name,
      price: item.price,
      unitPrice: item.price,
      quantity: item.quantity,
      image: item.image || (item as any).imageUrl || '',
      imageUrl: item.image || (item as any).imageUrl || '',
      variantId: (item as any).variantId || null,
    }));

    const fallbackOrderId = paymentSession?.orderId || `JB-${Math.floor(100000 + Math.random() * 900000)}`;

    // Dispatch live order creation to ERP backend with verified 'paid' status and transaction ID
    try {
      const serverRes = await createOrderMutation({
        orderId: fallbackOrderId,
        items: mappedItems,
        customer: {
          name: finalCustomerName,
          email: emailAddress.trim() || user?.email,
          phone: finalCustomerPhone,
        },
        deliveryAddress: structuredAddress,
        paymentMethod: result.paymentMethod.toUpperCase(),
        paymentStatus: 'PAID',
        transactionId: result.transactionId,
        subtotal,
        deliveryCharge,
        discount: appliedDiscount,
        total: grandTotal,
        notes: orderNotes.trim()
          ? `${orderNotes.trim()}${isPharmacyOrder && prescriptionUri ? ' [Prescription Attached]' : ''}`
          : isPharmacyOrder && prescriptionUri
          ? '[Prescription Attached]'
          : undefined,
        prescriptionImage: isPharmacyOrder && prescriptionUri ? prescriptionUri : undefined,
      }).unwrap();

      const finalOrderId =
        serverRes?.order?.saleNumber ||
        serverRes?.orders?.[0]?.saleNumber ||
        serverRes?.order?.id ||
        fallbackOrderId;

      cartStore.clearCart();

      // Automatically notify payment callback on server so /payment/status/:orderId is 100% in sync
      try {
        await paymentCallbackMutation({
          orderId: finalOrderId,
          transactionId: result.transactionId,
          paymentMethod: result.paymentMethod.toUpperCase(),
          status: 'success',
          amount: grandTotal,
          currency: 'BDT',
        }).unwrap();
      } catch (err) {
        console.log('[Checkout] paymentCallback sync note:', err);
      }

      navigation.navigate('OrderSuccessTab', {
        orderId: finalOrderId,
        totalAmount: grandTotal,
        paymentMethod: result.paymentMethod,
        paymentStatus: 'paid',
        transactionId: result.transactionId,
        estimatedDelivery: isBangla ? '৪৫ মিনিট' : '45 Minutes',
      });
    } catch (e: any) {
      console.error('[Checkout] createOrder payment dispatch error:', e);
      const errMsg =
        e?.data?.message ||
        e?.message ||
        (isBangla ? 'পেমেন্ট সম্পন্ন হলেও অর্ডার সার্ভারে রেকর্ড করা যায়নি।' : 'Payment completed but could not record order on server.');
      Alert.alert(isBangla ? 'অর্ডার ত্রুটি' : 'Order Error', errMsg);
    }

    cartStore.clearCart();

    try {
      navigation.navigate('OrderSuccessTab', {
        orderId: fallbackOrderId,
        totalAmount: grandTotal,
        transactionId: result.transactionId,
        paymentMethod: result.paymentMethod,
        paymentStatus: 'paid',
        estimatedDelivery: isBangla ? '৪৫ মিনিট' : '45 Minutes',
      });
    } catch (e) {
      console.log('Navigation error:', e);
      setIsSuccessModalOpen(true);
    }
  };

  const handleOrderSuccessFinish = () => {
    setIsSuccessModalOpen(false);
    cartStore.clearCart();
    try {
      navigation.navigate('OrderSuccessTab', {
        orderId: `JB-${Math.floor(100000 + Math.random() * 900000)}`,
        totalAmount: grandTotal || 195,
        estimatedDelivery: isBangla ? '৪৫ মিনিট' : '45 Minutes',
      });
    } catch (e) {
      console.log('Navigation error:', e);
    }
  };

  return (
    <View className={`flex-1 ${isDarkMode ? 'bg-slate-900' : 'bg-slate-50'}`}>
      <Header showSearchBar={false} />

      {/* STICKY FLOATING VALIDATION NOTIFICATION BANNER */}
      {validationError && (
        <View
          style={{ zIndex: 9999, elevation: 20 }}
          className={`mx-4 mt-3 p-3.5 rounded-2xl border-2 shadow-xl flex-row items-center justify-between ${
            isDarkMode
              ? 'bg-red-950 border-red-700'
              : 'bg-red-50 border-red-400'
          }`}
        >
          <View className="flex-row items-center flex-1 mr-2">
            <Ionicons name="alert-circle" size={22} color="#EF4444" className="mr-2.5" />
            <Text
              className={`text-xs sm:text-sm font-black leading-snug flex-1 ${
                isDarkMode ? 'text-red-200' : 'text-red-900'
              }`}
            >
              {validationError}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setValidationError(null)}
            className={`w-7 h-7 rounded-full items-center justify-center ml-2 ${
              isDarkMode ? 'bg-red-900/60' : 'bg-red-200/60'
            }`}
          >
            <Ionicons name="close" size={18} color="#EF4444" />
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 60 }}
        className="px-4 pt-4"
      >

        {/* Top Title Section */}
        <View className="mb-4">
          <View className="flex-row items-center gap-2.5 mb-1.5">
            <View
              style={{ backgroundColor: activeCategoryColor + '18' }}
              className="w-10 h-10 rounded-2xl items-center justify-center"
            >
              <Ionicons name="bag-handle" size={22} color={activeCategoryColor} />
            </View>
            <Text
              className={`text-xl sm:text-2xl font-black tracking-tight ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              Store & {categoryTitle} Checkout
            </Text>
          </View>
          <Text
            className={`text-xs sm:text-sm font-medium mb-3 ${
              isDarkMode ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Review items, configure delivery parameters, and choose payment.
          </Text>

          {/* Filter Pill */}
          <View className="flex-row items-center">
            <View
              style={{
                backgroundColor: activeCategoryColor + '18',
                borderColor: activeCategoryColor + '40',
              }}
              className="px-3.5 py-1.5 rounded-full border flex-row items-center gap-1.5"
            >
              <Ionicons name="cube" size={14} color={activeCategoryColor} />
              <Text
                style={{ color: activeCategoryColor }}
                className="text-xs font-black"
              >
                All Products ({selectedItemIds.length})
              </Text>
            </View>
          </View>
        </View>

        {cartItems.length === 0 ? (
          <EmptyBagCard />
        ) : (
          <>
            {/* SECTION 1: Contact Information */}
        <View
          className={`p-4 rounded-3xl mb-4 ${
            isDarkMode ? 'bg-slate-900' : 'bg-white'
          }`}
        >
          <View className="flex-row items-center gap-2 mb-3.5">
            <View
              style={{ backgroundColor: activeCategoryColor }}
              className="w-6 h-6 rounded-full items-center justify-center"
            >
              <Text className="text-white text-xs font-black">1</Text>
            </View>
            <Ionicons name="person-outline" size={18} color={activeCategoryColor} />
            <Text
              className={`text-base font-extrabold ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              Contact Information
            </Text>
          </View>

          <View className="gap-1 mb-3">
            <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              FULL NAME <Text className="text-red-500">*</Text>
            </Text>
            <View
              className={`flex-row items-center px-3 h-11 rounded-xl border ${
                validationError && !fullName.trim()
                  ? 'border-red-500 bg-red-50/20'
                  : isDarkMode
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <Ionicons name="person-outline" size={16} color={validationError && !fullName.trim() ? '#EF4444' : '#94A3B8'} className="mr-2" />
              <TextInput
                value={fullName}
                onChangeText={(val) => {
                  setFullName(val);
                  if (val.trim()) setValidationError(null);
                }}
                placeholder="Enter your full name"
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                className={`flex-1 text-xs sm:text-sm font-semibold ${
                  isDarkMode ? 'text-slate-100' : 'text-slate-900'
                }`}
              />
            </View>
          </View>

          <View className="gap-1 mb-3">
            <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {isBangla ? 'ফোন নম্বর' : 'PHONE NUMBER'} <Text className="text-red-500">*</Text>
            </Text>
            <View
              className={`flex-row items-center px-3 h-11 rounded-xl border ${
                validationError && !phoneNumber.trim()
                  ? 'border-red-500 bg-red-50/20'
                  : isDarkMode
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <Ionicons
                name="call-outline"
                size={16}
                color={validationError && !phoneNumber.trim() ? '#EF4444' : '#94A3B8'}
                className="mr-2"
              />
              <TextInput
                value={phoneNumber}
                onChangeText={(val) => {
                  setPhoneNumber(val);
                  if (val.trim()) setValidationError(null);
                }}
                placeholder={isBangla ? '০১৭xxxxxxxx (১১ ডিজিট)' : '017XXXXXXXX (11 digits)'}
                keyboardType="phone-pad"
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                className={`flex-1 text-xs sm:text-sm font-semibold ${
                  isDarkMode ? 'text-slate-100' : 'text-slate-900'
                }`}
              />
            </View>
          </View>

          <View className="gap-1">
            <Text className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              EMAIL ADDRESS (OPTIONAL)
            </Text>
            <View
              className={`flex-row items-center px-3 h-11 rounded-xl border ${
                isDarkMode
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <Ionicons name="mail-outline" size={16} color="#94A3B8" className="mr-2" />
              <TextInput
                value={emailAddress}
                onChangeText={setEmailAddress}
                placeholder="example@email.com"
                keyboardType="email-address"
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                className={`flex-1 text-xs sm:text-sm font-semibold ${
                  isDarkMode ? 'text-slate-100' : 'text-slate-900'
                }`}
              />
            </View>
          </View>
        </View>

        {/* SECTION 2: 1. Delivery Address */}
        <View
          className={`p-4 rounded-3xl mb-4 ${
            isDarkMode ? 'bg-slate-900' : 'bg-white'
          }`}
        >
          <View className="flex-row items-center gap-2 mb-3.5">
            <View
              style={{ backgroundColor: activeCategoryColor }}
              className="w-6 h-6 rounded-full items-center justify-center"
            >
              <Text className="text-white text-xs font-black">2</Text>
            </View>
            <Ionicons name="location-outline" size={18} color={activeCategoryColor} />
            <Text
              className={`text-base font-extrabold ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              1. Delivery Address <Text className="text-red-500">*</Text>
            </Text>
          </View>

          <View className="gap-2.5">
            {/* Option 1: Saved Address */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setAddressOption('saved')}
              style={
                addressOption === 'saved'
                  ? {
                      borderColor: activeCategoryColor,
                      backgroundColor: activeCategoryColor + '10',
                    }
                  : undefined
              }
              className={`p-3 rounded-2xl border ${
                addressOption === 'saved'
                  ? ''
                  : isDarkMode
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <View className="flex-row items-center">
                <Ionicons
                  name={addressOption === 'saved' ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={addressOption === 'saved' ? activeCategoryColor : '#94A3B8'}
                  className="mr-2.5"
                />
                <Text
                  className={`text-sm font-extrabold ${
                    isDarkMode ? 'text-slate-100' : 'text-slate-900'
                  }`}
                >
                  Saved Address
                </Text>
              </View>
              <Text
                className={`text-xs font-medium mt-1 pl-7 leading-relaxed ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {savedAddress
                  ? savedAddress
                  : isBangla
                  ? 'সংরক্ষিত কোনো ঠিকানা নেই। জিপিএস দিয়ে অটো সেট করুন অথবা নতুন ঠিকানা লিখুন।'
                  : 'No saved address available. Use Current Location or enter custom address.'}
              </Text>
              {addressOption === 'saved' && rtkAddresses && rtkAddresses.length > 1 && (
                <View className="flex-row flex-wrap gap-2 mt-2 pl-7">
                  {rtkAddresses.map((addr) => {
                    const isSelected = savedAddress === addr.addressLine;
                    return (
                      <TouchableOpacity
                        key={addr.id}
                        activeOpacity={0.7}
                        onPress={() => setSavedAddress(addr.addressLine)}
                        style={isSelected ? { backgroundColor: activeCategoryColor } : undefined}
                        className={`px-3 py-1.5 rounded-xl border flex-row items-center gap-1.5 ${
                          isSelected
                            ? 'border-transparent'
                            : isDarkMode
                            ? 'bg-slate-900 border-slate-700'
                            : 'bg-slate-100 border-slate-200'
                        }`}
                      >
                        <Ionicons
                          name={(addr.title === 'Home' ? 'home-outline' : addr.title === 'Office' ? 'briefcase-outline' : 'location-outline') as any}
                          size={13}
                          color={isSelected ? '#FFFFFF' : isDarkMode ? '#94A3B8' : '#475569'}
                        />
                        <Text
                          className={`text-xs ${
                            isSelected
                              ? 'font-bold text-white'
                              : isDarkMode
                              ? 'font-semibold text-slate-300'
                              : 'font-semibold text-slate-700'
                          }`}
                        >
                          {addr.title}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </TouchableOpacity>

            {/* Option 2: Use Current Location */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleUseCurrentLocation}
              style={
                addressOption === 'location'
                  ? {
                      borderColor: activeCategoryColor,
                      backgroundColor: activeCategoryColor + '10',
                    }
                  : undefined
              }
              className={`p-3 rounded-2xl border ${
                addressOption === 'location'
                  ? ''
                  : isDarkMode
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center flex-1">
                  <Ionicons
                    name={addressOption === 'location' ? 'radio-button-on' : 'radio-button-off'}
                    size={18}
                    color={addressOption === 'location' ? activeCategoryColor : '#94A3B8'}
                    className="mr-2.5"
                  />
                  <Ionicons name="navigate" size={16} color={activeCategoryColor} className="mr-1.5" />
                  <Text
                    className={`text-sm font-extrabold ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    Use Current Location
                  </Text>
                </View>

                {isLocating && (
                  <View
                    style={{ backgroundColor: activeCategoryColor + '20' }}
                    className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-full"
                  >
                    <ActivityIndicator size="small" color={activeCategoryColor} />
                    <Text
                      style={{ color: activeCategoryColor }}
                      className="text-[10px] font-black"
                    >
                      Detecting...
                    </Text>
                  </View>
                )}
              </View>

              {isLocating ? (
                <Text
                  className={`text-xs font-medium mt-1 pl-7 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {isBangla ? 'GPS অবস্থান পাওয়া যাচ্ছে...' : 'Fetching live GPS location...'}
                </Text>
              ) : detectedAddress && addressOption === 'location' ? (
                <View className="mt-1.5 pl-7">
                  <View className="flex-row items-center gap-1 mb-1">
                    <Ionicons name="checkmark-circle" size={14} color={activeCategoryColor} />
                    <Text
                      style={{ color: activeCategoryColor }}
                      className="text-[11px] font-black uppercase tracking-wider"
                    >
                      {isBangla ? 'লাইভ জিপিএস লোকেশন সেট হয়েছে' : 'LIVE GPS LOCATION DETECTED'}
                    </Text>
                  </View>
                  <Text
                    className={`text-xs font-semibold leading-relaxed ${
                      isDarkMode ? 'text-slate-200' : 'text-slate-800'
                    }`}
                  >
                    {detectedAddress}
                  </Text>
                </View>
              ) : (
                <Text
                  className={`text-xs font-medium mt-1 pl-7 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  Click to auto-detect via GPS
                </Text>
              )}
            </TouchableOpacity>

            {/* Option 3: Enter Custom Address */}
            <View
              style={
                addressOption === 'custom'
                  ? {
                      borderColor: activeCategoryColor,
                      backgroundColor: activeCategoryColor + '10',
                    }
                  : undefined
              }
              className={`p-3 rounded-2xl border ${
                addressOption === 'custom'
                  ? ''
                  : isDarkMode
                  ? 'bg-slate-950 border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setAddressOption('custom')}
              >
                <View className="flex-row items-center">
                  <Ionicons
                    name={addressOption === 'custom' ? 'radio-button-on' : 'radio-button-off'}
                    size={18}
                    color={addressOption === 'custom' ? activeCategoryColor : '#94A3B8'}
                    className="mr-2.5"
                  />
                  <Text
                    className={`text-sm font-extrabold ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    Enter Custom Address
                  </Text>
                </View>
                <Text
                  className={`text-xs font-medium mt-1 pl-7 ${
                    isDarkMode ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  Manually type your delivery address
                </Text>
              </TouchableOpacity>

              {addressOption === 'custom' && (
                <TextInput
                  value={customAddress}
                  onChangeText={setCustomAddress}
                  placeholder="Type house, road, area..."
                  placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                  multiline
                  numberOfLines={2}
                  className={`mt-2.5 ml-7 p-2.5 rounded-xl border text-xs font-medium ${
                    isDarkMode
                      ? 'bg-slate-950 border-slate-800 text-slate-100'
                      : 'bg-white border-slate-200 text-slate-900'
                  }`}
                />
              )}
            </View>
          </View>
        </View>

        {/* PHARMACY CATEGORY ONLY: Doctor's Prescription Upload (Dynamic based on API results) */}
        {isPharmacyOrder && (
          <View
            className={`p-4 rounded-3xl border mb-4 shadow-sm ${
              isPrescriptionRequired && !prescriptionUri && validationError
                ? isDarkMode
                  ? 'bg-rose-950/20 border-rose-500/80 shadow-rose-950/40'
                  : 'bg-rose-50/60 border-rose-400 shadow-rose-200/50'
                : isDarkMode
                ? 'bg-slate-900 border-slate-800'
                : 'bg-white border-slate-100 shadow-slate-200/50'
            }`}
          >
            <View className="flex-row items-center justify-between mb-3.5">
              <View className="flex-row items-center gap-2">
                <View
                  style={{ backgroundColor: activeCategoryColor }}
                  className="w-6 h-6 rounded-full items-center justify-center"
                >
                  <Ionicons name="medkit" size={13} color="#FFFFFF" />
                </View>
                <Text
                  className={`text-base font-extrabold ${
                    isDarkMode ? 'text-slate-50' : 'text-slate-900'
                  }`}
                >
                  {isBangla ? 'ডাক্তারের প্রেসক্রিপশন' : "Doctor's Prescription"}
                </Text>
              </View>

              {/* Status Badge: Mandatory or Optional based on API result */}
              {isPrescriptionRequired ? (
                <View className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/30">
                  <Text className="text-[10px] font-black text-rose-500 uppercase tracking-wider">
                    {isBangla ? 'বাধ্যতামূলক' : 'Required'}
                  </Text>
                </View>
              ) : (
                <View className="px-2.5 py-1 rounded-full bg-teal-500/10 border border-teal-500/30">
                  <Text className="text-[10px] font-black text-teal-600 dark:text-teal-400 uppercase tracking-wider">
                    {isBangla ? 'ঐচ্ছিক' : 'Optional'}
                  </Text>
                </View>
              )}
            </View>

            <Text
              className={`text-xs font-medium mb-3.5 leading-relaxed ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {isPrescriptionRequired
                ? isBangla
                  ? `আপনার কার্টের নির্বাচিত ওষুধের (${rxRequiredItems.map((i) => i.name).join(', ')}) জন্য ডাক্তারের প্রেসক্রিপশন আপলোড করা আবশ্যক।`
                  : `Doctor prescription is required for: ${rxRequiredItems.map((i) => i.name).join(', ')}`
                : isBangla
                ? 'আপনার কার্টের পণ্যগুলোর জন্য প্রেসক্রিপশনের বাধ্যবাধকতা নেই। আপনি চাইলে অতিরিক্ত নির্দেশনার জন্য প্রেসক্রিপশন দিতে পারেন।'
                : 'No prescription is required for these products. You can optionally attach one if you wish.'}
            </Text>

            {prescriptionUri ? (
              <View
                className={`p-3.5 rounded-2xl border ${
                  isDarkMode
                    ? 'bg-emerald-950/20 border-emerald-500/40'
                    : 'bg-emerald-50/80 border-emerald-300'
                }`}
              >
                <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-row items-center gap-2">
                    <Ionicons name="checkmark-circle" size={18} color="#10B981" />
                    <Text className="text-xs font-black text-emerald-600 dark:text-emerald-400">
                      {isBangla ? 'প্রেসক্রিপশন যুক্ত করা হয়েছে' : 'Prescription Attached'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setPrescriptionUri(null)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    className="p-1.5 rounded-full bg-rose-100 dark:bg-rose-900/50"
                  >
                    <Ionicons name="trash-outline" size={15} color="#EF4444" />
                  </TouchableOpacity>
                </View>

                {/* Image Preview */}
                <View className="w-full h-44 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 mb-3 border border-slate-200 dark:border-slate-700">
                  <Image
                    source={{ uri: prescriptionUri }}
                    resizeMode="cover"
                    className="w-full h-full"
                  />
                </View>

                {/* Retake / Change Buttons */}
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    onPress={handleTakePrescriptionPhoto}
                    activeOpacity={0.8}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex-row items-center justify-center gap-1.5"
                  >
                    <Ionicons name="camera-outline" size={15} color={isDarkMode ? '#CBD5E1' : '#475569'} />
                    <Text className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {isBangla ? 'নতুন ছবি তুলুন' : 'Retake'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handlePickPrescriptionImage}
                    activeOpacity={0.8}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex-row items-center justify-center gap-1.5"
                  >
                    <Ionicons name="images-outline" size={15} color={isDarkMode ? '#CBD5E1' : '#475569'} />
                    <Text className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {isBangla ? 'গ্যালারি' : 'Gallery'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View className="gap-2.5">
                <View
                  className={`p-4 rounded-2xl border border-dashed items-center justify-center ${
                    isPrescriptionRequired && validationError && !prescriptionUri
                      ? 'border-rose-400 bg-rose-50/30 dark:bg-rose-950/20'
                      : isDarkMode
                      ? 'border-slate-700 bg-slate-950/50'
                      : 'border-slate-300 bg-slate-50'
                  }`}
                >
                  {isUploadingPrescription ? (
                    <ActivityIndicator size="small" color={activeCategoryColor} className="py-4" />
                  ) : (
                    <>
                      <View
                        style={{ backgroundColor: activeCategoryColor + '15' }}
                        className="w-12 h-12 rounded-full items-center justify-center mb-2.5"
                      >
                        <Ionicons name="cloud-upload-outline" size={24} color={activeCategoryColor} />
                      </View>
                      <Text
                        className={`text-xs font-bold text-center mb-1 ${
                          isDarkMode ? 'text-slate-200' : 'text-slate-800'
                        }`}
                      >
                        {isBangla
                          ? 'প্রেসক্রিপশনের ছবি আপলোড করুন'
                          : 'Upload Doctor Prescription'}
                      </Text>
                      <Text
                        className={`text-[11px] font-medium text-center ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {isBangla
                          ? 'ক্যামেরা দিয়ে ছবি তুলুন বা গ্যালারি থেকে নির্বাচন করুন'
                          : 'Take a camera photo or choose from photo library'}
                      </Text>
                    </>
                  )}
                </View>

                {/* Upload Action Buttons */}
                <View className="flex-row gap-2.5">
                  <TouchableOpacity
                    onPress={handleTakePrescriptionPhoto}
                    activeOpacity={0.8}
                    disabled={isUploadingPrescription}
                    style={{ borderColor: activeCategoryColor + '50' }}
                    className={`flex-1 py-3 px-3 rounded-2xl border flex-row items-center justify-center gap-2 ${
                      isDarkMode ? 'bg-slate-950' : 'bg-white'
                    }`}
                  >
                    <Ionicons name="camera" size={17} color={activeCategoryColor} />
                    <Text
                      style={{ color: activeCategoryColor }}
                      className="text-xs font-black"
                    >
                      {isBangla ? 'ক্যামেরা' : 'Camera'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handlePickPrescriptionImage}
                    activeOpacity={0.8}
                    disabled={isUploadingPrescription}
                    style={{ borderColor: activeCategoryColor + '50' }}
                    className={`flex-1 py-3 px-3 rounded-2xl border flex-row items-center justify-center gap-2 ${
                      isDarkMode ? 'bg-slate-950' : 'bg-white'
                    }`}
                  >
                    <Ionicons name="images" size={17} color={activeCategoryColor} />
                    <Text
                      style={{ color: activeCategoryColor }}
                      className="text-xs font-black"
                    >
                      {isBangla ? 'গ্যালারি' : 'Gallery'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {isPrescriptionRequired && validationError && !prescriptionUri && (
                  <View className="flex-row items-center gap-1.5 mt-1 px-1">
                    <Ionicons name="alert-circle" size={14} color="#EF4444" />
                    <Text className="text-[11px] font-bold text-rose-500">
                      {isBangla
                        ? 'প্রেসক্রিপশন আপলোড করা ছাড়া এই প্রেসক্রিপশন পণ্যগুলো চেকআউট করা যাবে না।'
                        : 'Prescription upload is required to checkout these prescription items.'}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        )}

        {/* FOOD DELIVERY RECEIVE TIME SECTION (Only for Food Category) */}
        {isFoodOrder && (
          <View
            className={`p-4 rounded-3xl mb-4 ${
              isDarkMode ? 'bg-slate-900' : 'bg-white'
            }`}
          >
            <View className="flex-row items-center justify-between mb-3.5">
              <View className="flex-row items-center gap-2 flex-1 pr-2">
                <View
                  style={{ backgroundColor: activeCategoryColor }}
                  className="w-6 h-6 rounded-full items-center justify-center"
                >
                  <Ionicons name="time" size={13} color="#FFFFFF" />
                </View>
                <Text
                  className={`text-base font-extrabold ${
                    isDarkMode ? 'text-slate-50' : 'text-slate-900'
                  }`}
                >
                  {isBangla ? 'ডেলিভারি গ্রহণের সময়' : 'Delivery Receive Time'}
                </Text>
              </View>
              <View
                style={{ backgroundColor: activeCategoryColor + '15' }}
                className="px-2.5 py-1 rounded-full"
              >
                <Text
                  numberOfLines={1}
                  style={{ color: activeCategoryColor }}
                  className="text-[10px] font-black"
                >
                  {foodDeliveryTime === 'Custom Time'
                    ? customFoodDeliveryTime.trim() || 'Custom'
                    : foodDeliveryTime}
                </Text>
              </View>
            </View>

            <View className="flex-row flex-wrap justify-between gap-y-2.5">
              {[
                'ASAP (30-45 mins)',
                '12:00 PM - 1:00 PM',
                '1:00 PM - 2:00 PM',
                '4:00 PM - 5:00 PM',
                '7:00 PM - 8:00 PM',
                '8:00 PM - 9:00 PM',
                'Custom Time',
              ].map((slot) => {
                const isSelected = foodDeliveryTime === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    activeOpacity={0.8}
                    onPress={() => setFoodDeliveryTime(slot)}
                    style={[
                      { width: slot === 'Custom Time' ? '100%' : '48.5%' },
                      isSelected
                        ? { backgroundColor: activeCategoryColor + '14' }
                        : undefined,
                    ]}
                    className={`px-3 py-3 rounded-2xl flex-row items-center gap-2 ${
                      isSelected
                        ? ''
                        : isDarkMode
                        ? 'bg-slate-950'
                        : 'bg-slate-50'
                    }`}
                  >
                    <Ionicons
                      name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                      size={18}
                      color={isSelected ? activeCategoryColor : '#94A3B8'}
                    />
                    <Text
                      numberOfLines={1}
                      className={`text-xs sm:text-sm font-extrabold flex-1 ${
                        isSelected
                          ? isDarkMode
                            ? 'text-slate-50'
                            : 'text-slate-900'
                          : isDarkMode
                          ? 'text-slate-300'
                          : 'text-slate-700'
                      }`}
                    >
                      {slot}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {foodDeliveryTime === 'Custom Time' && (
              <TextInput
                value={customFoodDeliveryTime}
                onChangeText={setCustomFoodDeliveryTime}
                placeholder={
                  isBangla
                    ? 'আপনার পছন্দের সময় লিখুন (যেমন: বিকাল ৫:৩০)'
                    : 'Enter preferred time (e.g. Tomorrow 6:30 PM)'
                }
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                className={`mt-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold ${
                  isDarkMode
                    ? 'bg-slate-950 text-slate-100'
                    : 'bg-slate-50 text-slate-900'
                }`}
              />
            )}
          </View>
        )}

        {/* SECTION 3: 3. Payment Method */}
        <View
          className={`p-4 rounded-3xl mb-4 ${
            isDarkMode ? 'bg-slate-900' : 'bg-white'
          }`}
        >
          <View className="flex-row items-center gap-2 mb-3.5">
            <View
              style={{ backgroundColor: activeCategoryColor }}
              className="w-6 h-6 rounded-full items-center justify-center"
            >
              <Text className="text-white text-xs font-black">3</Text>
            </View>
            <Ionicons name="card-outline" size={18} color={activeCategoryColor} />
            <Text
              className={`text-base font-extrabold ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              3. Payment Method
            </Text>
          </View>

          {isPreOrder && (
            <View
              style={{
                backgroundColor: isDarkMode ? '#1E1B4B' : '#F5F3FF',
                borderColor: isDarkMode ? '#4C1D95' : '#DDD6FE',
                borderWidth: 1,
              }}
              className="p-3 rounded-2xl mb-3 flex-row items-center gap-2"
            >
              <Ionicons name="shield-checkmark" size={18} color="#8B5CF6" />
              <Text
                className={`text-xs font-bold flex-1 ${
                  isDarkMode ? 'text-purple-200' : 'text-purple-900'
                }`}
              >
                {isBangla
                  ? 'প্রি-অর্ডার আইটেমের জন্য ১০০% ফুল অ্যাডভান্স পেমেন্ট প্রযোজ্য। ক্যাশ অন ডেলিভারি (COD) প্রযোজ্য নয়।'
                  : 'Pre-Order requires 100% full advance payment. Cash on Delivery (COD) is not available.'}
              </Text>
            </View>
          )}

          <View className="gap-2.5">
            {[
              { id: 'cod', title: 'Cash on Delivery', sub: 'Pay with physical cash' },
              { id: 'bkash', title: 'bKash Wallet', sub: 'Pay instantly via mobile wallet' },
              { id: 'nagad', title: 'Nagad Wallet', sub: 'Pay instantly via mobile wallet' },
              { id: 'card', title: 'Credit / Debit Card', sub: 'Visa, Mastercard, AMEX' },
            ]
              .filter((pm) => !(isPreOrder && pm.id === 'cod'))
              .map((pm) => {
              const isSelected = paymentMethod === pm.id;
              return (
                <TouchableOpacity
                  key={pm.id}
                  activeOpacity={0.8}
                  onPress={() => setPaymentMethod(pm.id as any)}
                  style={
                    isSelected
                      ? {
                          borderColor: activeCategoryColor,
                          backgroundColor: activeCategoryColor + '10',
                        }
                      : undefined
                  }
                  className={`p-3 rounded-2xl border ${
                    isSelected
                      ? ''
                      : isDarkMode
                      ? 'bg-slate-950 border-slate-800'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <View className="flex-row items-center">
                    <Ionicons
                      name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                      size={18}
                      color={isSelected ? activeCategoryColor : '#94A3B8'}
                      className="mr-2.5"
                    />
                    <Text
                      className={`text-sm font-extrabold ${
                        isDarkMode ? 'text-slate-100' : 'text-slate-900'
                      }`}
                    >
                      {pm.title}
                    </Text>
                  </View>
                  <Text
                    className={`text-xs font-medium mt-1 pl-7 ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-600'
                    }`}
                  >
                    {pm.sub}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* SECTION 4: Order Notes (Optional) */}
        <View
          className={`p-4 rounded-3xl mb-4 ${
            isDarkMode ? 'bg-slate-900' : 'bg-white'
          }`}
        >
          <View className="flex-row items-center mb-3">
            <Ionicons name="document-text-outline" size={18} color="#64748B" className="mr-1.5" />
            <Text
              className={`text-base font-extrabold ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              Order Notes <Text className="text-slate-400 font-medium">(Optional)</Text>
            </Text>
          </View>

          <TextInput
            value={orderNotes}
            onChangeText={setOrderNotes}
            placeholder="Special instructions, requests, or any notes for your order..."
            placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
            multiline
            numberOfLines={3}
            className={`p-3 rounded-2xl border text-xs sm:text-sm font-medium ${
              isDarkMode
                ? 'bg-slate-950 border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          />
        </View>

        {/* SECTION 5: ORDER SUMMARY CARD */}
        <View
          className={`p-4 rounded-3xl mb-4 ${
            isDarkMode ? 'bg-slate-900' : 'bg-white'
          }`}
        >
          {/* Header Row: Title & Select All */}
          <View
            className={`flex-row items-center justify-between pb-3 border-b ${
              isDarkMode ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            <View className="flex-row items-center gap-1.5">
              <Ionicons name="bag-check-outline" size={18} color="#64748B" />
              <Text className="text-xs font-black uppercase tracking-wider text-slate-400">
                ORDER SUMMARY
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleToggleSelectAll}
              className="flex-row items-center gap-1"
            >
              <Ionicons
                name={selectedItemIds.length === cartItems.length ? 'checkmark-circle' : 'ellipse-outline'}
                size={18}
                color={selectedItemIds.length === cartItems.length ? activeCategoryColor : '#94A3B8'}
              />
              <Text
                className={`text-xs font-extrabold ${
                  isDarkMode ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                Select All ({selectedItemIds.length}/{cartItems.length})
              </Text>
            </TouchableOpacity>
          </View>

          {/* Cart Item Row List */}
          <View className="gap-2.5 my-3">
            {cartItems.map((item) => {
              const isSelected = selectedItemIds.includes(item.id);
              return (
                <View
                  key={item.id}
                  style={
                    isSelected
                      ? {
                          borderColor: activeCategoryColor,
                          backgroundColor: activeCategoryColor + '10',
                        }
                      : undefined
                  }
                  className={`flex-row items-center p-2.5 rounded-2xl border ${
                    isSelected
                      ? ''
                      : isDarkMode
                      ? 'bg-slate-950 border-slate-800'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <TouchableOpacity
                    onPress={() => handleToggleItemSelect(item.id)}
                    className="mr-2"
                  >
                    <Ionicons
                      name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={isSelected ? activeCategoryColor : '#CBD5E1'}
                    />
                  </TouchableOpacity>

                  <View className={`w-12 h-12 rounded-xl overflow-hidden items-center justify-center border ${
                    isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'
                  }`}>
                    {item.image ? (
                      <Image
                        source={{ uri: resolveImageUrl(item.image) }}
                        style={{ width: 48, height: 48 }}
                        resizeMode="cover"
                      />
                    ) : (
                      <Ionicons
                        name="bag-handle-outline"
                        size={22}
                        color={isDarkMode ? '#64748B' : '#94A3B8'}
                      />
                    )}
                  </View>

                  <View className="flex-1 px-2.5">
                    <Text
                      numberOfLines={1}
                      className={`text-xs sm:text-sm font-extrabold ${
                        isDarkMode ? 'text-slate-100' : 'text-slate-900'
                      }`}
                    >
                      {item.name}
                    </Text>
                    <View className="flex-row items-center gap-1.5 mt-0.5">
                      <Text className="text-[11px] font-bold text-slate-400">
                        x{item.quantity}
                      </Text>
                      <View
                        style={{ backgroundColor: activeCategoryColor + '20' }}
                        className="px-1.5 py-0.5 rounded"
                      >
                        <Text
                          style={{ color: activeCategoryColor }}
                          className="text-[9px] font-black uppercase"
                        >
                          {activeCategory.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <Text
                    className={`text-sm font-black ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    ৳{item.price * item.quantity}
                  </Text>
                </View>
              );
            })}
          </View>

          {/* Promo / Coupon Input Section */}
          <View
            className={`pt-3 border-t mt-1.5 ${
              isDarkMode ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            <View className="flex-row items-center justify-between gap-1.5 mb-2">
              <View className="flex-row items-center gap-1.5">
                <Ionicons name="pricetag-outline" size={16} color={activeCategoryColor} />
                <Text
                  style={{ color: activeCategoryColor }}
                  className="text-[11px] font-black uppercase tracking-wider"
                >
                  PROMO / COUPON CODE
                </Text>
              </View>
              {appliedCouponCode && (
                <View className="bg-emerald-500/20 px-2.5 py-0.5 rounded-full flex-row items-center gap-1">
                  <Ionicons name="checkmark-circle" size={12} color="#10B981" />
                  <Text className="text-[10px] font-black text-emerald-600 dark:text-emerald-400">
                    {isBangla ? 'প্রযুক্ত হয়েছে' : 'APPLIED'} (-৳{appliedDiscount})
                  </Text>
                </View>
              )}
            </View>

            <View className="flex-row items-center gap-2">
              <TextInput
                value={promoCode}
                onChangeText={setPromoCode}
                editable={!appliedCouponCode}
                placeholder="COUPON CODE (E.G. JADUFIRST)"
                placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                autoCapitalize="characters"
                className={`flex-1 h-11 px-3 rounded-xl border text-xs font-bold ${
                  appliedCouponCode
                    ? isDarkMode
                      ? 'bg-emerald-950/40 border-emerald-600/60 text-emerald-400'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-700'
                    : isDarkMode
                    ? 'bg-slate-950 border-slate-800 text-slate-100'
                    : 'bg-slate-50 border-slate-200 text-slate-900'
                }`}
              />
              {appliedCouponCode ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleRemovePromo}
                  className="px-4 h-11 rounded-xl items-center justify-center bg-red-500 flex-row gap-1"
                >
                  <Ionicons name="close-circle" size={14} color="#FFFFFF" />
                  <Text className="text-xs font-black text-white">
                    {isBangla ? 'বাতিল' : 'CANCEL'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => handleApplyPromo()}
                  style={{ backgroundColor: promoCode.trim() ? activeCategoryColor : isDarkMode ? '#334155' : '#E2E8F0' }}
                  className="px-4 h-11 rounded-xl items-center justify-center"
                >
                  <Text
                    className={`text-xs font-black ${
                      promoCode.trim()
                        ? 'text-white'
                        : isDarkMode
                        ? 'text-slate-400'
                        : 'text-slate-600'
                    }`}
                  >
                    {isBangla ? 'প্রয়োগ' : 'APPLY'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Pricing Breakdown Rows */}
          <View
            className={`pt-3.5 border-t mt-3 gap-2 ${
              isDarkMode ? 'border-slate-800' : 'border-slate-100'
            }`}
          >
            <View className="flex-row items-center justify-between">
              <Text
                className={`text-xs sm:text-sm font-semibold ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                Items Subtotal
              </Text>
              <Text
                className={`text-sm font-extrabold ${
                  isDarkMode ? 'text-slate-100' : 'text-slate-900'
                }`}
              >
                ৳{subtotal}
              </Text>
            </View>

            <View className="flex-row items-center justify-between">
              <Text
                className={`text-xs sm:text-sm font-semibold ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                Delivery Charge
              </Text>
              <Text
                className={`text-sm font-extrabold ${
                  isDarkMode ? 'text-slate-100' : 'text-slate-900'
                }`}
              >
                ৳{deliveryCharge}
              </Text>
            </View>

            {appliedDiscount > 0 && (
              <View className="flex-row items-center justify-between">
                <Text
                  style={{ color: activeCategoryColor }}
                  className="text-xs sm:text-sm font-semibold"
                >
                  Discount (20%)
                </Text>
                <Text
                  style={{ color: activeCategoryColor }}
                  className="text-sm font-extrabold"
                >
                  -৳{appliedDiscount}
                </Text>
              </View>
            )}

            <View
              className={`h-[1px] my-1 ${
                isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
              }`}
            />

            <View className="flex-row items-center justify-between">
              <Text
                className={`text-base font-black ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                Amount Pay
              </Text>
              <Text
                style={{ color: activeCategoryColor }}
                className="text-xl font-black"
              >
                ৳{grandTotal}
              </Text>
            </View>
          </View>

          {/* Place Secure Order Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handlePlaceOrder}
            style={{ backgroundColor: activeCategoryColor, shadowColor: activeCategoryColor }}
            className="mt-4 mb-2 py-4 rounded-2xl flex-row items-center justify-center shadow-lg"
          >
            <Text className="text-white text-sm font-black uppercase tracking-wider">
              PLACE SECURE ORDER
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" className="ml-1.5" />
          </TouchableOpacity>
        </View>
        </>
        )}
      </ScrollView>

      {/* SUCCESS MODAL */}
      <Modal
        visible={isSuccessModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsSuccessModalOpen(false)}
      >
        <View className="flex-1 bg-black/60 items-center justify-center p-6">
          <View
            className={`w-full max-w-sm p-6 rounded-3xl items-center shadow-xl ${
              isDarkMode ? 'bg-slate-900' : 'bg-white'
            }`}
          >
            <View
              style={{ backgroundColor: activeCategoryColor }}
              className="w-16 h-16 rounded-full items-center justify-center mb-4"
            >
              <Ionicons name="checkmark" size={36} color="#FFFFFF" />
            </View>

            <Text
              className={`text-xl font-black text-center mb-2 ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              {isBangla ? 'অর্ডার সফল হয়েছে!' : 'Order Placed Successfully!'}
            </Text>

            <Text
              className={`text-xs sm:text-sm font-medium text-center leading-relaxed mb-6 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              {isBangla
                ? `আপনার মোট বিল ৳${grandTotal}। দ্রুত ডেলিভারির জন্য প্রসেসিং করা হচ্ছে।`
                : `Your order total total is ৳${grandTotal}. Thank you for shopping with Jadubazar!`}
            </Text>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleOrderSuccessFinish}
              style={{ backgroundColor: activeCategoryColor }}
              className="w-full py-3 rounded-xl items-center justify-center"
            >
              <Text className="text-white text-sm font-extrabold">
                {isBangla ? 'হোম পেজে ফিরে যান' : 'Back to Home'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* DIGITAL PAYMENT GATEWAY MODAL (bKash / Nagad / SSLCommerz) */}
      {paymentSession && (
        <PaymentGatewayModal
          visible={isPaymentModalOpen}
          orderId={paymentSession.orderId}
          amount={paymentSession.amount}
          paymentMethod={paymentSession.paymentMethod}
          transactionId={paymentSession.transactionId}
          onClose={() => setIsPaymentModalOpen(false)}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </View>
  );
};
