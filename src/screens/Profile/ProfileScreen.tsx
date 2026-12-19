import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Image,
  Linking,
  Platform,
  Modal,
  TouchableWithoutFeedback,
  ActivityIndicator,
  DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { rootNavigate } from '../../navigation/navigationRef';
import { useRoute, useNavigation, useIsFocused, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useMenuDrawer } from '../../context/MenuDrawerContext';
import { useUser } from '../../context/UserContext';
import { useCategory } from '../../context/CategoryContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from '../../components/common/AppText';
import { RiderChatModal } from '../../components/order/RiderChatModal';
import { startGlobalSupportCall } from '../../components/common/SupportChatFloatingButton';
import { requestMicrophonePermission } from '../../utils/permissionHelper';
import { reviewService, formatReviewDate } from '../../api/services/review.service';
import { DefaultUserAvatar } from '../../components/common/DefaultUserAvatar';
import { API_BASE_URL, resolveImageUrl } from '../../api/config';
import { storage } from '../../storage/storage';
import { authService } from '../../api/services/auth.service';
import { addressService } from '../../api/services/address.service';
import { useChangePasswordMutation, useDeleteAccountMutation } from '../../api/rtk/authApi';
import { useGetRidersQuery, useGetOrdersQuery } from '../../api/rtk/orderApi';
import { useGetWishlistQuery } from '../../api/rtk/wishlistApi';
import { wishlistStore } from '../../store/wishlistStore';
import {
  useGetAddressesQuery,
  useAddAddressMutation,
  useUpdateAddressMutation,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
} from '../../api/rtk/addressApi';
import * as ImagePicker from 'expo-image-picker';
import { uploadService } from '../../api/services/upload.service';
import { formatAmount } from '../../utils/formatPrice';

export interface SavedAddressItem {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  addressLine: string;
  isDefault: boolean;
}

export interface DeliveryOrderItem {
  id: string;
  date: string;
  status: 'active' | 'completed' | 'cancelled';
  statusLabelEn: string;
  statusLabelBn: string;
  totalAmount: number;
  itemsSummary: string;
  deliveryAddress: string;
  rider?: {
    name: string;
    rating: number;
    phone: string;
    vehicleInfo: string;
    photoUrl: string;
    deliveryCount: string;
  };
}

export interface UserReviewItem {
  id: string;
  itemName: string;
  category: string;
  date: string;
  rating: number;
  comment: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  time: string;
  message: string;
  icon: keyof typeof Ionicons.glyphMap;
  type?: 'promo' | 'order' | 'system';
  isRead?: boolean;
}

const getOrderBadgeStyle = (status: string, isDark: boolean) => {
  const s = String(status || '').toUpperCase();
  if (s.includes('DELIVERED')) {
    return {
      bg: isDark ? 'rgba(16, 185, 129, 0.16)' : '#ECFDF5',
      border: isDark ? '#059669' : '#A7F3D0',
      text: isDark ? '#34D399' : '#059669',
    };
  }
  if (s.includes('CANCEL')) {
    return {
      bg: isDark ? 'rgba(239, 68, 68, 0.16)' : '#FEF2F2',
      border: isDark ? '#DC2626' : '#FECACA',
      text: isDark ? '#F87171' : '#DC2626',
    };
  }
  // ORDER CONFIRMED / OUT FOR DELIVERY (Amber / Warm Gold matching screenshot)
  return {
    bg: isDark ? 'rgba(245, 158, 11, 0.16)' : '#FFFBEB',
    border: isDark ? 'rgba(245, 158, 11, 0.45)' : '#FDE68A',
    text: isDark ? '#FBBF24' : '#D97706',
  };
};

