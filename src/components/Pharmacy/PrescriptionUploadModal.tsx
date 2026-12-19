import React, { useState, useEffect } from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useUser } from '../../context/UserContext';
import { AppText as Text } from '../common/AppText';
import {
  pharmacyService,
  PrescriptionRecord,
  PrescriptionSubmitResponse,
  PrescriptionSubmitPayload,
} from '../../api/services/pharmacy.service';
import {
  useSubmitPrescriptionMutation,
  useGetPrescriptionsQuery,
} from '../../api/rtk/pharmacyApi';
import { storage } from '../../storage/storage';
import { uploadService } from '../../api/services/upload.service';
import { formatAmount } from '../../utils/formatPrice';

interface PrescriptionUploadModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: (response: PrescriptionSubmitResponse) => void;
  initialTab?: 'upload' | 'tracking';
}

export const PrescriptionUploadModal: React.FC<PrescriptionUploadModalProps> = ({
  visible,
  onClose,
  onSuccess,
  initialTab = 'upload',
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { user } = useUser();

  const [activeTab, setActiveTab] = useState<'upload' | 'tracking'>('upload');

  const [submitPrescriptionMutation, { isLoading: isRtkSubmitting }] = useSubmitPrescriptionMutation();
  const {
    data: prescriptionsList,
    isLoading: isListLoading,
    isFetching: isListFetching,
    refetch: refetchPrescriptions,
  } = useGetPrescriptionsQuery(undefined, {
    skip: !visible,
  });

  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [notes, setNotes] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<PrescriptionSubmitResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isFormSubmitting = isSubmitting || isRtkSubmitting;

  // Pre-fill user data when modal opens
  useEffect(() => {
    if (visible) {
      setActiveTab(initialTab);
      if (user) {
        if (user.name) setPatientName(user.name);
        if (user.phone) setContactNumber(user.phone);
      }
    }
    if (!visible) {
      setSubmitResult(null);
      setErrorMessage(null);
    }
  }, [visible, user, initialTab]);

  const handlePickImage = async () => {
    setErrorMessage(null);
    try {
      if (Platform.OS !== 'web') {
        const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permissionResult.granted) {
          Alert.alert(
            isBangla ? 'অনুমতি প্রয়োজন' : 'Permission Required',
            isBangla
              ? 'ছবি আপলোড করতে ফটো গ্যালারির অনুমতি দিন।'
              : 'Please grant permission to access your photo library.'
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset?.uri) {
          setImageUri(asset.uri);
        }
      }
    } catch (err: any) {
      console.warn('[PrescriptionUploadModal] Image picker error:', err);
      setErrorMessage(
        err?.message ||
          (isBangla
            ? 'গ্যালারি থেকে ছবি নির্বাচন করতে সমস্যা হয়েছে।'
            : 'Could not open photo gallery. Please try again.')
      );
    }
  };

  const handleTakeSelfie = async () => {
    setErrorMessage(null);
    try {
      if (Platform.OS !== 'web') {
        const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
        if (!permissionResult.granted) {
          Alert.alert(
            isBangla ? 'ক্যামেরা অনুমতি প্রয়োজন' : 'Camera Permission Required',
            isBangla
              ? 'প্রেসক্রিপশন ছবি তুলতে ক্যামেরা অনুমতি দিন।'
              : 'Please grant camera permission to take a picture of your prescription.'
          );
          return;
        }
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        if (asset?.uri) {
          setImageUri(asset.uri);
        }
      }
    } catch (err: any) {
      console.warn('[PrescriptionUploadModal] Camera error:', err);
      setErrorMessage(
        err?.message ||
          (isBangla
            ? 'ক্যামেরা চালু করতে সমস্যা হয়েছে। অনুগ্রহ করে গ্যালারি থেকে ছবি দিন।'
            : 'Could not open camera. Please choose a photo from gallery.')
      );
    }
  };

  const handleSubmit = async () => {
    if (!imageUri && !notes.trim()) {
      setErrorMessage(
        isBangla
          ? 'অনুগ্রহ করে প্রেসক্রিপশনের ছবি আপলোড করুন অথবা ওষুধের বিবরণ লিখুন।'
          : 'Please upload a prescription image or provide medicine details in notes.'
      );
      return;
    }

    const cleanPhone = (contactNumber || user?.phone || '').trim();
    if (!cleanPhone) {
      setErrorMessage(
        isBangla
          ? 'অনুগ্রহ করে যোগাযোগের মোবাইল নম্বর দিন।'
          : 'Please enter your contact phone number.'
      );
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      // 1. Upload prescription image via POST /api/ecommerce/upload (Multipart form-data)
      let finalFileUrl = imageUri || undefined;
      if (imageUri && !imageUri.startsWith('http') && !imageUri.startsWith('/uploads') && !imageUri.startsWith('/api/files')) {
        const uploadRes = await uploadService.uploadFile({
          uri: imageUri,
          folder: 'prescriptions',
        });
        if (uploadRes?.path || uploadRes?.url) {
          finalFileUrl = uploadRes.path || uploadRes.url;
        }
      }

      // 2. Submit prescription to ERP POST /api/ecommerce/prescriptions
      const payload: PrescriptionSubmitPayload = {
        imageUrl: finalFileUrl,
        fileUrl: finalFileUrl,
        image: finalFileUrl,
        notes: notes.trim() || undefined,
        deliveryAddress: deliveryAddress.trim() || undefined,
        phone: contactNumber.trim() || user?.phone || undefined,
        contactNumber: contactNumber.trim() || user?.phone || undefined,
        patientName: patientName.trim() || user?.name || undefined,
        patientAge: patientAge.trim() || undefined,
      };

      let res: PrescriptionSubmitResponse;
      try {
        res = await submitPrescriptionMutation(payload).unwrap();
      } catch (mutationErr) {
        console.warn('[PrescriptionUploadModal] RTK mutation fallback to service:', mutationErr);
        res = await pharmacyService.submitPrescription(payload);
      }

      setSubmitResult(res);
      refetchPrescriptions();
      if (onSuccess) onSuccess(res);
    } catch (err: any) {
      const msg =
        err?.data?.message ||
        err?.message ||
        (isBangla
          ? 'প্রেসক্রিপশন সাবমিট করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Failed to submit prescription. Please try again.');
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setPatientName(user?.name || '');
    setPatientAge('');
    setNotes('');
    setContactNumber(user?.phone || '');
    setDeliveryAddress('');
    setImageUri(null);
    setSubmitResult(null);
    setErrorMessage(null);
  };

  const handleClose = () => {
    handleResetForm();
    onClose();
  };

  const currentRx: PrescriptionRecord | undefined =
    submitResult?.data || submitResult?.prescription;

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      onRequestClose={handleClose}
    >
      <SafeAreaView
        edges={['top', 'bottom']}
        style={{ flex: 1, backgroundColor: isDarkMode ? '#0F172A' : '#FFFFFF' }}
      >
        <View className="flex-1 w-full flex-col">
          {/* Header */}
          <View
            className={`px-5 py-4 border-b flex-row items-center justify-between ${
              isDarkMode ? 'border-slate-800 bg-slate-950/70' : 'border-slate-100 bg-[#F4FAF8]'
            }`}
          >
            <View className="flex-row items-center gap-2.5">
              <View className="w-9 h-9 rounded-full bg-teal-500/20 items-center justify-center">
                <Ionicons name="document-text-outline" size={20} color="#0D9488" />
              </View>
              <View>
                <Text
                  className={`text-base sm:text-lg font-black ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {isBangla ? 'প্রেসক্রিপশন সার্ভিস' : 'Prescription Service'}
                </Text>
                <Text className="text-[11px] font-medium text-teal-600 dark:text-teal-400">
                  {isBangla ? '১০-১৫ মিনিটে ফার্মাসিস্ট রিভিউ ও কোটেশন' : 'Pharmacist Review in 10-15 Mins'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleClose}
              className={`w-8 h-8 rounded-full items-center justify-center ${
                isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
              }`}
            >
              <Ionicons name="close" size={18} color={isDarkMode ? '#CBD5E1' : '#475569'} />
            </TouchableOpacity>
          </View>

          {/* Navigation Tabs (Upload vs Status Tracking) */}
          {!submitResult && (
            <View
              className={`flex-row px-5 pt-3 pb-2 border-b gap-2 ${
                isDarkMode ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/50'
              }`}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setActiveTab('upload')}
                className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-2 border ${
                  activeTab === 'upload'
                    ? 'bg-teal-600 border-teal-600 shadow-sm'
                    : isDarkMode
                    ? 'bg-slate-800/80 border-slate-700/60'
                    : 'bg-white border-slate-200'
                }`}
              >
                <Ionicons
                  name="cloud-upload-outline"
                  size={16}
                  color={activeTab === 'upload' ? '#FFFFFF' : isDarkMode ? '#94A3B8' : '#64748B'}
                />
                <Text
                  className={`text-xs font-bold ${
                    activeTab === 'upload'
                      ? 'text-white'
                      : isDarkMode
                      ? 'text-slate-300'
                      : 'text-slate-700'
                  }`}
                >
                  {isBangla ? 'প্রেসক্রিপশন আপলোড' : 'Upload Prescription'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setActiveTab('tracking')}
                className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-2 border ${
                  activeTab === 'tracking'
                    ? 'bg-teal-600 border-teal-600 shadow-sm'
                    : isDarkMode
                    ? 'bg-slate-800/80 border-slate-700/60'
                    : 'bg-white border-slate-200'
                }`}
              >
                <Ionicons
                  name="time-outline"
                  size={16}
                  color={activeTab === 'tracking' ? '#FFFFFF' : isDarkMode ? '#94A3B8' : '#64748B'}
                />
                <Text
                  className={`text-xs font-bold ${
                    activeTab === 'tracking'
                      ? 'text-white'
                      : isDarkMode
                      ? 'text-slate-300'
                      : 'text-slate-700'
                  }`}
                >
                  {isBangla ? 'স্ট্যাটাস ট্র্যাকিং' : 'Track Status'}
                </Text>
                {prescriptionsList && prescriptionsList.length > 0 ? (
                  <View
                    className={`px-1.5 py-0.5 rounded-full ${
                      activeTab === 'tracking' ? 'bg-white/20' : 'bg-teal-500/20'
                    }`}
                  >
                    <Text
                      className={`text-[10px] font-black ${
                        activeTab === 'tracking' ? 'text-white' : 'text-teal-600 dark:text-teal-400'
                      }`}
                    >
                      {prescriptionsList.length}
                    </Text>
                  </View>
                ) : null}
              </TouchableOpacity>
            </View>
          )}

          {/* Body Content */}
          <ScrollView
            className="p-5 flex-1"
            showsVerticalScrollIndicator={false}
            refreshControl={
              activeTab === 'tracking' ? (
                <RefreshControl
                  refreshing={isListFetching}
                  onRefresh={() => { refetchPrescriptions(); }}
                  tintColor="#0D9488"
                />
              ) : undefined
            }
          >
            {/* 1. Success Submission Screen */}
            {submitResult && currentRx ? (
              <View className="items-center py-4 px-1">
                <View className="w-16 h-16 rounded-full bg-emerald-500/20 items-center justify-center mb-3">
                  <Ionicons name="checkmark-circle" size={44} color="#10B981" />
                </View>

                <Text
                  className={`text-lg sm:text-xl font-black text-center mb-1.5 ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {isBangla ? 'প্রেসক্রিপশন সফলভাবে জমা দেওয়া হয়েছে!' : 'Prescription Submitted!'}
                </Text>

                <Text className="text-xs sm:text-sm text-center text-slate-500 dark:text-slate-400 leading-relaxed mb-4 px-2">
                  {submitResult.message ||
                    (isBangla
                      ? 'আমাদের ফার্মাসিস্ট পর্যালোচনা করে আপনাকে কোটেশন পাঠাচ্ছেন।'
                      : 'Our pharmacist is reviewing your prescription and preparing a quotation.')}
                </Text>

                {/* Status Card */}
                <View
                  className={`w-full p-4 rounded-2xl border mb-5 ${
                    isDarkMode ? 'bg-slate-950 border-teal-900/50' : 'bg-teal-50/70 border-teal-200'
                  }`}
                >
                  {/* Prescription ID & Status Badge */}
                  <View className="flex-row items-center justify-between pb-3 border-b border-teal-500/20 mb-3">
                    <View>
                      <Text className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {isBangla ? 'ট্র্যাকিং টিকিট আইডি' : 'Prescription Ticket ID'}
                      </Text>
                      <Text className="text-base font-black text-teal-600 dark:text-teal-400">
                        #{currentRx.id}
                      </Text>
                    </View>

                    <View className="bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 rounded-full flex-row items-center gap-1.5">
                      <Ionicons name="hourglass-outline" size={13} color="#D97706" />
                      <Text className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                        {currentRx.statusBn || currentRx.status || 'পর্যালোচনায় রয়েছে'}
                      </Text>
                    </View>
                  </View>

                  {/* Review Time & Guidance */}
                  <View className="flex-row items-center gap-2 mb-2">
                    <Ionicons name="time-outline" size={16} color="#0D9488" />
                    <Text className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {isBangla
                        ? `আনুমানিক রিভিউ সময়: ${currentRx.estimatedReviewMinutes || 15} মিনিট`
                        : `Estimated Review Time: ${currentRx.estimatedReviewMinutes || 15} mins`}
                    </Text>
                  </View>

                  {currentRx.phone ? (
                    <View className="flex-row items-center gap-2 mb-2">
                      <Ionicons name="call-outline" size={16} color="#0D9488" />
                      <Text className="text-xs text-slate-600 dark:text-slate-400">
                        {isBangla ? 'যোগাযোগ নম্বর: ' : 'Phone: '}
                        <Text className="font-bold text-slate-800 dark:text-slate-200">
                          {currentRx.phone}
                        </Text>
                      </Text>
                    </View>
                  ) : null}

                  {currentRx.deliveryAddress ? (
                    <View className="flex-row items-start gap-2">
                      <Ionicons name="location-outline" size={16} color="#0D9488" className="mt-0.5" />
                      <Text className="text-xs text-slate-600 dark:text-slate-400 flex-1">
                        {isBangla ? 'ডেলিভারি ঠিকানা: ' : 'Delivery Address: '}
                        <Text className="font-medium text-slate-800 dark:text-slate-200">
                          {currentRx.deliveryAddress}
                        </Text>
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Actions */}
                <View className="w-full gap-2.5">
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      setSubmitResult(null);
                      setActiveTab('tracking');
                      refetchPrescriptions();
                    }}
                    className="w-full bg-[#009688] py-3.5 rounded-xl items-center justify-center flex-row gap-2 shadow-md active:scale-98"
                  >
                    <Ionicons name="list-outline" size={18} color="#FFFFFF" />
                    <Text className="text-white text-sm font-bold">
                      {isBangla ? 'স্ট্যাটাস ট্র্যাকিং লিস্ট দেখুন' : 'View Tracking List'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleResetForm}
                    className={`w-full py-3 rounded-xl items-center justify-center border ${
                      isDarkMode
                        ? 'border-slate-700 bg-slate-800/60'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <Text
                      className={`text-xs font-bold ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      {isBangla ? 'আরেকটি প্রেসক্রিপশন জমা দিন' : 'Upload Another Prescription'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : activeTab === 'tracking' ? (
              /* 2. Status Tracking Screen */
              <View className="py-2">
                <View className="flex-row items-center justify-between mb-4">
                  <Text
                    className={`text-sm font-bold ${
                      isDarkMode ? 'text-slate-200' : 'text-slate-800'
                    }`}
                  >
                    {isBangla ? 'আপনার প্রেসক্রিপশন সমূহ' : 'Your Prescriptions'}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => refetchPrescriptions()}
                    className="flex-row items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-500/10"
                  >
                    <Ionicons name="refresh" size={13} color="#0D9488" />
                    <Text className="text-[11px] font-bold text-teal-600 dark:text-teal-400">
                      {isBangla ? 'রিফ্রেশ' : 'Refresh'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {isListLoading ? (
                  <View className="py-12 items-center justify-center">
                    <ActivityIndicator size="small" color="#0D9488" />
                    <Text className="text-xs text-slate-500 mt-2 font-medium">
                      {isBangla ? 'প্রেসক্রিপশন লোড হচ্ছে...' : 'Loading prescriptions...'}
                    </Text>
                  </View>
                ) : prescriptionsList && prescriptionsList.length > 0 ? (
                  <View className="gap-3 pb-6">
                    {prescriptionsList.map((item, idx) => {
                      const isApproved =
                        item.status === 'REVIEWED_BY_PHARMACIST' ||
                        item.status === 'APPROVED' ||
                        item.status === 'COMPLETED';

                      return (
                        <View
                          key={item.id || `rx-${idx}`}
                          className={`p-4 rounded-2xl border ${
                            isDarkMode
                              ? 'bg-slate-950/70 border-slate-800'
                              : 'bg-white border-slate-200 shadow-sm'
                          }`}
                        >
                          {/* Prescription Header */}
                          <View className="flex-row items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800 mb-2.5">
                            <View className="flex-row items-center gap-2">
                              <View className="w-7 h-7 rounded-full bg-teal-500/15 items-center justify-center">
                                <Ionicons name="document-text" size={15} color="#0D9488" />
                              </View>
                              <View>
                                <Text
                                  className={`text-xs font-black ${
                                    isDarkMode ? 'text-white' : 'text-slate-900'
                                  }`}
                                >
                                  #{item.id}
                                </Text>
                                {item.createdAt ? (
                                  <Text className="text-[10px] text-slate-400">
                                    {new Date(item.createdAt).toLocaleDateString(
                                      isBangla ? 'bn-BD' : 'en-US',
                                      {
                                        day: 'numeric',
                                        month: 'short',
                                        year: 'numeric',
                                      }
                                    )}
                                  </Text>
                                ) : null}
                              </View>
                            </View>

                            {/* Status Pill */}
                            <View
                              className={`px-2.5 py-1 rounded-full flex-row items-center gap-1 border ${
                                isApproved
                                  ? 'bg-emerald-500/15 border-emerald-500/30'
                                  : 'bg-amber-500/15 border-amber-500/30'
                              }`}
                            >
                              <Ionicons
                                name={isApproved ? 'checkmark-circle' : 'hourglass-outline'}
                                size={12}
                                color={isApproved ? '#10B981' : '#D97706'}
                              />
                              <Text
                                className={`text-[10px] font-bold ${
                                  isApproved
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                {item.statusBn || item.status || 'পর্যালোচনায় রয়েছে'}
                              </Text>
                            </View>
                          </View>

                          {/* Notes */}
                          {item.notes ? (
                            <View className="mb-2">
                              <Text className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                {isBangla ? 'মন্তব্য: ' : 'Notes: '}
                                <Text
                                  className={`text-xs ${
                                    isDarkMode ? 'text-slate-200' : 'text-slate-700'
                                  }`}
                                >
                                  {item.notes}
                                </Text>
                              </Text>
                            </View>
                          ) : null}

                          {/* Quoted Medicine Items if available */}
                          {item.items && item.items.length > 0 ? (
                            <View
                              className={`p-2.5 rounded-xl border mt-1 mb-2 ${
                                isDarkMode
                                  ? 'bg-slate-900 border-slate-800'
                                  : 'bg-teal-50/50 border-teal-100'
                              }`}
                            >
                              <Text className="text-[11px] font-bold text-teal-700 dark:text-teal-400 mb-1.5">
                                {isBangla ? 'ফার্মাসিস্ট কোটেশনকৃত ওষুধ:' : 'Quoted Medicines:'}
                              </Text>
                              {item.items.map((med, mIdx) => (
                                <View
                                  key={`med-${mIdx}`}
                                  className="flex-row items-center justify-between py-0.5"
                                >
                                  <Text
                                    className={`text-xs ${
                                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                                    }`}
                                  >
                                    • {med.name} ({med.qty}x)
                                  </Text>
                                  <Text className="text-xs font-bold text-teal-600 dark:text-teal-400">
                                    ৳{formatAmount(med.price)}
                                  </Text>
                                </View>
                              ))}

                              {item.totalQuoted ? (
                                <View className="flex-row items-center justify-between pt-1.5 mt-1.5 border-t border-teal-500/20">
                                  <Text className="text-xs font-black text-slate-900 dark:text-white">
                                    {isBangla ? 'সর্বমোট মূল্য:' : 'Total Quoted:'}
                                  </Text>
                                  <Text className="text-xs font-black text-teal-600 dark:text-teal-400">
                                    ৳{formatAmount(item.totalQuoted)}
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                          ) : null}

                          {/* Estimated Review Time pill if still pending */}
                          {!isApproved && item.estimatedReviewMinutes ? (
                            <View className="flex-row items-center gap-1.5 mt-1">
                              <Ionicons name="time-outline" size={13} color="#0D9488" />
                              <Text className="text-[11px] text-teal-600 dark:text-teal-400 font-medium">
                                {isBangla
                                  ? `আনুমানিক রিভিউ সময়: ${item.estimatedReviewMinutes} মিনিট`
                                  : `Review time: ~${item.estimatedReviewMinutes} mins`}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                ) : (
                  /* Empty state */
                  <View className="py-12 items-center justify-center">
                    <View className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 items-center justify-center mb-3">
                      <Ionicons
                        name="documents-outline"
                        size={28}
                        color={isDarkMode ? '#64748B' : '#94A3B8'}
                      />
                    </View>
                    <Text
                      className={`text-sm font-bold mb-1 ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      {isBangla ? 'কোনো প্রেসক্রিপশন পাওয়া যায়নি' : 'No Prescriptions Yet'}
                    </Text>
                    <Text className="text-xs text-slate-500 dark:text-slate-400 text-center mb-4 max-w-[280px]">
                      {isBangla
                        ? 'আপনার প্রেসক্রিপশনের ছবি আপলোড করুন, আমাদের ফার্মাসিস্ট যাচাই করে কোটেশন প্রস্তুত করবেন।'
                        : 'Upload your doctor prescription to get quotations from licensed pharmacists.'}
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => setActiveTab('upload')}
                      className="px-5 py-2.5 bg-teal-600 rounded-xl flex-row items-center gap-2"
                    >
                      <Ionicons name="cloud-upload" size={15} color="#FFFFFF" />
                      <Text className="text-xs font-bold text-white">
                        {isBangla ? 'প্রেসক্রিপশন আপলোড করুন' : 'Upload Prescription'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ) : (
              /* 3. Prescription Upload Form */
              <View className="gap-4 pb-4">
                {/* Error Banner */}
                {errorMessage ? (
                  <View className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex-row items-center gap-2">
                    <Ionicons name="alert-circle" size={18} color="#EF4444" />
                    <Text className="text-red-500 text-xs font-medium flex-1">
                      {errorMessage}
                    </Text>
                  </View>
                ) : null}

                {/* Photo Upload Area */}
                <View>
                  <Text
                    className={`text-xs font-bold mb-2 ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? 'প্রেসক্রিপশনের ছবি *' : 'Prescription Photo *'}
                  </Text>

                  {imageUri ? (
                    <View className="relative w-full h-44 rounded-2xl overflow-hidden border border-teal-500/40">
                      <Image source={{ uri: imageUri }} className="w-full h-full" resizeMode="cover" />
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setImageUri(null)}
                        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/70 items-center justify-center"
                      >
                        <Ionicons name="trash" size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View className="flex-row gap-3">
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handlePickImage}
                        className={`flex-1 border-2 border-dashed rounded-2xl p-4 items-center justify-center ${
                          isDarkMode
                            ? 'border-slate-700 bg-slate-950/40'
                            : 'border-teal-300 bg-teal-50/50'
                        }`}
                      >
                        <Ionicons name="image-outline" size={26} color="#0D9488" />
                        <Text className="text-xs font-bold text-teal-700 dark:text-teal-400 mt-1">
                          {isBangla ? 'গ্যালারি থেকে নিন' : 'Choose Photo'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={handleTakeSelfie}
                        className={`flex-1 border-2 border-dashed rounded-2xl p-4 items-center justify-center ${
                          isDarkMode
                            ? 'border-slate-700 bg-slate-950/40'
                            : 'border-teal-300 bg-teal-50/50'
                        }`}
                      >
                        <Ionicons name="camera-outline" size={26} color="#0D9488" />
                        <Text className="text-xs font-bold text-teal-700 dark:text-teal-400 mt-1">
                          {isBangla ? 'ছবি তুলুন' : 'Camera'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                {/* Patient Name */}
                <View>
                  <Text
                    className={`text-xs font-bold mb-1.5 ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? 'রোগীর নাম' : 'Patient Name'}
                  </Text>
                  <TextInput
                    value={patientName}
                    onChangeText={setPatientName}
                    placeholder={isBangla ? 'যেমন: মোহাম্মদ রফিক' : 'e.g. John Doe'}
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-800 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </View>

                {/* Contact Phone & Age Row */}
                <View className="flex-row gap-3">
                  <View className="flex-1">
                    <Text
                      className={`text-xs font-bold mb-1.5 ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      {isBangla ? 'মোবাইল নম্বর *' : 'Phone Number *'}
                    </Text>
                    <TextInput
                      value={contactNumber}
                      onChangeText={setContactNumber}
                      placeholder="017XXXXXXXX"
                      keyboardType="phone-pad"
                      placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm ${
                        isDarkMode
                          ? 'bg-slate-950 border-slate-800 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                  </View>

                  <View className="w-24">
                    <Text
                      className={`text-xs font-bold mb-1.5 ${
                        isDarkMode ? 'text-slate-300' : 'text-slate-700'
                      }`}
                    >
                      {isBangla ? 'বয়স' : 'Age'}
                    </Text>
                    <TextInput
                      value={patientAge}
                      onChangeText={setPatientAge}
                      placeholder="35"
                      keyboardType="numeric"
                      placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm text-center ${
                        isDarkMode
                          ? 'bg-slate-950 border-slate-800 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                    />
                  </View>
                </View>

                {/* Notes & Special Instructions */}
                <View>
                  <Text
                    className={`text-xs font-bold mb-1.5 ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? 'ওষুধের বিবরণ বা মন্তব্য' : 'Medicine Notes or Instructions'}
                  </Text>
                  <TextInput
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                    numberOfLines={3}
                    placeholder={
                      isBangla
                        ? 'যেমন: জরুরি পেটের ব্যথার ওষুধ এবং নাপা এক্সট্রা...'
                        : 'Specify medicine quantity, brand preferences or requirements...'
                    }
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    style={{ textAlignVertical: 'top' }}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm min-h-[70px] ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-800 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </View>

                {/* Delivery Address */}
                <View>
                  <Text
                    className={`text-xs font-bold mb-1.5 ${
                      isDarkMode ? 'text-slate-300' : 'text-slate-700'
                    }`}
                  >
                    {isBangla ? 'ডেলিভারি ঠিকানা' : 'Delivery Address'}
                  </Text>
                  <TextInput
                    value={deliveryAddress}
                    onChangeText={setDeliveryAddress}
                    placeholder={
                      isBangla
                        ? 'যেমন: বাড়ি ১২, রোড ৫, মিরপুর ১০, ঢাকা'
                        : 'House 12, Road 5, Mirpur 10, Dhaka'
                    }
                    placeholderTextColor={isDarkMode ? '#64748B' : '#94A3B8'}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm ${
                      isDarkMode
                        ? 'bg-slate-950 border-slate-800 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </View>

                {/* Submit Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={isFormSubmitting}
                  onPress={handleSubmit}
                  className="w-full bg-[#009688] py-3.5 rounded-xl items-center justify-center flex-row gap-2 shadow-lg shadow-teal-700/30 mt-2 active:scale-98"
                >
                  {isFormSubmitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="cloud-upload" size={18} color="#FFFFFF" />
                      <Text className="text-white text-xs sm:text-sm font-black tracking-wide">
                        {isBangla ? 'প্রেসক্রিপশন সাবমিট করুন' : 'Submit Prescription'}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                {/* Trust Signal Note */}
                <View className="flex-row items-center justify-center gap-1.5 pt-1">
                  <Ionicons name="shield-checkmark" size={14} color="#0D9488" />
                  <Text className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {isBangla
                      ? '১০০% গোপনীয় ও লাইসেন্সপ্রাপ্ত ফার্মাসিস্ট পরিচালিত'
                      : '100% Confidential & Reviewed by Licensed Pharmacists'}
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
};
