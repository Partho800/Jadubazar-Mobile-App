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
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { useUser } from '../../context/UserContext';
import { AppText as Text } from '../common/AppText';
import { pharmacyService, PrescriptionSubmitResponse } from '../../api/services/pharmacy.service';
import { useSubmitPrescriptionMutation } from '../../api/rtk/pharmacyApi';
import { storage } from '../../storage/storage';
import { uploadService } from '../../api/services/upload.service';

interface PrescriptionUploadModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: (response: PrescriptionSubmitResponse) => void;
}

export const PrescriptionUploadModal: React.FC<PrescriptionUploadModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const { isDarkMode } = useTheme();
  const { isBangla } = useLanguage();
  const { user } = useUser();

  const [submitPrescriptionMutation, { isLoading: isRtkSubmitting }] = useSubmitPrescriptionMutation();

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
    if (visible && user) {
      if (user.name) setPatientName(user.name);
      if (user.phone) setContactNumber(user.phone);
    }
    if (!visible) {
      setSubmitResult(null);
      setErrorMessage(null);
    }
  }, [visible, user]);

  const handlePickImage = async () => {
    try {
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

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        setImageUri(uri);
      }
    } catch (err) {
      console.warn('[PrescriptionUploadModal] Image picker error:', err);
    }
  };

  const handleTakeSelfie = async () => {
    try {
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

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const uri = asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri;
        setImageUri(uri);
      }
    } catch (err) {
      console.warn('[PrescriptionUploadModal] Camera error:', err);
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

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      // Check auth token
      const token = await storage.getItem('auth_token');
      if (!token) {
        setErrorMessage(
          isBangla
            ? 'প্রেসক্রিপশন জমা দিতে অনুগ্রহ করে প্রথমে লগইন করুন।'
            : 'Please log in first to submit a prescription.'
        );
        setIsSubmitting(false);
        return;
      }

      // 1. Upload prescription image via POST /api/ecommerce/upload (Multipart form-data)
      let finalFileUrl = imageUri || undefined;
      if (imageUri) {
        try {
          const uploadRes = await uploadService.uploadFile({
            uri: imageUri,
            folder: 'prescriptions',
          });
          if (uploadRes?.url) {
            finalFileUrl = uploadRes.url;
          }
        } catch (uploadErr) {
          console.warn('[PrescriptionUploadModal] Upload fallback to local imageUri:', uploadErr);
        }
      }

      // 2. Submit prescription to ERP with uploaded URL
      let res: PrescriptionSubmitResponse;
      try {
        res = await submitPrescriptionMutation({
          patientName: patientName.trim() || user?.name || 'Customer',
          patientAge: patientAge.trim() || undefined,
          fileUrl: finalFileUrl,
          image: finalFileUrl,
          notes: notes.trim() || undefined,
          contactNumber: contactNumber.trim() || user?.phone || undefined,
          deliveryAddress: deliveryAddress.trim() || undefined,
        }).unwrap();
      } catch (mutationErr) {
        console.warn('[PrescriptionUploadModal] RTK mutation fallback to service:', mutationErr);
        res = await pharmacyService.submitPrescription({
          patientName: patientName.trim() || user?.name || 'Customer',
          patientAge: patientAge.trim() || undefined,
          fileUrl: finalFileUrl,
          image: finalFileUrl,
          notes: notes.trim() || undefined,
          contactNumber: contactNumber.trim() || user?.phone || undefined,
          deliveryAddress: deliveryAddress.trim() || undefined,
        });
      }

      setSubmitResult(res);
      if (onSuccess) onSuccess(res);
    } catch (err: any) {
      const msg =
        err?.message ||
        (isBangla
          ? 'প্রেসক্রিপশন সাবমিট করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
          : 'Failed to submit prescription. Please try again.');
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setPatientName('');
    setPatientAge('');
    setNotes('');
    setContactNumber('');
    setDeliveryAddress('');
    setImageUri(null);
    setSubmitResult(null);
    setErrorMessage(null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-black/60 items-center justify-center p-4">
        <View
          className={`w-full max-w-[520px] max-h-[90%] rounded-3xl overflow-hidden border shadow-2xl ${
            isDarkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'
          }`}
        >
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
                  {isBangla ? 'প্রেসক্রিপশন আপলোড' : 'Upload Prescription'}
                </Text>
                <Text className="text-[11px] font-medium text-teal-600 dark:text-teal-400">
                  {isBangla ? '১০ মিনিটে ফার্মাসিস্ট রিভিউ' : 'Pharmacist Review in 10 Mins'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleReset}
              className={`w-8 h-8 rounded-full items-center justify-center ${
                isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
              }`}
            >
              <Ionicons name="close" size={18} color={isDarkMode ? '#CBD5E1' : '#475569'} />
            </TouchableOpacity>
          </View>

          {/* Body Content */}
          <ScrollView className="p-5" showsVerticalScrollIndicator={false}>
            {submitResult ? (
              /* Success Confirmation Card */
              <View className="items-center py-6 px-2">
                <View className="w-16 h-16 rounded-full bg-emerald-500/20 items-center justify-center mb-4">
                  <Ionicons name="checkmark-circle" size={42} color="#10B981" />
                </View>

                <Text
                  className={`text-lg sm:text-xl font-black text-center mb-2 ${
                    isDarkMode ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  {isBangla ? 'প্রেসক্রিপশন সফলভাবে জমা হয়েছে!' : 'Prescription Submitted!'}
                </Text>

                <Text className="text-xs sm:text-sm text-center text-slate-500 dark:text-slate-400 leading-relaxed mb-4">
                  {submitResult.message ||
                    (isBangla
                      ? 'আমাদের এ-গ্রেড ফার্মাসিস্ট আপনার প্রেসক্রিপশন যাচাই করে দ্রুত কল বা কনফার্মেশন দেবে।'
                      : 'Our A-grade pharmacist will verify the dosage and prepare your order shortly.')}
                </Text>

                {submitResult.prescription?.id ? (
                  <View
                    className={`px-4 py-2.5 rounded-xl border mb-6 flex-row items-center gap-2 ${
                      isDarkMode
                        ? 'bg-slate-950 border-teal-900/60'
                        : 'bg-teal-50/80 border-teal-200'
                    }`}
                  >
                    <Text className="text-xs font-bold text-slate-500 dark:text-slate-400">
                      {isBangla ? 'ট্র্যাকিং আইডি:' : 'Prescription ID:'}
                    </Text>
                    <Text className="text-xs font-black text-teal-600 dark:text-teal-400">
                      {submitResult.prescription.id}
                    </Text>
                  </View>
                ) : null}

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleReset}
                  className="w-full bg-[#009688] py-3.5 rounded-xl items-center shadow-md active:scale-98"
                >
                  <Text className="text-white text-sm font-bold">
                    {isBangla ? 'ঠিক আছে' : 'Done'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* Form */
              <View className="gap-4">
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
                      {isBangla ? 'মোবাইল নম্বর' : 'Phone Number'}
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
                        ? 'কোনো নির্দিষ্ট ব্র্যান্ড বা দিনের পরিমাণ থাকলে লিখুন...'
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
                    placeholder={isBangla ? 'যেমন: বাসা নং, রোড নং, এলাকা' : 'House, Road, Area, City'}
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
      </View>
    </Modal>
  );
};