export const ProfileScreen: React.FC = () => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { openMenuDrawer, openAccountSideDrawer } = useMenuDrawer();
  const { user, updateUser, saveProfileToServer, refreshUserProfile, logoutUser, isLoggedIn } = useUser();
  const { activeCategoryColor } = useCategory();
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const isFirstMount = useRef(true);

  // View state: 'dashboard' | 'settings' | 'delivery' | 'addresses' | 'reviews' | 'notifications'
  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'settings' | 'delivery' | 'addresses' | 'reviews' | 'notifications'
  >(() => (route?.params as any)?.viewMode || 'dashboard');

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('SWITCH_PROFILE_TAB', (mode: string) => {
      if (mode) {
        setActiveTab(mode as any);
      }
    });
    return () => {
      sub.remove();
    };
  }, []);

  // Delivery view states
  const [deliveryFilter, setDeliveryFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [searchOrderQuery, setSearchOrderQuery] = useState('');
  const [isChatModalVisible, setIsChatModalVisible] = useState(false);
  const [chatOrderId, setChatOrderId] = useState('');
  const [chatRiderName, setChatRiderName] = useState('');
  const [deliveryOrders, setDeliveryOrders] = useState<DeliveryOrderItem[]>([]);
  const [userReviews, setUserReviews] = useState<UserReviewItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  // Real-time API Queries for Dashboard
  const { data: myOrdersData, refetch: refetchOrders } = useGetOrdersQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });

  useFocusEffect(
    useCallback(() => {
      try {
        refetchOrders?.();
      } catch (e) {}
    }, [refetchOrders])
  );
  const { data: rtkWishlist, refetch: refetchWishlist } = useGetWishlistQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [localWishlistCount, setLocalWishlistCount] = useState<number>(wishlistStore.getItems().length);

  useEffect(() => {
    setLocalWishlistCount(wishlistStore.getItems().length);
    const unsub = wishlistStore.subscribe(() => {
      setLocalWishlistCount(wishlistStore.getItems().length);
    });
    return () => unsub();
  }, []);

  const totalOrdersCount = useMemo(() => {
    const list = Array.isArray(myOrdersData)
      ? myOrdersData
      : Array.isArray((myOrdersData as any)?.orders)
      ? (myOrdersData as any).orders
      : Array.isArray((myOrdersData as any)?.data)
      ? (myOrdersData as any).data
      : [];

    const seenIds = new Set<string>();
    const seenGroups = new Set<string>();
    let count = 0;

    for (const o of list) {
      const ordId = String(o?.id || o?._id || '').trim();
      if (ordId && seenIds.has(ordId)) continue;
      if (ordId) seenIds.add(ordId);

      const groupKey = String(
        o?.orderGroupId || o?.parentOrderId || o?.checkoutId || ''
      ).trim();
      if (groupKey) {
        if (seenGroups.has(groupKey)) continue;
        seenGroups.add(groupKey);
      }

      count += 1;
    }

    return count;
  }, [myOrdersData]);

  const serviceBookingsCount = useMemo(() => {
    const list = Array.isArray(myOrdersData)
      ? myOrdersData
      : (myOrdersData as any)?.orders || (myOrdersData as any)?.data || [];
    return list.filter((o: any) =>
      o.category === 'services' ||
      o.type === 'service' ||
      (o.items && o.items.some((i: any) => i.category === 'services' || i.serviceId))
    ).length;
  }, [myOrdersData]);

  const effectiveWishlistCount = Math.max(
    localWishlistCount,
    Array.isArray(rtkWishlist) ? rtkWishlist.length : 0
  );
  useEffect(() => {
    // Load persisted user submitted reviews
    reviewService.getUserReviews().then((revs) => {
      if (revs && revs.length > 0) {
        setUserReviews(
          revs.map((r) => ({
            id: r.id,
            itemName: r.productTitle || r.restaurantName || 'Product',
            category: r.category ? r.category.toUpperCase() : 'ECOMMERCE',
            date: r.date,
            rating: r.rating,
            comment: r.comment,
          }))
        );
      }
    });
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    if (isFocused) {
      try { refetchOrders?.(); } catch (e) {}
      try { refetchWishlist?.(); } catch (e) {}
      try { refetchAddresses?.(); } catch (e) {}
    }
  }, [isFocused]);

  const activeDeliveriesCount = deliveryOrders.filter((o) => o.status === 'active').length;
  const assignedRidersCount = deliveryOrders.filter((o) => !!o.rider).length;
  const completedDeliveriesCount = deliveryOrders.filter((o) => o.status === 'completed').length;

  const filteredDeliveryOrders = deliveryOrders.filter((order) => {
    const matchesFilter =
      deliveryFilter === 'all'
        ? true
        : deliveryFilter === 'active'
        ? order.status === 'active'
        : order.status === 'completed';
    const query = searchOrderQuery.toLowerCase().trim();
    const orderIdStr = String(order.id || '').toLowerCase();
    const riderNameStr = String(order.rider?.name || '').toLowerCase();
    const summaryStr = String(order.itemsSummary || '').toLowerCase();
    const matchesSearch =
      !query ||
      orderIdStr.includes(query) ||
      riderNameStr.includes(query) ||
      summaryStr.includes(query);
    return matchesFilter && matchesSearch;
  });

  // RTK Query Hooks for Auth & Addresses
  const [changePasswordMutation, { isLoading: isRtkChangingPassword }] = useChangePasswordMutation();
  const [deleteAccountMutation, { isLoading: isDeletingAccount }] = useDeleteAccountMutation();
  const { data: rtkAddresses, isLoading: isRtkAddressesLoading, refetch: refetchAddresses } = useGetAddressesQuery();

  const savedAddressesCount = useMemo(() => {
    if (Array.isArray(rtkAddresses)) return rtkAddresses.length;
    if (Array.isArray((rtkAddresses as any)?.addresses)) return (rtkAddresses as any).addresses.length;
    if (Array.isArray((rtkAddresses as any)?.data)) return (rtkAddresses as any).data.length;
    return 0;
  }, [rtkAddresses]);

  const recentOrdersList = useMemo(() => {
    const rawList = Array.isArray(myOrdersData)
      ? myOrdersData
      : Array.isArray((myOrdersData as any)?.orders)
      ? (myOrdersData as any).orders
      : Array.isArray((myOrdersData as any)?.data)
      ? (myOrdersData as any).data
      : [];

    if (rawList && rawList.length > 0) {
      return rawList.slice(0, 3).map((o: any, idx: number) => {
        const orderNumber =
          o.saleNumber ||
          o.orderNumber ||
          o.orderId ||
          `JB-${String(o.id || o._id || (716920 - idx * 431764)).slice(-6).toUpperCase()}`;

        let dateStr = 'Today';
        if (o.createdAt) {
          dateStr = new Date(o.createdAt).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          });
        } else if (o.date) {
          dateStr = o.date;
        }

        let summary = '1 Items (ECOM)';
        if (Array.isArray(o.items) && o.items.length > 0) {
          summary = o.items.map((i: any) => i.name || i.title).filter(Boolean).join(', ');
        } else if (o.itemsSummary) {
          summary = o.itemsSummary;
        }

        const rawStatus = String(o.status || 'ORDER CONFIRMED').toUpperCase();
        let displayStatus = 'ORDER CONFIRMED';
        if (rawStatus.includes('DELIVERED')) displayStatus = 'DELIVERED';
        else if (rawStatus.includes('CANCEL')) displayStatus = 'CANCELLED';
        else if (rawStatus.includes('OUT') || rawStatus.includes('SHIPPED') || rawStatus.includes('RIDER')) displayStatus = 'OUT FOR DELIVERY';
        else if (rawStatus.includes('CONFIRM')) displayStatus = 'ORDER CONFIRMED';
        else displayStatus = rawStatus;

        const total = o.grandTotal || o.totalAmount || o.total || 0;

        return {
          id: o.id || o._id || String(idx),
          orderNumber,
          date: dateStr,
          summary,
          totalAmount: total,
          status: displayStatus,
        };
      });
    }

    // Default matching screenshot when orders are empty in preview
    return [
      {
        id: 'jb-1',
        orderNumber: 'JB-716920',
        date: '30 Oct 2026',
        summary: 'Flash Deal: Compact Travel Umbrella with Auto Open-...',
        totalAmount: 695,
        status: 'ORDER CONFIRMED',
      },
      {
        id: 'jb-2',
        orderNumber: 'JB-285156',
        date: '29 Oct 2026',
        summary: '1 Items (ECOM)',
        totalAmount: 835,
        status: 'OUT FOR DELIVERY',
      },
    ];
  }, [myOrdersData]);

  const activeBookingsList = useMemo(() => {
    const rawList = Array.isArray(myOrdersData)
      ? myOrdersData
      : (myOrdersData as any)?.orders || (myOrdersData as any)?.data || [];
    return rawList.filter(
      (o: any) =>
        (o.category === 'services' || o.type === 'service' || (o.items && o.items.some((i: any) => i.category === 'services' || i.serviceId))) &&
        o.status !== 'COMPLETED' &&
        o.status !== 'CANCELLED'
    );
  }, [myOrdersData]);
  const [addAddressMutation] = useAddAddressMutation();
  const [updateAddressMutation] = useUpdateAddressMutation();
  const [deleteAddressMutation] = useDeleteAddressMutation();
  const [setDefaultAddressMutation] = useSetDefaultAddressMutation();
  const { data: liveRidersData } = useGetRidersQuery(undefined, { skip: !user });

  // Sync assigned delivery riders from live backend /riders API
  useEffect(() => {
    if (liveRidersData?.assignedRiders && Array.isArray(liveRidersData.assignedRiders) && liveRidersData.assignedRiders.length > 0) {
      setDeliveryOrders(
        liveRidersData.assignedRiders.map((item: any) => ({
          id: item.saleNumber || item.orderId || 'ORD-1001',
          date: item.date || 'Today',
          status: (item.orderStatus === 'DELIVERED' ? 'completed' : 'active') as any,
          statusLabelEn: item.orderStatus || 'Out for Delivery',
          statusLabelBn: item.orderStatus === 'DELIVERED' ? 'ডেলিভারি সম্পন্ন' : 'ডেলিভারি চলমান',
          totalAmount: item.totalAmount || item.amount || 0,
          itemsSummary: item.itemsSummary || 'Order Package',
          deliveryAddress: item.address || 'Dhaka, Bangladesh',
          rider: item.rider
            ? {
                name: item.rider.name,
                rating: item.rider.rating || 4.9,
                phone: item.rider.phone || '+880 1700-000000',
                vehicleInfo: item.rider.vehicle || 'Delivery Motorbike',
                photoUrl: resolveImageUrl(item.rider.avatar || item.rider.photoUrl || ''),
                deliveryCount: '50+ deliveries',
              }
            : undefined,
        }))
      );
    }
  }, [liveRidersData]);

  // Saved Addresses State (Populated from backend API with offline cache)
  const [savedAddresses, setSavedAddresses] = useState<SavedAddressItem[]>([]);
  const [isAddressLoading, setIsAddressLoading] = useState(false);
  const [isAddressSaving, setIsAddressSaving] = useState(false);
  const [isDefaultCheckbox, setIsDefaultCheckbox] = useState(false);

  // Sync RTK Addresses cache with screen state
  useEffect(() => {
    if (rtkAddresses && Array.isArray(rtkAddresses)) {
      const mapped: SavedAddressItem[] = rtkAddresses.map((a: any) => ({
        id: String(a.id),
        title: a.title || 'Home',
        icon: (a.title === 'Home' ? 'home-outline' : a.title === 'Office' ? 'briefcase-outline' : 'location-outline') as keyof typeof Ionicons.glyphMap,
        addressLine: a.addressLine || '',
        isDefault: Boolean(a.isDefault),
      }));
      setSavedAddresses(mapped);
      if (user.savedAddressesCount !== mapped.length) {
        updateUser({ savedAddressesCount: mapped.length });
      }
    }
  }, [rtkAddresses, updateUser]);

  // Add/Edit Address Form State
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState('Home');
  const [newAddressDetails, setNewAddressDetails] = useState('');

  const loadAddresses = useCallback(async () => {
    try {
      setIsAddressLoading(true);
      await refetchAddresses();
      const list = await addressService.getAddresses();
      setSavedAddresses(list);
      updateUser({ savedAddressesCount: list.length });
    } catch (err) {
      console.warn('Failed to load addresses:', err);
    } finally {
      setIsAddressLoading(false);
    }
  }, [refetchAddresses, updateUser]);

  useEffect(() => {
    if (activeTab === 'addresses') {
      loadAddresses();
    }
  }, [activeTab, loadAddresses]);

  // Profile Avatar Upload State (POST /api/ecommerce/upload - Multipart form-data)
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const handlePickAndUploadAvatar = async (useCamera: boolean) => {
    try {
      if (useCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(
            isBangla ? 'ক্যামেরা অনুমতি প্রয়োজন' : 'Permission Required',
            isBangla ? 'ক্যামেরা ব্যবহারের অনুমতি দিন।' : 'Camera permission is required.'
          );
          return;
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(
            isBangla ? 'গ্যালারি অনুমতি প্রয়োজন' : 'Permission Required',
            isBangla ? 'গ্যালারি ব্যবহারের অনুমতি দিন।' : 'Media library permission is required.'
          );
          return;
        }
      }

      const pickerFn = useCamera
        ? ImagePicker.launchCameraAsync
        : ImagePicker.launchImageLibraryAsync;

      const result = await pickerFn({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setIsUploadingAvatar(true);

        // Upload avatar using POST /api/ecommerce/upload (Multipart form-data)
        const uploadRes = await uploadService.uploadFile({
          uri: asset.uri,
          folder: 'avatars',
        });

        if (uploadRes?.url) {
          updateUser({ avatar: uploadRes.url });
          Alert.alert(
            isBangla ? 'সফল হয়েছে!' : 'Success!',
            isBangla
              ? 'প্রোফাইল ছবি সফলভাবে আপডেট করা হয়েছে।'
              : 'Profile photo updated successfully.'
          );
        }
      }
    } catch (err) {
      console.warn('[ProfileScreen] Avatar upload error:', err);
      Alert.alert(
        isBangla ? 'আপলোড ব্যর্থ' : 'Upload Failed',
        isBangla ? 'ছবি আপলোড করতে সমস্যা হয়েছে।' : 'Could not upload profile picture.'
      );
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleOpenPhotoOptions = () => {
    Alert.alert(
      isBangla ? 'প্রোফাইল ছবি পরিবর্তন' : 'Change Profile Photo',
      isBangla ? 'ছবি আপলোড করার উৎস নির্বাচন করুন:' : 'Choose photo source:',
      [
        {
          text: isBangla ? 'ক্যামেরা' : 'Camera',
          onPress: () => handlePickAndUploadAvatar(true),
        },
        {
          text: isBangla ? 'গ্যালারি' : 'Gallery',
          onPress: () => handlePickAndUploadAvatar(false),
        },
        {
          text: isBangla ? 'বাতিল' : 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  // Start editing an address
  const handleStartEditAddress = (item: SavedAddressItem) => {
    setEditingAddressId(item.id);
    setNewLabel(item.title);
    setNewAddressDetails(item.addressLine);
    setIsDefaultCheckbox(item.isDefault);
    setIsAddingAddress(true);
  };

  const handleCancelAddressForm = () => {
    setIsAddingAddress(false);
    setEditingAddressId(null);
    setNewAddressDetails('');
    setNewLabel('Home');
    setIsDefaultCheckbox(false);
  };

  // Form State for Profile Settings
  const [fullName, setFullName] = useState(user.name && user.name !== 'User' ? user.name : '');
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [dob, setDob] = useState(user.dateOfBirth);
  const [address, setAddress] = useState(user.address);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Change Password State
  const [isChangePasswordModalVisible, setIsChangePasswordModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword.trim() || !newPassword.trim()) {
      Alert.alert(
        isBangla ? 'ভুল তথ্য' : 'Required Fields',
        isBangla ? 'বর্তমান এবং নতুন পাসওয়ার্ড প্রদান করুন।' : 'Please enter current and new password.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert(
        isBangla ? 'মিল নেই' : 'Mismatch',
        isBangla ? 'নতুন পাসওয়ার্ড নিশ্চিতকরণের সাথে মেলেনি।' : 'New passwords do not match.'
      );
      return;
    }
    setIsChangingPassword(true);
    try {
      const res = await changePasswordMutation({
        currentPassword: currentPassword.trim(),
        newPassword: newPassword.trim(),
      }).unwrap();
      Alert.alert(
        isBangla ? 'সফল হয়েছে' : 'Success',
        res?.message || (isBangla ? 'পাসওয়ার্ড সফলভাবে পরিবর্তন করা হয়েছে।' : 'Password changed successfully.')
      );
      setIsChangePasswordModalVisible(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      Alert.alert(
        isBangla ? 'ব্যর্থ হয়েছে' : 'Failed',
        err?.data?.message || err?.message || (isBangla ? 'পাসওয়ার্ড পরিবর্তন করা যায়নি।' : 'Failed to change password.')
      );
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Synchronize form fields whenever user profile data updates (e.g. from backend / web)
  useEffect(() => {
    if (user.name && user.name !== 'User') {
      setFullName((prev) => {
        // If empty or matches email prefix or user id, populate with real name
        if (!prev || prev === user.id || prev === user.email?.split('@')[0]) {
          return user.name;
        }
        return prev;
      });
    }
    if (user.phone) {
      setPhone((prev) => (!prev ? user.phone : prev));
    }
    if (user.dateOfBirth) {
      setDob((prev) => (!prev ? user.dateOfBirth : prev));
    }
    if (user.address) {
      setAddress((prev) => (!prev ? user.address : prev));
    }
    if (user.email) {
      setEmail((prev) => (!prev ? user.email : prev));
    }
  }, [user.name, user.phone, user.dateOfBirth, user.address, user.email, user.id]);

  // When Profile screen is opened or focused, fetch fresh live profile from ERP server
  useEffect(() => {
    if (isFocused && isLoggedIn) {
      refreshUserProfile().then((fresh) => {
        if (fresh) {
          if (fresh.name && fresh.name !== 'User') setFullName(fresh.name);
          if (fresh.phone) setPhone(fresh.phone);
          if (fresh.dateOfBirth) setDob(fresh.dateOfBirth);
          if (fresh.address) setAddress(fresh.address);
          if (fresh.email) setEmail(fresh.email);
        }
      });
    }
  }, [isFocused, isLoggedIn]);

  // Attempt to restore any cached name, email, or phone if current profile is missing them
  useEffect(() => {
    (async () => {
      try {
        const identifiers = [user.email, user.phone].filter(Boolean);
        for (const id of identifiers) {
          const cachedStr = await storage.getItem(`user_cache_${id.toLowerCase()}`);
          if (cachedStr) {
            const cached = JSON.parse(cachedStr);
            const needsName = (!user.name || user.name === 'User') && Boolean(cached.name && cached.name !== 'User');
            const needsEmail = !user.email && Boolean(cached.email);
            const needsPhone = !user.phone && Boolean(cached.phone);
            if (needsName || needsEmail || needsPhone) {
              updateUser({
                name: needsName ? cached.name : user.name,
                email: needsEmail ? cached.email : user.email,
                phone: needsPhone ? cached.phone : user.phone,
              });
              break;
            }
          }
        }
      } catch (e) {}
    })();
  }, [user.email, user.phone, user.name]);

  const lastParamTimestampRef = useRef<number>(0);
  useEffect(() => {
    const pMode = route?.params?.viewMode;
    const pTime = route?.params?.timestamp;
    if (pMode) {
      if (pTime && pTime !== lastParamTimestampRef.current) {
        lastParamTimestampRef.current = pTime;
        setActiveTab((prev: any) => (prev !== pMode ? pMode : prev));
      } else if (!pTime && isFocused) {
        setActiveTab(pMode);
      }
    }
  }, [isFocused, route?.params?.viewMode, route?.params?.timestamp]);

  const handleSaveProfile = async () => {
    const cleanFullName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanDob = dob.trim();
    const cleanAddress = address.trim();

    setIsSavingProfile(true);
    try {
      await saveProfileToServer({
        name: cleanFullName,
        email: cleanEmail,
        phone: cleanPhone,
        dateOfBirth: cleanDob,
        address: cleanAddress,
        savedAddressesCount: savedAddresses.length,
      });

      Alert.alert(
        isBangla ? 'প্রোফাইল আপডেট হয়েছে' : 'Profile Updated',
        isBangla
          ? 'আপনার প্রোফাইলের নতুন তথ্য সফলভাবে সংরক্ষিত হয়েছে এবং সার্ভারের সাথে সিন্ক হয়েছে।'
          : 'Your profile details have been saved and synced with the server successfully!'
      );
    } catch (err: any) {
      console.warn('Save profile error:', err);
      Alert.alert(
        isBangla ? 'সতর্কতা' : 'Notice',
        isBangla
          ? 'প্রোফাইল ডিভাইসে সংরক্ষিত হয়েছে, তবে সার্ভারে সিঙ্ক করতে সমস্যা হয়েছে।'
          : 'Profile saved locally, but server sync failed. Please check your connection.'
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleOpenChat = (orderId: string, riderName: string) => {
    setChatOrderId(orderId);
    setChatRiderName(riderName);
    setIsChatModalVisible(true);
  };

  const handleCallRider = async (orderId: string, riderName?: string, riderId?: string) => {
    await requestMicrophonePermission(isBangla);
    startGlobalSupportCall(
      orderId,
      riderName || (isBangla ? 'ডেলিভারি রাইডার' : 'Delivery Rider'),
      isBangla ? 'অ্যাসাইনড রাইডার' : 'Assigned Rider',
      riderId
    );
  };

  const handleSetDefaultAddress = async (id: string) => {
    try {
      await setDefaultAddressMutation(id).unwrap();
    } catch (e) {
      console.warn('Backend setDefault failed, attempting fallback:', e);
      try {
        await addressService.setDefaultAddress(id);
      } catch (err) {}
    }
    setSavedAddresses((prev) =>
      prev.map((a) => ({
        ...a,
        isDefault: a.id === id,
      }))
    );
    const selected = savedAddresses.find((a) => a.id === id);
    if (selected) {
      updateUser({ address: selected.addressLine });
    }
  };

  const handleDeleteAddress = (id: string, title: string) => {
    const confirmMessage = isBangla
      ? `আপনি কি নিশ্চিত যে "${title}" ঠিকানাটি মুছে ফেলতে চান?`
      : `Are you sure you want to delete "${title}" address?`;

    const executeDelete = async () => {
      try {
        await deleteAddressMutation(id).unwrap();
      } catch (e) {
        console.warn('Backend delete address failed, attempting fallback:', e);
        try {
          await addressService.deleteAddress(id);
        } catch (err) {}
      }
      setSavedAddresses((prev) => {
        const updated = prev.filter((a) => a.id !== id);
        updateUser({ savedAddressesCount: updated.length });
        return updated;
      });
    };

    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && window.confirm(confirmMessage)) {
        executeDelete();
      }
    } else {
      Alert.alert(
        isBangla ? 'ঠিকানা মুছুন' : 'Delete Address',
        confirmMessage,
        [
          { text: isBangla ? 'বাতিল' : 'Cancel', style: 'cancel' },
          {
            text: isBangla ? 'মুছে ফেলুন' : 'Delete',
            style: 'destructive',
            onPress: executeDelete,
          },
        ]
      );
    }
  };

  const handleSaveNewAddress = async () => {
    if (!newAddressDetails.trim()) {
      Alert.alert(
        isBangla ? 'ঠিকানা প্রয়োজন' : 'Address Required',
        isBangla ? 'অনুগ্রহ করে ঠিকানা লিখুন।' : 'Please enter your street address and details.'
      );
      return;
    }

    const iconName: keyof typeof Ionicons.glyphMap =
      newLabel === 'Home'
        ? 'home-outline'
        : newLabel === 'Office'
        ? 'briefcase-outline'
        : 'location-outline';

    setIsAddressSaving(true);
    try {
      if (editingAddressId) {
        // Update existing address via RTK Query (PATCH /api/ecommerce/client/addresses/[id])
        await updateAddressMutation({
          id: editingAddressId,
          data: {
            title: newLabel,
            addressLine: newAddressDetails.trim(),
            isDefault: isDefaultCheckbox,
          },
        }).unwrap();

        if (isDefaultCheckbox) {
          await setDefaultAddressMutation(editingAddressId).unwrap().catch(() => {});
        }

        setSavedAddresses((prev) =>
          prev.map((item) =>
            item.id === editingAddressId
              ? {
                  ...item,
                  title: newLabel,
                  icon: iconName,
                  addressLine: newAddressDetails.trim(),
                  isDefault: isDefaultCheckbox ? true : item.isDefault,
                }
              : isDefaultCheckbox
              ? { ...item, isDefault: false }
              : item
          )
        );

        if (isDefaultCheckbox) {
          updateUser({ address: newAddressDetails.trim() });
        }
        setEditingAddressId(null);
      } else {
        // Add new address via RTK Query (POST /api/ecommerce/client/addresses)
        const isFirstOrChecked = isDefaultCheckbox || savedAddresses.length === 0;
        const created: any = await addAddressMutation({
          title: newLabel,
          addressLine: newAddressDetails.trim(),
          isDefault: isFirstOrChecked,
        }).unwrap();

        const newAddr: SavedAddressItem = {
          id: created?.id || `addr-${Date.now()}`,
          title: created?.title || newLabel,
          icon: iconName,
          addressLine: created?.addressLine || newAddressDetails.trim(),
          isDefault: created?.isDefault ?? isFirstOrChecked,
        };

        setSavedAddresses((prev) => {
          let updated = isFirstOrChecked
            ? prev.map((a) => ({ ...a, isDefault: false }))
            : [...prev];
          updated = [...updated, newAddr];
          updateUser({
            savedAddressesCount: updated.length,
            ...(isFirstOrChecked ? { address: newAddr.addressLine } : {}),
          });
          return updated;
        });
      }

      setNewAddressDetails('');
      setNewLabel('Home');
      setIsDefaultCheckbox(false);
      setIsAddingAddress(false);

      Alert.alert(
        isBangla ? 'ঠিকানা সংরক্ষণ হয়েছে' : 'Address Saved',
        isBangla
          ? 'আপনার ঠিকানা সফলভাবে সংরক্ষিত হয়েছে।'
          : 'Address has been saved successfully!'
      );
    } catch (err: any) {
      console.warn('Error saving address:', err);
      Alert.alert(
        isBangla ? 'ত্রুটি' : 'Error',
        err?.data?.message || err?.message || (isBangla ? 'ঠিকানা সংরক্ষণ করতে ব্যর্থ হয়েছে।' : 'Failed to save address.')
      );
    } finally {
      setIsAddressSaving(false);
    }
  };

  return (
    <View className={`flex-1 ${isDarkMode ? 'bg-slate-950' : 'bg-[#F8FAFC]'}`}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: isDarkMode ? '#020617' : '#F8FAFC' }} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 16 }}
      >
        {/* 1. TOP HEADER BAR (Flat, Borderless, No Shadow) */}
        <View
          className={`px-4 py-3 rounded-2xl flex-row items-center justify-between ${
            isDarkMode ? 'bg-slate-800' : 'bg-white'
          }`}
        >
          {/* Left Back Button & Title */}
          <View className="flex-row items-center gap-2.5 flex-1 pr-2">
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => {
                if (activeTab !== 'dashboard') {
                  setActiveTab('dashboard');
                } else if (navigation.canGoBack()) {
                  navigation.goBack();
                } else {
                  rootNavigate('HomeTab');
                }
              }}
              style={{
                backgroundColor: isDarkMode ? '#0F172A' : '#F1F5F9',
              }}
              className="w-9 h-9 rounded-full items-center justify-center"
              accessibilityLabel="Back"
            >
              <Ionicons name="arrow-back" size={18} color={isDarkMode ? '#F8FAFC' : '#0F172A'} />
            </TouchableOpacity>

            <Text
              numberOfLines={1}
              className={`text-lg font-black tracking-tight ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              {activeTab === 'dashboard'
                ? 'Dashboard'
                : activeTab === 'delivery'
                ? isBangla
                  ? 'ডেলিভারি ম্যান'
                  : 'Delivery Man'
                : activeTab === 'addresses'
                ? isBangla
                  ? 'সংরক্ষিত ঠিকানা'
                  : 'Saved Addresses'
                : activeTab === 'reviews'
                ? isBangla
                  ? 'আমার রিভিউসমূহ'
                  : 'My Reviews'
                : activeTab === 'notifications'
                ? isBangla
                  ? 'নোটিফিকেশন'
                  : 'Notifications'
                : isBangla
                ? 'প্রোফাইল সেটিংস'
                : 'Profile Settings'}
            </Text>
          </View>
        </View>

        {/* ----------------- 2. REDESIGNED USER DASHBOARD ----------------- */}
        {activeTab === 'dashboard' && (
          <>
            {/* HERO PROFILE SUMMARY BANNER */}
            <View
              style={{
                backgroundColor: isDarkMode ? '#1E293B' : '#0F172A',
                borderRadius: 24,
              }}
              className="p-5"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-3.5 flex-1 pr-2">
                  <View className="w-14 h-14 rounded-2xl overflow-hidden bg-white/10 items-center justify-center">
                    {user?.avatar ? (
                      <Image
                        source={{ uri: resolveImageUrl(user.avatar) }}
                        style={{ width: 56, height: 56 }}
                        resizeMode="cover"
                      />
                    ) : (
                      <DefaultUserAvatar size={56} />
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      {isBangla ? 'স্বাগতম' : 'Welcome Back'}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="text-xl font-black text-white mt-0.5"
                    >
                      {user?.name || user?.firstName || 'Customer'}
                    </Text>
                    {Boolean(user?.phone || user?.email) && (
                      <Text numberOfLines={1} className="text-xs font-medium text-slate-300 mt-0.5">
                        {user?.phone || user?.email}
                      </Text>
                    )}
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setActiveTab('settings')}
                  style={{ backgroundColor: 'rgba(255,255,255,0.14)' }}
                  className="px-3 py-2 rounded-xl flex-row items-center gap-1.5"
                >
                  <Ionicons name="create-outline" size={14} color="#FFFFFF" />
                  <Text className="text-xs font-bold text-white">
                    {isBangla ? 'এডিট' : 'Edit'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Quick Action Shortcuts Row */}
              <View className="flex-row justify-between gap-2 mt-4 pt-4 border-t border-white/10">
                {[
                  {
                    label: isBangla ? 'অর্ডার' : 'Orders',
                    icon: 'receipt-outline' as const,
                    onPress: () => rootNavigate('OrdersTab'),
                  },
                  {
                    label: isBangla ? 'ট্র্যাক' : 'Track',
                    icon: 'navigate-outline' as const,
                    onPress: () => navigation.navigate('OrderTrackingTab'),
                  },
                  {
                    label: isBangla ? 'ঠিকানা' : 'Address',
                    icon: 'location-outline' as const,
                    onPress: () => setActiveTab('addresses'),
                  },
                  {
                    label: isBangla ? 'রিভিউ' : 'Reviews',
                    icon: 'star-outline' as const,
                    onPress: () => setActiveTab('reviews'),
                  },
                ].map((act) => (
                  <TouchableOpacity
                    key={act.label}
                    activeOpacity={0.8}
                    onPress={act.onPress}
                    style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                    className="flex-1 py-2.5 rounded-2xl items-center justify-center gap-1"
                  >
                    <Ionicons name={act.icon} size={17} color="#FFFFFF" />
                    <Text className="text-[11px] font-bold text-slate-200">{act.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* 4 STATS CARDS GRID (2x2 Flat & Borderless) */}
            <View className="flex-row flex-wrap justify-between gap-y-3">
              {/* Stat 1: TOTAL ORDERS */}
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => rootNavigate('OrdersTab')}
                className={`w-[48.5%] p-4 rounded-3xl flex-row items-center gap-3 ${
                  isDarkMode ? 'bg-slate-800' : 'bg-white'
                }`}
              >
                <View
                  className={`w-11 h-11 rounded-2xl items-center justify-center ${
                    isDarkMode ? 'bg-emerald-950/60' : 'bg-emerald-50'
                  }`}
                >
                  <Ionicons name="clipboard-outline" size={20} color="#10B981" />
                </View>
                <View className="flex-1">
                  <Text
                    className={`text-xl font-black ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    {totalOrdersCount}
                  </Text>
                  <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {isBangla ? 'মোট অর্ডার' : 'Orders'}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Stat 2: SERVICE BOOKINGS */}
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => rootNavigate('OrdersTab', { filter: 'SERVICES' })}
                className={`w-[48.5%] p-4 rounded-3xl flex-row items-center gap-3 ${
                  isDarkMode ? 'bg-slate-800' : 'bg-white'
                }`}
              >
                <View
                  className={`w-11 h-11 rounded-2xl items-center justify-center ${
                    isDarkMode ? 'bg-indigo-950/60' : 'bg-indigo-50'
                  }`}
                >
                  <Ionicons name="construct-outline" size={20} color="#6366F1" />
                </View>
                <View className="flex-1">
                  <Text
                    className={`text-xl font-black ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    {serviceBookingsCount}
                  </Text>
                  <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {isBangla ? 'সার্ভিস' : 'Bookings'}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Stat 3: WISHLISTED ITEMS */}
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => rootNavigate('WishlistTab')}
                className={`w-[48.5%] p-4 rounded-3xl flex-row items-center gap-3 ${
                  isDarkMode ? 'bg-slate-800' : 'bg-white'
                }`}
              >
                <View
                  className={`w-11 h-11 rounded-2xl items-center justify-center ${
                    isDarkMode ? 'bg-rose-950/60' : 'bg-rose-50'
                  }`}
                >
                  <Ionicons name="heart-outline" size={20} color="#EF4444" />
                </View>
                <View className="flex-1">
                  <Text
                    className={`text-xl font-black ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    {effectiveWishlistCount}
                  </Text>
                  <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {isBangla ? 'উইশলিস্ট' : 'Wishlist'}
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Stat 4: SAVED ADDRESSES */}
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => setActiveTab('addresses')}
                className={`w-[48.5%] p-4 rounded-3xl flex-row items-center gap-3 ${
                  isDarkMode ? 'bg-slate-800' : 'bg-white'
                }`}
              >
                <View
                  className={`w-11 h-11 rounded-2xl items-center justify-center ${
                    isDarkMode ? 'bg-amber-950/60' : 'bg-amber-50'
                  }`}
                >
                  <Ionicons name="location-outline" size={20} color="#F59E0B" />
                </View>
                <View className="flex-1">
                  <Text
                    className={`text-xl font-black ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    {savedAddressesCount}
                  </Text>
                  <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {isBangla ? 'ঠিকানা' : 'Addresses'}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* 3. RECENT ORDERS CARD (Flat & Borderless) */}
            <View
              className={`p-4 rounded-3xl ${
                isDarkMode ? 'bg-slate-800' : 'bg-white'
              }`}
            >
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center gap-2">
                  <Ionicons name="bag-check-outline" size={18} color={activeCategoryColor} />
                  <Text
                    className={`text-sm font-black tracking-wide uppercase ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-800'
                    }`}
                  >
                    {isBangla ? 'সাম্প্রতিক অর্ডার' : 'Recent Orders'}
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => rootNavigate('OrdersTab')}
                  className="flex-row items-center gap-1"
                >
                  <Text style={{ color: activeCategoryColor }} className="text-xs font-extrabold">
                    {isBangla ? 'সব দেখুন →' : 'View All →'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View className="gap-2.5">
                {recentOrdersList.map((order: any) => (
                  <TouchableOpacity
                    key={order.id}
                    activeOpacity={0.8}
                    onPress={() => rootNavigate('OrdersTab')}
                    className={`p-3.5 rounded-2xl ${
                      isDarkMode ? 'bg-slate-900/70' : 'bg-slate-50'
                    }`}
                  >
                    <View className="flex-row items-center justify-between">
                      <Text
                        className={`text-sm font-black ${
                          isDarkMode ? 'text-slate-100' : 'text-slate-900'
                        }`}
                      >
                        {order.orderNumber}
                      </Text>
                      <Text
                        className={`text-xs font-semibold ${
                          isDarkMode ? 'text-slate-500' : 'text-slate-400'
                        }`}
                      >
                        {order.date}
                      </Text>
                    </View>

                    <Text
                      numberOfLines={1}
                      className={`text-xs font-medium mt-1 mb-2.5 ${
                        isDarkMode ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {order.summary}
                    </Text>

                    <View className="flex-row items-center justify-between">
                      <Text
                        className={`text-base font-black ${
                          isDarkMode ? 'text-slate-50' : 'text-slate-900'
                        }`}
                      >
                        ৳{formatAmount(order.totalAmount)}
                      </Text>
                      {(() => {
                        const badge = getOrderBadgeStyle(order.status, isDarkMode);
                        return (
                          <View
                            style={{
                              backgroundColor: badge.bg,
                              borderRadius: 9999,
                              paddingHorizontal: 10,
                              paddingVertical: 4,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Text
                              style={{
                                color: badge.text,
                                fontSize: 10,
                                fontWeight: '800',
                                letterSpacing: 0.5,
                                textTransform: 'uppercase',
                              }}
                            >
                              {order.status}
                            </Text>
                          </View>
                        );
                      })()}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* 4. ACTIVE BOOKINGS CARD (Flat & Borderless) */}
            <View
              className={`p-4 rounded-3xl ${
                isDarkMode ? 'bg-slate-800' : 'bg-white'
              }`}
            >
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center gap-2">
                  <Ionicons name="calendar-outline" size={18} color="#5B50E6" />
                  <Text
                    className={`text-sm font-black tracking-wide uppercase ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-800'
                    }`}
                  >
                    {isBangla ? 'চলমান সার্ভিস' : 'Active Bookings'}
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => rootNavigate('OrdersTab', { filter: 'SERVICES' })}
                  className="flex-row items-center gap-1"
                >
                  <Text className="text-xs font-extrabold text-[#5B50E6]">
                    {isBangla ? 'সব দেখুন →' : 'View All →'}
                  </Text>
                </TouchableOpacity>
              </View>

              {activeBookingsList.length === 0 ? (
                <View className="py-6 items-center justify-center">
                  <Text
                    className={`text-xs font-semibold mb-2 ${
                      isDarkMode ? 'text-slate-500' : 'text-slate-400'
                    }`}
                  >
                    {isBangla ? 'কোনো চলমান সার্ভিস বুকিং নেই।' : 'No active service bookings.'}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() =>
                      rootNavigate('MainTabs', {
                        screen: 'HomeTab',
                        params: { category: 'services' },
                      })
                    }
                    className="px-4 py-2 rounded-full bg-indigo-50 dark:bg-indigo-950"
                  >
                    <Text className="text-xs font-black text-[#4F46E5] dark:text-indigo-400">
                      {isBangla ? 'সার্ভিস দেখুন' : 'Explore Services'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View className="gap-2.5">
                  {activeBookingsList.slice(0, 2).map((booking: any, idx: number) => (
                    <TouchableOpacity
                      key={booking.id || idx}
                      activeOpacity={0.8}
                      onPress={() => rootNavigate('OrdersTab', { filter: 'SERVICES' })}
                      className={`p-3.5 rounded-2xl ${
                        isDarkMode ? 'bg-slate-900/70' : 'bg-slate-50'
                      }`}
                    >
                      <View className="flex-row items-center justify-between">
                        <Text
                          className={`text-sm font-black ${
                            isDarkMode ? 'text-slate-100' : 'text-slate-900'
                          }`}
                        >
                          {booking.saleNumber || `BK-${String(booking.id || '').slice(-6)}`}
                        </Text>
                        <Text
                          className={`text-xs font-semibold ${
                            isDarkMode ? 'text-slate-500' : 'text-slate-400'
                          }`}
                        >
                          {booking.date || 'Scheduled'}
                        </Text>
                      </View>
                      <Text
                        numberOfLines={1}
                        className={`text-xs font-medium mt-1 mb-2.5 ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {booking.itemsSummary || 'On-Demand Home Service'}
                      </Text>
                      <View className="flex-row items-center justify-between">
                        <Text
                          className={`text-base font-black ${
                            isDarkMode ? 'text-slate-50' : 'text-slate-900'
                          }`}
                        >
                          ৳{formatAmount(booking.grandTotal || booking.totalAmount || 0)}
                        </Text>
                        <View className="px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60">
                          <Text className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 tracking-wider uppercase">
                            {booking.status || 'ACTIVE'}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          </>
        )}


        {/* ----------------- REDESIGNED PROFILE SETTINGS VIEW ----------------- */}
        {activeTab === 'settings' && (
          <View className="gap-4">
            {/* Avatar & Identity Card (Flat & Borderless) */}
            <View
              className={`p-5 rounded-3xl items-center ${
                isDarkMode ? 'bg-slate-800' : 'bg-white'
              }`}
            >
              <View className="relative">
                <DefaultUserAvatar
                  uri={user.avatar}
                  size={86}
                  isDarkMode={isDarkMode}
                  borderColor="#F59E0B"
                />
                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={isUploadingAvatar}
                  onPress={handleOpenPhotoOptions}
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-amber-500 items-center justify-center"
                >
                  {isUploadingAvatar ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Ionicons name="camera" size={14} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              </View>
              <Text
                className={`text-lg font-black mt-3 ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                {user.name && user.name !== 'User'
                  ? user.name
                  : user.email
                  ? user.email.split('@')[0]
                  : (isBangla ? 'নাম নির্ধারণ করা হয়নি' : 'No Name Set')}
              </Text>
              <Text className="text-xs font-semibold text-slate-400 mt-0.5">
                {user.email || user.phone || (isBangla ? 'ইমেইল বা ফোন নেই' : 'No Email or Phone')}
              </Text>
              <View
                className={`flex-row items-center gap-1 px-3 py-1 rounded-full mt-2.5 ${
                  isDarkMode ? 'bg-emerald-950/60' : 'bg-emerald-50'
                }`}
              >
                <Ionicons name="checkmark-circle" size={13} color="#10B981" />
                <Text
                  className={`text-[10px] font-black tracking-wider uppercase ${
                    isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                  }`}
                >
                  {isBangla ? 'ভেরিফাইড ইউজার' : 'VERIFIED USER'}
                </Text>
              </View>
            </View>

            {/* Personal Details Form Card (Flat & Borderless) */}
            <View
              className={`p-5 rounded-3xl ${
                isDarkMode ? 'bg-slate-800' : 'bg-white'
              }`}
            >
              <Text
                className={`text-sm font-black uppercase tracking-wider mb-4 ${
                  isDarkMode ? 'text-slate-200' : 'text-slate-800'
                }`}
              >
                {isBangla ? 'ব্যক্তিগত তথ্য' : 'Personal Information'}
              </Text>

              {/* Form Fields Container */}
              <View className="gap-3.5">
              {/* Field 1: Full Name */}
              <View>
                <Text
                  className={`text-xs font-extrabold mb-1.5 ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {isBangla ? 'সম্পূর্ণ নাম' : 'Full Name'}
                </Text>
                <View
                  className={`flex-row items-center px-3.5 h-12 rounded-2xl ${
                    isDarkMode ? 'bg-slate-900' : 'bg-slate-100'
                  }`}
                >
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color="#94A3B8"
                    style={{ marginRight: 10 }}
                  />
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder={isBangla ? 'আপনার পূর্ণ নাম লিখুন' : 'Enter full name'}
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    className={`flex-1 text-sm font-semibold ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  />
                </View>
              </View>

              {/* Field 2: Email Address */}
              <View>
                <Text
                  className={`text-xs font-extrabold mb-1.5 ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {isBangla ? 'ইমেইল অ্যাড্রেস' : 'Email Address'}
                </Text>
                <View
                  className={`flex-row items-center px-3.5 h-12 rounded-2xl ${
                    isDarkMode ? 'bg-slate-900' : 'bg-slate-100'
                  }`}
                >
                  <Ionicons
                    name="mail-outline"
                    size={18}
                    color="#94A3B8"
                    style={{ marginRight: 10 }}
                  />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    placeholder={isBangla ? 'ইমেইল লিখুন' : 'Enter email'}
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    className={`flex-1 text-sm font-semibold ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  />
                </View>
              </View>

              {/* Field 3: Phone Number */}
              <View>
                <Text
                  className={`text-xs font-extrabold mb-1.5 ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {isBangla ? 'ফোন নম্বর' : 'Phone Number'}
                </Text>
                <View
                  className={`flex-row items-center px-3.5 h-12 rounded-2xl ${
                    isDarkMode ? 'bg-slate-900' : 'bg-slate-100'
                  }`}
                >
                  <Ionicons
                    name="call-outline"
                    size={18}
                    color="#94A3B8"
                    style={{ marginRight: 10 }}
                  />
                  <TextInput
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    placeholder={isBangla ? 'ফোন নম্বর লিখুন' : 'Enter phone number'}
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    className={`flex-1 text-sm font-semibold ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  />
                </View>
              </View>

              {/* Field 4: Date of Birth */}
              <View>
                <Text
                  className={`text-xs font-extrabold mb-1.5 ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {isBangla ? 'জন্ম তারিখ' : 'Date of Birth'}
                </Text>
                <View
                  className={`flex-row items-center px-3.5 h-12 rounded-2xl ${
                    isDarkMode ? 'bg-slate-900' : 'bg-slate-100'
                  }`}
                >
                  <Ionicons
                    name="document-text-outline"
                    size={18}
                    color="#94A3B8"
                    style={{ marginRight: 10 }}
                  />
                  <TextInput
                    value={dob}
                    onChangeText={setDob}
                    placeholder="MM/DD/YYYY"
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    className={`flex-1 text-sm font-semibold ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  />
                  <Ionicons name="calendar-outline" size={18} color="#64748B" />
                </View>
              </View>

              {/* Field 5: Delivery Address */}
              <View>
                <Text
                  className={`text-xs font-extrabold mb-1.5 ${
                    isDarkMode ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  {isBangla ? 'ডেলিভারি ঠিকানা' : 'Delivery Address'}
                </Text>
                <View
                  className={`flex-row items-center px-3.5 h-12 rounded-2xl ${
                    isDarkMode ? 'bg-slate-900' : 'bg-slate-100'
                  }`}
                >
                  <Ionicons
                    name="location-outline"
                    size={18}
                    color="#94A3B8"
                    style={{ marginRight: 10 }}
                  />
                  <TextInput
                    value={address}
                    onChangeText={setAddress}
                    placeholder={isBangla ? 'আপনার ডেলিভারি ঠিকানা লিখুন' : 'Enter delivery address'}
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    className={`flex-1 text-sm font-semibold ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  />
                </View>
              </View>

              {/* Compact Bottom Action Buttons */}
              <View className="mt-2 gap-2.5">
                {/* 1. Primary Save Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={isSavingProfile}
                  onPress={handleSaveProfile}
                  className="w-full py-2.5 rounded-xl bg-[#F59E0B] active:bg-amber-600 items-center justify-center flex-row gap-1.5"
                >
                  {isSavingProfile ? (
                    <>
                      <ActivityIndicator size="small" color="#0F172A" />
                      <Text className="text-xs font-black text-slate-900">
                        {isBangla ? 'সংরক্ষণ হচ্ছে...' : 'Saving...'}
                      </Text>
                    </>
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle-outline" size={16} color="#0F172A" />
                      <Text className="text-xs font-black text-slate-900">
                        {isBangla ? 'সেভ করুন' : 'Save Changes'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                {/* 2. Compact 2-Column Row: Change Password & Log Out */}
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setIsChangePasswordModalVisible(true)}
                    className={`flex-1 py-2.5 px-2.5 rounded-xl items-center justify-center flex-row gap-1.5 ${
                      isDarkMode ? 'bg-slate-900' : 'bg-slate-100'
                    }`}
                  >
                    <Ionicons name="key-outline" size={15} color={isDarkMode ? '#E2E8F0' : '#334155'} />
                    <Text
                      numberOfLines={1}
                      className={`text-xs font-bold ${
                        isDarkMode ? 'text-slate-200' : 'text-slate-700'
                      }`}
                    >
                      {isBangla ? 'পাসওয়ার্ড' : 'Password'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={async () => {
                      const performLogout = async () => {
                        await logoutUser();
                        try {
                          rootNavigate('MainTabs', { screen: 'HomeTab' });
                        } catch (e) {}
                      };

                      if (Platform.OS === 'web') {
                        const confirmed =
                          typeof window !== 'undefined' && typeof window.confirm === 'function'
                            ? window.confirm(
                                isBangla ? 'আপনি কি লগ আউট করতে চান?' : 'Are you sure you want to log out?'
                              )
                            : true;
                        if (confirmed) {
                          await performLogout();
                        }
                        return;
                      }

                      Alert.alert(
                        isBangla ? 'লগ আউট' : 'Log Out',
                        isBangla ? 'আপনি কি লগ আউট করতে চান?' : 'Are you sure you want to log out?',
                        [
                          { text: isBangla ? 'না' : 'Cancel', style: 'cancel' },
                          {
                            text: isBangla ? 'লগ আউট' : 'Log Out',
                            style: 'destructive',
                            onPress: performLogout,
                          },
                        ]
                      );
                    }}
                    className={`flex-1 py-2.5 px-2.5 rounded-xl items-center justify-center flex-row gap-1.5 ${
                      isDarkMode ? 'bg-amber-950/40' : 'bg-amber-50'
                    }`}
                  >
                    <Ionicons name="log-out-outline" size={15} color="#D97706" />
                    <Text className="text-xs font-black text-amber-600 dark:text-amber-400">
                      {isBangla ? 'লগ আউট' : 'Log Out'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* 3. Compact 2-Column Row: Privacy Policy & Delete Account */}
                <View className="flex-row gap-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-800">
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      const apiBase = API_BASE_URL.endsWith('/api/ecommerce')
                        ? API_BASE_URL
                        : `${API_BASE_URL}/api/ecommerce`;
                      const privacyPolicyUrl = `${apiBase}/legal/policies?app=customer`;
                      Linking.openURL(privacyPolicyUrl).catch(() => {
                        Alert.alert(
                          isBangla ? 'প্রাইভেসি পলিসি' : 'Privacy Policy',
                          isBangla
                            ? `বিস্তারিত জানতে ভিজিট করুন: ${privacyPolicyUrl}`
                            : `Visit ${privacyPolicyUrl} to view our Privacy Policy.`
                        );
                      });
                    }}
                    className={`flex-1 py-2 px-2 rounded-xl items-center justify-center flex-row gap-1 ${
                      isDarkMode ? 'bg-slate-900' : 'bg-slate-100'
                    }`}
                  >
                    <Ionicons name="shield-checkmark-outline" size={14} color={isDarkMode ? '#38BDF8' : '#0284C7'} />
                    <Text numberOfLines={1} className={`text-[11px] font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                      {isBangla ? 'প্রাইভেসি পলিসি' : 'Privacy Policy'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    disabled={isDeletingAccount}
                    onPress={() => {
                      Alert.alert(
                        isBangla ? 'অ্যাকাউন্ট ডিলিট করুন' : 'Delete Account',
                        isBangla
                          ? 'আপনি কি নিশ্চিত যে আপনি আপনার JaduBazar অ্যাকাউন্ট এবং ব্যক্তিগত তথ্য স্থায়ীভাবে মুছে ফেলতে চান? এই কাজটি পূর্বাবস্থায় ফেরানো যাবে না।'
                          : 'Are you sure you want to permanently delete your JaduBazar account and personal data? This action cannot be undone.',
                        [
                          { text: isBangla ? 'বাতিল' : 'Cancel', style: 'cancel' },
                          {
                            text: isBangla ? 'হ্যাঁ, ডিলিট করুন' : 'Yes, Delete Account',
                            style: 'destructive',
                            onPress: async () => {
                              try {
                                const res = await deleteAccountMutation({ reason: 'Customer requested account deletion from mobile app' }).unwrap();
                                if (res?.success) {
                                  await logoutUser();
                                  Alert.alert(
                                    isBangla ? 'অ্যাকাউন্ট মুছে ফেলা হয়েছে' : 'Account Deleted',
                                    res.message || (isBangla
                                      ? 'আপনার অ্যাকাউন্ট ও ব্যক্তিগত তথ্য সফলভাবে মুছে ফেলা হয়েছে।'
                                      : 'Your account and personal data have been successfully deleted.')
                                  );
                                } else {
                                  Alert.alert(
                                    isBangla ? 'অনুরোধ ব্যর্থ হয়েছে' : 'Request Failed',
                                    res?.message || (isBangla ? 'অ্যাকাউন্ট ডিলিট করা সম্ভব হয়নি।' : 'Could not delete account.')
                                  );
                                }
                              } catch (err: any) {
                                const errMsg = err?.data?.message || err?.message || (isBangla ? 'অ্যাকাউন্ট মুছতে সমস্যা হয়েছে।' : 'Failed to delete account.');
                                Alert.alert(isBangla ? 'সতর্কতা' : 'Notice', errMsg);
                              }
                            },
                          },
                        ]
                      );
                    }}
                    className={`flex-1 py-2 px-2 rounded-xl items-center justify-center flex-row gap-1 ${
                      isDarkMode ? 'bg-rose-950/30' : 'bg-rose-50'
                    }`}
                  >
                    {isDeletingAccount ? (
                      <ActivityIndicator size="small" color="#FB7185" />
                    ) : (
                      <Ionicons name="trash-outline" size={14} color={isDarkMode ? '#FB7185' : '#E11D48'} />
                    )}
                    <Text numberOfLines={1} className={`text-[11px] font-bold ${isDarkMode ? 'text-rose-400' : 'text-rose-600'}`}>
                      {isDeletingAccount
                        ? (isBangla ? 'মুছে ফেলা হচ্ছে...' : 'Deleting...')
                        : (isBangla ? 'অ্যাকাউন্ট ডিলিট' : 'Delete Account')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            </View>
          </View>
        )}

        {/* ----------------- REDESIGNED SAVED ADDRESSES VIEW ----------------- */}
        {activeTab === 'addresses' && (
          <View
            className={`p-5 rounded-3xl ${
              isDarkMode ? 'bg-slate-800' : 'bg-white'
            }`}
          >
            {/* Title & Description Header */}
            <View className="flex-row items-center justify-between mb-1">
              <Text
                className={`text-lg font-black tracking-tight uppercase ${
                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                }`}
              >
                {isBangla ? 'সংরক্ষিত ঠিকানা' : 'SAVED ADDRESSES'}
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={loadAddresses}
                disabled={isAddressLoading}
                className={`p-2 rounded-xl ${
                  isDarkMode ? 'bg-slate-700' : 'bg-slate-100'
                }`}
              >
                {isAddressLoading ? (
                  <ActivityIndicator size="small" color="#F59E0B" />
                ) : (
                  <Ionicons
                    name="refresh-outline"
                    size={16}
                    color={isDarkMode ? '#94A3B8' : '#64748B'}
                  />
                )}
              </TouchableOpacity>
            </View>
            <Text
              className={`text-xs font-semibold mb-5 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {isBangla
                ? 'দ্রুত কেনাকাটার জন্য আপনার শিপিং ঠিকানাসমূহ পরিচালনা করুন।'
                : 'Manage your shipping destinations for faster checkout experiences.'}
            </Text>

            {/* Addresses List Container */}
            <View className="gap-3.5">
              {isAddressLoading && savedAddresses.length === 0 ? (
                <View className="py-8 items-center justify-center">
                  <ActivityIndicator size="large" color="#F59E0B" />
                  <Text className={`text-xs font-medium mt-2.5 ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                    {isBangla ? 'ঠিকানা লোড হচ্ছে...' : 'Loading addresses...'}
                  </Text>
                </View>
              ) : savedAddresses.length === 0 && !isAddingAddress ? (
                <View
                  className={`p-6 rounded-2xl items-center justify-center text-center ${
                    isDarkMode ? 'bg-slate-900/60' : 'bg-slate-50'
                  }`}
                >
                  <View
                    className={`w-12 h-12 rounded-2xl items-center justify-center mb-2.5 ${
                      isDarkMode ? 'bg-slate-800' : 'bg-white'
                    }`}
                  >
                    <Ionicons name="location-outline" size={24} color="#94A3B8" />
                  </View>
                  <Text className={`text-sm font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    {isBangla ? 'কোনো সংরক্ষিত ঠিকানা নেই' : 'No saved addresses'}
                  </Text>
                  <Text
                    className={`text-xs font-medium text-center mt-1 max-w-[240px] ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-400'
                    }`}
                  >
                    {isBangla
                      ? 'নতুন ডেলিভারি ঠিকানা যোগ করতে নিচের বাটনে চাপুন।'
                      : 'Add a delivery address below for quick checkout.'}
                  </Text>
                </View>
              ) : null}
              {savedAddresses.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.85}
                  onPress={() => handleStartEditAddress(item)}
                  className={`p-4 rounded-2xl border flex-row items-center justify-between cursor-pointer transition-all ${
                    isDarkMode
                      ? 'bg-slate-950/70 border-slate-700 hover:border-amber-500/60'
                      : 'bg-white border-slate-900 hover:border-amber-500'
                  }`}
                >
                  {/* Left Icon Box & Details */}
                  <View className="flex-row items-center flex-1 mr-3">
                    <View
                      className={`w-12 h-12 rounded-2xl items-center justify-center border mr-3.5 ${
                        isDarkMode
                          ? 'bg-slate-900 border-slate-800'
                          : 'bg-slate-50 border-slate-100'
                      }`}
                    >
                      <Ionicons
                        name={item.icon}
                        size={22}
                        color={isDarkMode ? '#94A3B8' : '#475569'}
                      />
                    </View>

                    <View className="flex-1">
                      <View className="flex-row items-center gap-2 flex-wrap">
                        <Text
                          className={`text-base font-black ${
                            isDarkMode ? 'text-slate-50' : 'text-slate-900'
                          }`}
                        >
                          {item.title}
                        </Text>
                        {item.isDefault && (
                          <View
                            className={`px-2 py-0.5 rounded-full border ${
                              isDarkMode
                                ? 'bg-emerald-950/60 border-emerald-800'
                                : 'bg-emerald-50 border-emerald-200'
                            }`}
                          >
                            <Text
                              className={`text-[9px] font-black uppercase ${
                                isDarkMode ? 'text-emerald-400' : 'text-emerald-600'
                              }`}
                            >
                              DEFAULT
                            </Text>
                          </View>
                        )}
                      </View>

                      <Text
                        numberOfLines={2}
                        className={`text-xs font-semibold mt-1 ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {item.addressLine}
                      </Text>
                    </View>
                  </View>

                  {/* Right Action Buttons (Set Default + Edit + Delete) */}
                  <View className="flex-row items-center gap-1.5">
                    {!item.isDefault && (
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={(e) => {
                          e.stopPropagation();
                          handleSetDefaultAddress(item.id);
                        }}
                        className={`px-2 py-1 rounded-lg border ${
                          isDarkMode
                            ? 'bg-slate-900 border-slate-700 active:border-emerald-500'
                            : 'bg-slate-50 border-slate-200 active:border-emerald-500'
                        }`}
                      >
                        <Text
                          className={`text-[10px] font-bold ${
                            isDarkMode ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {isBangla ? 'ডিফল্ট করুন' : 'Make Default'}
                        </Text>
                      </TouchableOpacity>
                    )}

                    {/* Edit Pencil Button */}
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleStartEditAddress(item);
                      }}
                      className={`w-9 h-9 items-center justify-center rounded-xl ${
                        isDarkMode ? 'hover:bg-amber-950/60' : 'hover:bg-amber-100/80'
                      }`}
                    >
                      <Ionicons
                        name="create-outline"
                        size={18}
                        color={isDarkMode ? '#FBBF24' : '#D97706'}
                      />
                    </TouchableOpacity>

                    {/* Trash Delete Button */}
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={(e) => {
                        e.stopPropagation();
                        handleDeleteAddress(item.id, item.title);
                      }}
                      className={`w-9 h-9 items-center justify-center rounded-xl ${
                        isDarkMode ? 'hover:bg-red-950/60' : 'hover:bg-red-100/80'
                      }`}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={19}
                        color={isDarkMode ? '#F87171' : '#DC2626'}
                      />
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}

              {/* Add New Address Form / Button (Dashed Container matching Screenshot 1) */}
              {!isAddingAddress ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    setIsDefaultCheckbox(savedAddresses.length === 0);
                    setIsAddingAddress(true);
                  }}
                  className={`p-4 rounded-2xl border-2 border-dashed items-center justify-center flex-row gap-2 mt-2 ${
                    isDarkMode
                      ? 'border-slate-800 bg-slate-950/50 active:bg-slate-900'
                      : 'border-slate-200 bg-white active:bg-slate-50'
                  }`}
                >
                  <Ionicons name="add" size={20} color={isDarkMode ? '#FBBF24' : '#0F172A'} />
                  <Text
                    className={`text-sm font-black ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {isBangla ? '+ নতুন ঠিকানা যুক্ত করুন' : '+ Add New Address'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <View
                  className={`p-5 rounded-3xl border-2 border-dashed mt-2 ${
                    isDarkMode
                      ? 'border-slate-700 bg-slate-950/80'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  {/* Form Title */}
                  <Text
                    className={`text-base font-black mb-4 ${
                      isDarkMode ? 'text-slate-50' : 'text-slate-900'
                    }`}
                  >
                    {editingAddressId
                      ? isBangla
                        ? 'ঠিকানা পরিবর্তন করুন'
                        : 'Edit Address Details'
                      : isBangla
                      ? 'নতুন ঠিকানা যোগ করুন'
                      : 'Add New Address Details'}
                  </Text>

                  {/* Address Label Field */}
                  <View className="mb-4">
                    <Text
                      className={`text-xs font-extrabold mb-1.5 ${
                        isDarkMode ? 'text-slate-200' : 'text-slate-800'
                      }`}
                    >
                      {isBangla ? 'ঠিকানার লেবেল' : 'Address Label'}
                    </Text>
                    <View className="flex-row items-center gap-2">
                      {['Home', 'Office', 'Other'].map((label) => {
                        const isSelected = newLabel === label;
                        return (
                          <TouchableOpacity
                            key={label}
                            activeOpacity={0.8}
                            onPress={() => setNewLabel(label)}
                            className={`flex-1 py-2.5 px-3 rounded-xl border items-center justify-center flex-row gap-1.5 ${
                              isSelected
                                ? isDarkMode
                                  ? 'bg-amber-950/80 border-amber-600'
                                  : 'bg-white border-slate-900 shadow-sm'
                                : isDarkMode
                                ? 'bg-slate-900 border-slate-800'
                                : 'bg-white border-slate-200'
                            }`}
                          >
                            <Ionicons
                              name={
                                label === 'Home'
                                  ? 'home-outline'
                                  : label === 'Office'
                                  ? 'briefcase-outline'
                                  : 'location-outline'
                              }
                              size={15}
                              color={isSelected ? '#F59E0B' : isDarkMode ? '#94A3B8' : '#64748B'}
                            />
                            <Text
                              className={`text-xs font-black ${
                                isSelected
                                  ? isDarkMode
                                    ? 'text-amber-400'
                                    : 'text-slate-900'
                                  : isDarkMode
                                  ? 'text-slate-400'
                                  : 'text-slate-600'
                              }`}
                            >
                              {label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  {/* Address Details Input Field */}
                  <View className="mb-4">
                    <Text
                      className={`text-xs font-extrabold mb-1.5 ${
                        isDarkMode ? 'text-slate-200' : 'text-slate-800'
                      }`}
                    >
                      {isBangla ? 'ঠিকানার তথ্য' : 'Address Details'}
                    </Text>
                    <View
                      className={`px-3.5 h-12 rounded-xl border flex-row items-center ${
                        isDarkMode ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-200 shadow-sm'
                      }`}
                    >
                      <TextInput
                        value={newAddressDetails}
                        onChangeText={setNewAddressDetails}
                        placeholder={
                          isBangla
                            ? 'রাস্তার নম্বর, ফ্ল্যাট, শহর...'
                            : 'Street address, flat number, city...'
                        }
                        placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                        className={`flex-1 text-xs font-semibold ${
                          isDarkMode ? 'text-slate-100' : 'text-slate-900'
                        }`}
                      />
                    </View>
                  </View>

                  {/* Default Address Checkbox */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setIsDefaultCheckbox(!isDefaultCheckbox)}
                    className="flex-row items-center gap-2 mb-5 cursor-pointer"
                  >
                    <View
                      className={`w-5 h-5 rounded-md border items-center justify-center ${
                        isDefaultCheckbox
                          ? 'bg-[#F59E0B] border-amber-500'
                          : isDarkMode
                          ? 'bg-slate-900 border-slate-700'
                          : 'bg-white border-slate-300'
                      }`}
                    >
                      {isDefaultCheckbox && <Ionicons name="checkmark" size={14} color="#0F172A" />}
                    </View>
                    <Text className={`text-xs font-bold ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                      {isBangla ? 'ডিফল্ট ঠিকানা হিসেবে সেট করুন' : 'Set as default address'}
                    </Text>
                  </TouchableOpacity>

                  {/* Form Action Buttons */}
                  <View className="flex-row items-center justify-end gap-3">
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={handleCancelAddressForm}
                      disabled={isAddressSaving}
                      className={`px-4 py-2.5 rounded-xl ${
                        isDarkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-200/60'
                      }`}
                    >
                      <Text
                        className={`text-xs font-extrabold ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-600'
                        }`}
                      >
                        {isBangla ? 'বাতিল' : 'Cancel'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={handleSaveNewAddress}
                      disabled={isAddressSaving}
                      className="px-5 py-2.5 rounded-xl bg-[#F59E0B] active:bg-amber-600 shadow-sm active:scale-95 flex-row items-center gap-1.5"
                    >
                      {isAddressSaving && <ActivityIndicator size="small" color="#0F172A" />}
                      <Text className="text-xs font-black text-slate-900 tracking-wide">
                        {isAddressSaving
                          ? isBangla
                            ? 'সংরক্ষণ হচ্ছে...'
                            : 'Saving...'
                          : isBangla
                          ? 'ঠিকানা সংরক্ষণ করুন'
                          : 'Save Address'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          </View>
        )}

        {/* ----------------- REDESIGNED MY REVIEWS VIEW ----------------- */}
        {activeTab === 'reviews' && (
          <View
            className={`p-5 rounded-3xl ${
              isDarkMode ? 'bg-slate-800' : 'bg-white'
            }`}
          >
            {/* Title & Description Header */}
            <Text
              className={`text-lg font-black tracking-tight uppercase ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              {isBangla ? 'আমার রিভিউসমূহ' : 'MY PAST REVIEWS'}
            </Text>
            <Text
              className={`text-xs font-semibold mt-1 mb-5 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {isBangla
                ? 'পণ্য এবং সার্ভিসের জন্য আপনার দেওয়া সমস্ত রিভিউ ও রেটিং দেখুন এবং পরিচালনা করুন।'
                : 'Check and manage all reviews and ratings submitted for items and services.'}
            </Text>

            <View className="gap-3.5">
              {userReviews.length === 0 ? (
                <View
                  className={`p-8 rounded-2xl items-center justify-center text-center ${
                    isDarkMode ? 'bg-slate-900/60' : 'bg-slate-50'
                  }`}
                >
                  <View
                    className={`w-14 h-14 rounded-2xl items-center justify-center mb-3 ${
                      isDarkMode ? 'bg-slate-800' : 'bg-amber-50'
                    }`}
                  >
                    <Ionicons name="star-outline" size={26} color="#F59E0B" />
                  </View>
                  <Text
                    className={`text-sm font-bold ${
                      isDarkMode ? 'text-slate-200' : 'text-slate-800'
                    }`}
                  >
                    {isBangla ? 'কোনো রিভিউ পাওয়া যায়নি' : 'No reviews yet'}
                  </Text>
                  <Text
                    className={`text-xs font-medium text-center mt-1 leading-relaxed max-w-[260px] ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {isBangla
                      ? 'আপনার কেনা পণ্য বা সার্ভিসের ওপর কোনো রিভিউ দিলে তা এখানে দেখা যাবে।'
                      : 'Reviews and ratings you submit for completed orders or services will appear here.'}
                  </Text>
                </View>
              ) : (
                userReviews.map((review) => (
                  <View
                    key={review.id}
                    className={`p-4 rounded-2xl ${
                      isDarkMode ? 'bg-slate-900/70' : 'bg-slate-50'
                    }`}
                  >
                    <View className="flex-row items-center justify-between">
                      <Text
                        className={`text-base font-black ${
                          isDarkMode ? 'text-slate-50' : 'text-slate-900'
                        }`}
                      >
                        {review.itemName}
                      </Text>
                      <Text className="text-xs font-bold text-slate-400">
                        {formatReviewDate(review.date, isBangla)}
                      </Text>
                    </View>
                    <Text className="text-[10px] font-black tracking-wider text-slate-400 uppercase mt-0.5 mb-2">
                      {typeof review.category === 'object' && review.category ? ((review.category as any).name || (review.category as any).title || 'Review') : String(review.category || 'Review')}
                    </Text>

                    {/* Stars */}
                    <View className="flex-row items-center gap-1 mb-3">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Ionicons
                          key={s}
                          name={s <= review.rating ? 'star' : 'star-outline'}
                          size={18}
                          color={s <= review.rating ? '#F59E0B' : isDarkMode ? '#475569' : '#CBD5E1'}
                        />
                      ))}
                    </View>

                    {/* Quote Box */}
                    <View
                      className={`p-3.5 rounded-2xl flex-row items-start gap-2.5 ${
                        isDarkMode ? 'bg-slate-800' : 'bg-white'
                      }`}
                    >
                      <Ionicons name="chatbubble-outline" size={16} color="#64748B" style={{ marginTop: 2 }} />
                      <Text
                        className={`flex-1 text-xs font-bold italic leading-relaxed ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-700'
                        }`}
                      >
                        “{review.comment}”
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        )}

        {/* ----------------- REDESIGNED NOTIFICATIONS VIEW ----------------- */}
        {activeTab === 'notifications' && (
          <View
            className={`p-5 rounded-3xl ${
              isDarkMode ? 'bg-slate-800' : 'bg-white'
            }`}
          >
            {/* Title & Description Header */}
            <Text
              className={`text-lg font-black tracking-tight uppercase ${
                isDarkMode ? 'text-slate-50' : 'text-slate-900'
              }`}
            >
              {isBangla ? 'নোটিফিকেশন' : 'NOTIFICATIONS'}
            </Text>
            <Text
              className={`text-xs font-semibold mt-1 mb-5 ${
                isDarkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {isBangla
                ? 'অর্ডার ট্র্যাকিং, সিস্টেম আপডেট এবং বিশেষ অফার কুপনের জন্য আপডেট থাকুন।'
                : 'Stay updated with order logs, system status alert announcements, and hot promo coupons.'}
            </Text>

            <View className="gap-3.5">
              {notifications.length === 0 ? (
                <View
                  className={`p-8 rounded-2xl items-center justify-center text-center ${
                    isDarkMode ? 'bg-slate-900/60' : 'bg-slate-50'
                  }`}
                >
                  <View
                    className={`w-14 h-14 rounded-2xl items-center justify-center mb-3 ${
                      isDarkMode ? 'bg-slate-800' : 'bg-blue-50'
                    }`}
                  >
                    <Ionicons name="notifications-outline" size={26} color="#60A5FA" />
                  </View>
                  <Text
                    className={`text-sm font-bold ${
                      isDarkMode ? 'text-slate-200' : 'text-slate-800'
                    }`}
                  >
                    {isBangla ? 'কোনো নোটিফিকেশন নেই' : 'No notifications yet'}
                  </Text>
                  <Text
                    className={`text-xs font-medium text-center mt-1 leading-relaxed max-w-[260px] ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {isBangla
                      ? 'নতুন অফার, অর্ডার আপডেট অথবা অ্যাকাউন্টের নোটিফিকেশন এখানে পাবেন।'
                      : 'You will receive order logs, hot promo alerts, and system updates here.'}
                  </Text>
                </View>
              ) : (
                notifications.map((notif) => (
                  <View
                    key={notif.id}
                    className={`p-4 rounded-2xl flex-row items-start ${
                      isDarkMode ? 'bg-slate-900/70' : 'bg-slate-50'
                    }`}
                  >
                    {/* Left Icon Container */}
                    <View
                      className={`w-12 h-12 rounded-2xl items-center justify-center mr-3.5 ${
                        isDarkMode ? 'bg-amber-950/60' : 'bg-amber-100/80'
                      }`}
                    >
                      <Ionicons name={notif.icon || 'notifications-outline'} size={22} color={isDarkMode ? '#FBBF24' : '#D97706'} />
                    </View>

                    {/* Right Details */}
                    <View className="flex-1">
                      <View className="flex-row items-center justify-between mb-1">
                        <Text
                          className={`text-sm font-black flex-1 mr-2 ${
                            isDarkMode ? 'text-slate-50' : 'text-slate-900'
                          }`}
                        >
                          {notif.title}
                        </Text>
                        <Text className="text-xs font-bold text-slate-400">{notif.time}</Text>
                      </View>
                      <Text
                        className={`text-xs font-semibold leading-relaxed ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-600'
                        }`}
                      >
                        {notif.message}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </View>
          </View>
        )}
        {activeTab === 'delivery' && (
          <>
            {/* MAIN HUB CARD 1 */}
            <View
              className={`p-5 rounded-2xl border shadow-sm ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
              }`}
            >
              {/* Header Title & Icon */}
              <View className="flex-row items-center gap-3 mb-2">
                <View
                  className={`w-11 h-11 rounded-2xl items-center justify-center border ${
                    isDarkMode
                      ? 'bg-amber-950/60 border-amber-800'
                      : 'bg-amber-50 border-amber-200'
                  }`}
                >
                  <Ionicons name="bicycle" size={24} color="#F59E0B" />
                </View>
                <Text
                  className={`text-lg font-black tracking-tight ${
                    isDarkMode ? 'text-slate-50' : 'text-slate-900'
                  }`}
                >
                  Delivery Partners & Rider Hub
                </Text>
              </View>

              <Text
                className={`text-xs font-semibold leading-relaxed mb-3.5 ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                {isBangla
                  ? 'আপনার প্রতিটি অর্ডারের নির্দিষ্ট ডেলিভারি রাইডারের সাথে সরাসরি মাস্কড কল বা লাইভ চ্যাটের মাধ্যমে যোগাযোগ করুন।'
                  : 'Directly contact assigned delivery partners for each of your orders via secure masked phone calls or live chat.'}
              </Text>

              {/* Masked Calls Badge */}
              <View className="flex-row items-center mb-4">
                <View
                  className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-xl border ${
                    isDarkMode
                      ? 'bg-emerald-950/60 border-emerald-800'
                      : 'bg-emerald-50 border-emerald-200'
                  }`}
                >
                  <Ionicons name="lock-closed-outline" size={14} color="#10B981" />
                  <Text className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    Masked Calls
                  </Text>
                </View>
              </View>

              {/* Divider Line */}
              <View
                className={`h-[1px] w-full mb-4 ${
                  isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                }`}
              />

              {/* 3 STAT CARDS GRID */}
              <View className="gap-3">
                <View className="flex-row items-center gap-3">
                  {/* Stat 1: Active Deliveries */}
                  <View
                    className={`flex-1 p-3.5 rounded-2xl border flex-row items-center gap-3 ${
                      isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50/70 border-slate-100'
                    }`}
                  >
                    <View
                      className={`w-10 h-10 rounded-xl items-center justify-center border ${
                        isDarkMode ? 'bg-emerald-950/80 border-emerald-800' : 'bg-emerald-100/70 border-emerald-200'
                      }`}
                    >
                      <Ionicons name="time-outline" size={20} color={isDarkMode ? '#34D399' : '#059669'} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[10px] font-black text-slate-400 tracking-wider uppercase">
                        ACTIVE DELIVERIES
                      </Text>
                      <Text
                        className={`text-lg font-black ${
                          isDarkMode ? 'text-slate-50' : 'text-slate-900'
                        }`}
                      >
                        {activeDeliveriesCount}
                      </Text>
                    </View>
                  </View>

                  {/* Stat 2: Assigned Riders */}
                  <View
                    className={`flex-1 p-3.5 rounded-2xl border flex-row items-center gap-3 ${
                      isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50/70 border-slate-100'
                    }`}
                  >
                    <View
                      className={`w-10 h-10 rounded-xl items-center justify-center border ${
                        isDarkMode ? 'bg-amber-950/80 border-amber-800' : 'bg-amber-100/70 border-amber-200'
                      }`}
                    >
                      <Ionicons name="bicycle-outline" size={20} color={isDarkMode ? '#FBBF24' : '#D97706'} />
                    </View>
                    <View className="flex-1">
                      <Text className="text-[10px] font-black text-slate-400 tracking-wider uppercase">
                        ASSIGNED RIDERS
                      </Text>
                      <Text
                        className={`text-lg font-black ${
                          isDarkMode ? 'text-slate-50' : 'text-slate-900'
                        }`}
                      >
                        {assignedRidersCount}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Stat 3: Privacy Protection Banner */}
                <View
                  className={`p-3.5 rounded-2xl border flex-row items-center gap-3 ${
                    isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-blue-50/40 border-blue-100/60'
                  }`}
                >
                  <View
                    className={`w-10 h-10 rounded-xl items-center justify-center border ${
                      isDarkMode ? 'bg-blue-950/80 border-blue-800' : 'bg-blue-100/70 border-blue-200'
                    }`}
                  >
                    <Ionicons name="shield-checkmark-outline" size={20} color={isDarkMode ? '#60A5FA' : '#2563EB'} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[10px] font-black text-slate-400 tracking-wider uppercase">
                      PRIVACY PROTECTION
                    </Text>
                    <Text className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                      100% Active
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* FILTER & SEARCH CARD */}
            <View
              className={`p-4 rounded-2xl border shadow-sm ${
                isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'
              }`}
            >
              {/* Filter Pills */}
              <View className="flex-row items-center gap-2 mb-3.5">
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setDeliveryFilter('all')}
                  className={`px-4 py-2 rounded-2xl ${
                    deliveryFilter === 'all'
                      ? 'bg-[#0F172A] shadow-sm'
                      : isDarkMode
                      ? 'bg-slate-800'
                      : 'bg-slate-100'
                  }`}
                >
                  <Text
                    className={`text-xs font-black ${
                      deliveryFilter === 'all'
                        ? 'text-white'
                        : isDarkMode
                        ? 'text-slate-400'
                        : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? 'সব অর্ডার' : 'All Orders'} ({deliveryOrders.length})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setDeliveryFilter('active')}
                  className={`px-4 py-2 rounded-2xl ${
                    deliveryFilter === 'active'
                      ? 'bg-[#0F172A] shadow-sm'
                      : isDarkMode
                      ? 'bg-slate-800'
                      : 'bg-slate-100'
                  }`}
                >
                  <Text
                    className={`text-xs font-black ${
                      deliveryFilter === 'active'
                        ? 'text-white'
                        : isDarkMode
                        ? 'text-slate-400'
                        : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? 'সক্রিয়' : 'Active'} ({activeDeliveriesCount})
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setDeliveryFilter('completed')}
                  className={`px-4 py-2 rounded-2xl ${
                    deliveryFilter === 'completed'
                      ? 'bg-[#0F172A] shadow-sm'
                      : isDarkMode
                      ? 'bg-slate-800'
                      : 'bg-slate-100'
                  }`}
                >
                  <Text
                    className={`text-xs font-black ${
                      deliveryFilter === 'completed'
                        ? 'text-white'
                        : isDarkMode
                        ? 'text-slate-400'
                        : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? 'সম্পন্ন' : 'Completed'} ({completedDeliveriesCount})
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Search Order or Rider Input */}
              <View
                className={`flex-row items-center px-3.5 h-11 rounded-2xl border ${
                  isDarkMode
                    ? 'bg-slate-950 border-slate-800'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <Ionicons name="search-outline" size={17} color="#94A3B8" style={{ marginRight: 8 }} />
                <TextInput
                  value={searchOrderQuery}
                  onChangeText={setSearchOrderQuery}
                  placeholder={isBangla ? 'অর্ডার বা রাইডার খুঁজুন...' : 'Search order or rider...'}
                  placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                  className={`flex-1 text-xs font-semibold py-0 ${
                    isDarkMode ? 'text-slate-100' : 'text-slate-900'
                  }`}
                />
              </View>
            </View>

            {/* RIDER ORDER CARDS LIST */}
            <View className="gap-4">
              {filteredDeliveryOrders.length === 0 ? (
                <View
                  className={`p-8 rounded-3xl border items-center justify-center text-center ${
                    isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
                  }`}
                >
                  <View
                    className={`w-16 h-16 rounded-2xl items-center justify-center mb-3.5 border ${
                      isDarkMode ? 'bg-slate-950/80 border-slate-800' : 'bg-amber-50 border-amber-200'
                    }`}
                  >
                    <Ionicons name="bicycle-outline" size={32} color="#F59E0B" />
                  </View>
                  <Text
                    className={`text-base font-black tracking-tight mb-1 text-center ${
                      isDarkMode ? 'text-slate-100' : 'text-slate-900'
                    }`}
                  >
                    {isBangla ? 'কোনো সক্রিয় ডেলিভারি বা রাইডার নেই' : 'No Active Deliveries or Riders'}
                  </Text>
                  <Text
                    className={`text-xs font-semibold text-center leading-relaxed max-w-[280px] ${
                      isDarkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {isBangla
                      ? 'আপনার কোনো চলমান অর্ডার থাকলে নির্ধারিত ডেলিভারি রাইডারের তথ্য, ফোন ও চ্যাট অপশন এখানে দেখা যাবে।'
                      : 'When you have active orders, assigned delivery partner details, live tracking, and contact options will appear here.'}
                  </Text>
                </View>
              ) : (
                filteredDeliveryOrders.map((order) => (
                  <View
                    key={order.id}
                    className={`p-4 rounded-3xl border shadow-sm ${
                      isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
                    }`}
                  >
                    {/* Header: Order ID & Track */}
                    <View className="flex-row items-center justify-between mb-2">
                      <View className="flex-row items-center gap-2">
                        <Text
                          className={`text-base font-black ${
                            isDarkMode ? 'text-slate-50' : 'text-slate-900'
                          }`}
                        >
                          {order.id}
                        </Text>
                        <Text className="text-xs font-bold text-slate-400">• {order.date}</Text>
                      </View>
                      <View
                        className={`px-2.5 py-0.5 rounded-full border ${
                          isDarkMode
                            ? 'bg-amber-950/60 border-amber-800'
                            : 'bg-amber-50 border-amber-200'
                        }`}
                      >
                        <Text
                          className={`text-[10px] font-black uppercase ${
                            isDarkMode ? 'text-amber-400' : 'text-amber-600'
                          }`}
                        >
                          {isBangla ? order.statusLabelBn : order.statusLabelEn}
                        </Text>
                      </View>
                    </View>

                    {/* Price & Track Link */}
                    <View className="flex-row items-center justify-between mb-4">
                      <Text
                        className={`text-sm font-extrabold ${
                          isDarkMode ? 'text-slate-300' : 'text-slate-700'
                        }`}
                      >
                        Total:{' '}
                        <Text className="font-black text-slate-900 dark:text-slate-50 text-base">
                          ৳{formatAmount(order.totalAmount)}
                        </Text>
                      </Text>

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => navigation.navigate('OrderTrackingTab')}
                        className="flex-row items-center gap-1"
                      >
                        <Text className="text-xs font-black text-amber-600 dark:text-amber-400">
                          {isBangla ? 'ট্র্যাক করুন' : 'Track'}
                        </Text>
                        <Ionicons name="arrow-forward" size={13} color="#F59E0B" />
                      </TouchableOpacity>
                    </View>

                    {/* Divider Line */}
                    <View
                      className={`h-[1px] w-full mb-3.5 ${
                        isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
                      }`}
                    />

                    {/* Ordered Items & Delivery Address */}
                    <View className="mb-4 gap-2">
                      <View>
                        <Text className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase mb-0.5">
                          {isBangla ? 'অর্ডারকৃত আইটেম:' : 'ORDERED ITEMS:'}
                        </Text>
                        <Text
                          className={`text-xs font-bold ${
                            isDarkMode ? 'text-slate-200' : 'text-slate-800'
                          }`}
                        >
                          {order.itemsSummary}
                        </Text>
                      </View>

                      <View>
                        <Text className="text-[10px] font-extrabold text-slate-400 tracking-wider uppercase mb-0.5">
                          {isBangla ? 'ডেলিভারি ঠিকানা:' : 'DELIVERY ADDRESS:'}
                        </Text>
                        <Text
                          numberOfLines={2}
                          className={`text-xs font-semibold ${
                            isDarkMode ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {typeof order.deliveryAddress === 'string'
                            ? order.deliveryAddress
                            : typeof user.address === 'string' && user.address
                            ? user.address
                            : (isBangla ? 'ঠিকানা নির্ধারণ করা হয়নি' : 'No address set')}
                        </Text>
                      </View>
                    </View>

                    {/* RIDER INFO INNER CARD BOX */}
                    {order.rider && (
                      <View
                        className={`p-3.5 rounded-2xl border mb-3 ${
                          isDarkMode
                            ? 'bg-slate-950/70 border-slate-800'
                            : 'bg-slate-50/80 border-slate-100'
                        }`}
                      >
                        <View className="flex-row items-center mb-3">
                          <View className="relative mr-3">
                            <DefaultUserAvatar
                              uri={order.rider.photoUrl}
                              size={48}
                              isDarkMode={isDarkMode}
                            />
                            <View className="w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white absolute bottom-0 right-0" />
                          </View>

                          <View className="flex-1">
                            <View className="flex-row items-center gap-2">
                              <Text
                                className={`text-sm font-black ${
                                  isDarkMode ? 'text-slate-50' : 'text-slate-900'
                                }`}
                              >
                                {order.rider.name}
                              </Text>
                              <View className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30">
                                <Text className="text-[10px] font-black text-amber-600 dark:text-amber-400">
                                  ★ {order.rider.rating}
                                </Text>
                              </View>
                            </View>

                            <View className="flex-row items-center gap-1.5 mt-1">
                              <Ionicons name="bicycle-outline" size={13} color={isDarkMode ? '#94A3B8' : '#64748B'} />
                              <Text
                                numberOfLines={1}
                                className={`text-[11px] font-semibold ${
                                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                                }`}
                              >
                                {order.rider.vehicleInfo} • {order.rider.deliveryCount}
                              </Text>
                            </View>

                            <View className="flex-row items-center gap-1 mt-1">
                              <Ionicons name="lock-closed-outline" size={12} color="#10B981" />
                              <Text className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                {isBangla ? 'নিরাপত্তার জন্য নম্বর মাস্কড' : 'Number Masked For Privacy'}
                              </Text>
                            </View>
                          </View>
                        </View>

                        {/* 2 Action Buttons Grid */}
                        <View className="flex-row items-center gap-2.5">
                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => handleCallRider(order.id, order.rider?.name, (order.rider as any)?.id || (order.rider as any)?._id || (order as any)?.riderId)}
                            className="flex-1 py-3 rounded-xl bg-[#10B981] active:bg-emerald-600 flex-row items-center justify-center gap-1.5 shadow-sm shadow-emerald-500/20"
                          >
                            <Ionicons name="call" size={16} color="#FFFFFF" />
                            <Text className="text-xs font-black text-white">
                              {isBangla ? 'কল রাইডার' : 'Call Rider'}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            activeOpacity={0.85}
                            onPress={() => handleOpenChat(order.id, order.rider?.name || 'Rider')}
                            className="flex-1 py-3 rounded-xl bg-[#F59E0B] active:bg-amber-600 flex-row items-center justify-center gap-1.5 shadow-sm shadow-amber-500/20"
                          >
                            <Ionicons name="chatbox-ellipses" size={16} color="#FFFFFF" />
                            <Text className="text-xs font-black text-white">
                              {isBangla ? 'মেসেজ' : 'Message'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}

                    {/* Instant Message Chips */}
                    {order.rider && (
                      <View className="flex-row items-center gap-2 flex-wrap pt-1">
                        <Text className="text-[11px] font-extrabold text-slate-400 mr-1">
                          {isBangla ? 'দ্রুত বার্তা:' : 'Instant Message:'}
                        </Text>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => handleOpenChat(order.id, order.rider?.name || 'Rider')}
                          className={`px-3 py-1.5 rounded-full border flex-row items-center gap-1.5 ${
                            isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
                          }`}
                        >
                          <Ionicons name="location-outline" size={13} color={isDarkMode ? '#FBBF24' : '#D97706'} />
                          <Text
                            className={`text-xs font-bold ${
                              isDarkMode ? 'text-slate-300' : 'text-slate-700'
                            }`}
                          >
                            {isBangla ? 'আপনি কোন রোডে আছেন?' : 'Which road are you on?'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => handleOpenChat(order.id, order.rider?.name || 'Rider')}
                          className={`px-3 py-1.5 rounded-full border flex-row items-center gap-1.5 ${
                            isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
                          }`}
                        >
                          <Ionicons name="call-outline" size={13} color={isDarkMode ? '#34D399' : '#059669'} />
                          <Text
                            className={`text-xs font-bold ${
                              isDarkMode ? 'text-slate-300' : 'text-slate-700'
                            }`}
                          >
                            {isBangla ? 'গেটে এসে কল দিন' : 'Please call at gate'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => handleOpenChat(order.id, order.rider?.name || 'Rider')}
                          className={`px-3 py-1.5 rounded-full border flex-row items-center gap-1.5 ${
                            isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
                          }`}
                        >
                          <Ionicons name="thumbs-up-outline" size={13} color={isDarkMode ? '#818CF8' : '#4F46E5'} />
                          <Text
                            className={`text-xs font-bold ${
                              isDarkMode ? 'text-slate-300' : 'text-slate-700'
                            }`}
                          >
                            {isBangla ? 'আমি অপেক্ষা করছি' : 'I am waiting'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))
              )}
            </View>

            {/* OFFICIAL DELIVERY PARTNERS FLEET CARD */}
            {liveRidersData?.deliveryPartners && liveRidersData.deliveryPartners.length > 0 && (
              <View
                className={`p-5 mt-4 rounded-3xl border shadow-sm ${
                  isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
                }`}
              >
                <View className="flex-row items-center gap-2.5 mb-3.5">
                  <View
                    className={`w-9 h-9 rounded-xl items-center justify-center border ${
                      isDarkMode ? 'bg-emerald-950/80 border-emerald-800' : 'bg-emerald-100/70 border-emerald-200'
                    }`}
                  >
                    <Ionicons name="shield-checkmark" size={18} color="#10B981" />
                  </View>
                  <View className="flex-1">
                    <Text
                      className={`text-sm font-black ${
                        isDarkMode ? 'text-slate-50' : 'text-slate-900'
                      }`}
                    >
                      {isBangla ? 'অফিসিয়াল ডেলিভারি পার্টনার্স' : 'Official Delivery Partners'}
                    </Text>
                    <Text className="text-[11px] font-semibold text-slate-400">
                      {isBangla ? 'ভেরিফাইড দ্রুত ও নিরাপদ ডেলিভারি ফ্লিট' : 'Verified fast & secure delivery fleets'}
                    </Text>
                  </View>
                </View>

                <View className="gap-2.5">
                  {liveRidersData.deliveryPartners.map((partner: any) => (
                    <View
                      key={partner.id}
                      className={`p-3.5 rounded-2xl border flex-row items-center justify-between ${
                        isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50/80 border-slate-100'
                      }`}
                    >
                      <View className="flex-1 mr-3">
                        <View className="flex-row items-center gap-2 mb-1">
                          <Text
                            className={`text-xs font-black ${
                              isDarkMode ? 'text-slate-100' : 'text-slate-900'
                            }`}
                          >
                            {partner.name}
                          </Text>
                          {partner.badge && (
                            <View className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30">
                              <Text className="text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                                {partner.badge}
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text className="text-[11px] font-medium text-slate-400">
                          {partner.type || partner.estimatedTime || 'Verified Partner'}
                          {partner.estimatedTime && partner.type ? ` • ${partner.estimatedTime}` : ''}
                        </Text>
                      </View>

                      <View className="items-end">
                        <View className="flex-row items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/20">
                          <Ionicons name="star" size={12} color="#F59E0B" />
                          <Text className="text-xs font-black text-amber-600 dark:text-amber-400">
                            {partner.rating || '4.9'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* RIDER LIVE CHAT MODAL */}
      <RiderChatModal
        visible={isChatModalVisible}
        onClose={() => setIsChatModalVisible(false)}
        orderId={chatOrderId}
        riderName={chatRiderName}
      />

      {/* CHANGE PASSWORD MODAL */}
      <Modal
        visible={isChangePasswordModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsChangePasswordModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setIsChangePasswordModalVisible(false)}>
          <View className="flex-1 justify-center items-center px-5 bg-black/60">
            <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
              <View
                className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl ${
                  isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'
                }`}
              >
                {/* Header */}
                <View className="flex-row items-center justify-between mb-5">
                  <View className="flex-row items-center gap-2.5">
                    <View className="w-9 h-9 rounded-full bg-amber-500/10 items-center justify-center">
                      <Ionicons name="key" size={18} color="#F59E0B" />
                    </View>
                    <Text className={`text-lg font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {isBangla ? 'পাসওয়ার্ড পরিবর্তন' : 'Change Password'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setIsChangePasswordModalVisible(false)}
                    className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center"
                  >
                    <Ionicons name="close" size={18} color={isDarkMode ? '#94A3B8' : '#64748B'} />
                  </TouchableOpacity>
                </View>

                {/* Current Password */}
                <View className="mb-3.5">
                  <Text className={`text-xs font-bold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    {isBangla ? 'বর্তমান পাসওয়ার্ড' : 'Current Password'}
                  </Text>
                  <TextInput
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    secureTextEntry
                    placeholder={isBangla ? 'বর্তমান পাসওয়ার্ড দিন' : 'Enter current password'}
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    className={`h-12 px-4 rounded-xl border text-sm font-semibold ${
                      isDarkMode ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </View>

                {/* New Password */}
                <View className="mb-3.5">
                  <Text className={`text-xs font-bold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    {isBangla ? 'নতুন পাসওয়ার্ড' : 'New Password'}
                  </Text>
                  <TextInput
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry
                    placeholder={isBangla ? 'নতুন পাসওয়ার্ড দিন' : 'Enter new password'}
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    className={`h-12 px-4 rounded-xl border text-sm font-semibold ${
                      isDarkMode ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </View>

                {/* Confirm Password */}
                <View className="mb-5">
                  <Text className={`text-xs font-bold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                    {isBangla ? 'পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm New Password'}
                  </Text>
                  <TextInput
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                    placeholder={isBangla ? 'নতুন পাসওয়ার্ড পুনরায় দিন' : 'Re-enter new password'}
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    className={`h-12 px-4 rounded-xl border text-sm font-semibold ${
                      isDarkMode ? 'bg-slate-950 border-slate-800 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={isChangingPassword}
                  onPress={handleChangePassword}
                  className="w-full py-4 rounded-2xl bg-amber-500 items-center justify-center shadow-lg shadow-amber-500/20"
                >
                  {isChangingPassword ? (
                    <ActivityIndicator size="small" color="#0F172A" />
                  ) : (
                    <Text className="text-sm font-black text-slate-900">
                      {isBangla ? 'পাসওয়ার্ড আপডেট করুন' : 'Update Password'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </View>
  );
};
