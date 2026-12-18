import React, { useState, useCallback } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../../context/ThemeContext';
import { useUser } from '../../../context/UserContext';
import { useCategory } from '../../../context/CategoryContext';
import { apiRequest } from '../../../api/client';
import { API_ENDPOINTS } from '../../../api/endpoints';
import { AppText as Text } from '../../../components/common/AppText';
import { GoogleIcon } from '../../../components/common/GoogleIcon';
import { useGoogleSignIn } from '../useGoogleSignIn';
import { authService } from '../../../api/services/auth.service';
import {
  useLoginMutation,
  useRegisterMutation,
  useGoogleAuthMutation,
  useSendOtpMutation,
  useVerifyOtpMutation,
  useGoogleVerifyPhoneMutation,
} from '../../../api/rtk/authApi';
import { storage } from '../../../storage/storage';
import { setHideSupportFloatingButton } from '../../../components/common/SupportChatFloatingButton';

export const LoginScreen: React.FC = () => {
  const { isDarkMode } = useTheme();
  const { loginUser } = useUser();
  const { applyPostLoginLanding, refreshStorefrontNavigation } = useCategory();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const navigateAfterAuth = useCallback(
    async (postLoginLanding?: { vertical?: string; route?: string } | null) => {
      const applied = applyPostLoginLanding(postLoginLanding);
      if (!applied) {
        try {
          const landingRes = await apiRequest<any>(
            `${API_ENDPOINTS.NAVIGATION.LANDING}?platform=mobile`,
            { method: 'GET' }
          );
          applyPostLoginLanding(landingRes);
        } catch {
          // Keep current/default vertical if landing endpoint fails
        }
      }
      refreshStorefrontNavigation();
      navigation.navigate('MainTabs', {
        screen: 'HomeTab',
      });
    },
    [applyPostLoginLanding, refreshStorefrontNavigation, navigation]
  );

  // Hide the global support chat floating button while on Login/Register screen
  useFocusEffect(
    useCallback(() => {
      setHideSupportFloatingButton(true);
      return () => {
        setHideSupportFloatingButton(false);
      };
    }, [])
  );
  const initialTab =
    route.name === 'Register' || route.params?.tab === 'register' ? 'register' : 'login';

  const [loginMutation, { isLoading: isRtkLoginLoading }] = useLoginMutation();
  const [registerMutation, { isLoading: isRtkRegisterLoading }] = useRegisterMutation();
  const [googleAuthMutation, { isLoading: isGoogleAuthLoading }] = useGoogleAuthMutation();
  const [sendOtpMutation, { isLoading: isSendingOtp }] = useSendOtpMutation();
  const [verifyOtpMutation, { isLoading: isVerifyingOtp }] = useVerifyOtpMutation();
  const [googleVerifyPhoneMutation] = useGoogleVerifyPhoneMutation();

  // Active Tab: Login vs Register
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);

  // Registration multi-step state: 'form' -> 'otp'
  const [registerStep, setRegisterStep] = useState<'form' | 'otp'>('form');

  // Post-Google Phone OTP Verification Modal state
  const [showGooglePhoneModal, setShowGooglePhoneModal] = useState<boolean>(false);
  const [googleVerifyStep, setGoogleVerifyStep] = useState<'phone' | 'otp'>('phone');
  const [googlePhone, setGooglePhone] = useState<string>('');
  const [googleOtp, setGoogleOtp] = useState<string>('');
  const [googleVerifyError, setGoogleVerifyError] = useState<string | null>(null);
  const [isGoogleVerifying, setIsGoogleVerifying] = useState<boolean>(false);
  const [pendingGoogleAuth, setPendingGoogleAuth] = useState<{
    authToken: string | null;
    userData: any;
    userProfile: { name: string; email: string; avatar?: string; phone: string };
    postLoginLanding: any;
    cleanEmail: string;
  } | null>(null);

  // Input fields
  const [emailOrPhone, setEmailOrPhone] = useState(''); // Used for Login (Email or Phone) & Register (Email)
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isSubmitting =
    isLoading ||
    isRtkLoginLoading ||
    isRtkRegisterLoading ||
    isGoogleAuthLoading ||
    isSendingOtp ||
    isVerifyingOtp;

  const handleGoogleAuthViaApi = async (userInfo: {
    email: string;
    name?: string;
    picture?: string;
    googleId?: string;
    idToken?: string;
    phone?: string;
  }) => {
    const cleanEmail = (userInfo.email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      const msg = 'Please enter a valid Google email address.';
      setErrorMessage(msg);
      Alert.alert('Invalid Email', msg);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const fallbackName = userInfo.name || cleanEmail.split('@')[0];
    const googlePassword = `JGB_GoogleAuth@${cleanEmail}`;

    try {
      let authToken: string | null = null;
      let userData: any = null;
      let postLoginLanding: any = null;
      let apiPhoneVerified: boolean | undefined = undefined;
      let apiRequiresPhoneVerification: boolean | undefined = undefined;

      // 1. Direct Central Google Auth Endpoint (POST /api/ecommerce/auth/google)
      try {
        const googleRes = await googleAuthMutation({
          email: cleanEmail,
          name: fallbackName,
          image: userInfo.picture,
          googleId: userInfo.googleId,
          idToken: userInfo.idToken,
          phone: userInfo.phone,
        }).unwrap();

        if (googleRes?.token) {
          authToken = googleRes.token;
          userData = googleRes.client || googleRes.user || googleRes.data;
          postLoginLanding = googleRes.postLoginLanding;
          apiPhoneVerified = googleRes.phoneVerified;
          apiRequiresPhoneVerification = googleRes.requiresPhoneVerification;
        }
      } catch (googleApiErr: any) {
        // If /auth/google is not yet active or returns error, fallback gracefully to standard auth
      }

      // 2. Fallback: Standard Login with the ERP API
      if (!authToken) {
        try {
          const loginRes = await loginMutation({
            emailOrPhone: cleanEmail,
            password: googlePassword,
          }).unwrap();

          if (loginRes?.token) {
            authToken = loginRes.token;
            userData = loginRes.user || loginRes.client || loginRes.data;
            postLoginLanding = loginRes.postLoginLanding;
          }
        } catch (loginErr: any) {
          // If not registered yet, proceed to registration below
        }
      }

      // 3. Fallback: Auto-register via ERP API
      if (!authToken) {
        try {
          const regRes = await registerMutation({
            name: fallbackName,
            email: cleanEmail,
            password: googlePassword,
          }).unwrap();

          if (regRes?.token) {
            authToken = regRes.token;
            userData = regRes.user || regRes.client || regRes.data;
            postLoginLanding = regRes.postLoginLanding;
          }
        } catch (regErr: any) {
          const errMsg = regErr?.data?.message || regErr?.data?.error || regErr?.message || '';
          if (
            typeof errMsg === 'string' &&
            (errMsg.toLowerCase().includes('already') || errMsg.toLowerCase().includes('exist'))
          ) {
            throw new Error(
              'This email is already registered with a regular password. Please sign in using the Login tab.'
            );
          }
          throw new Error(errMsg || 'Google authentication failed on server.');
        }
      }

      if (authToken) {
        await storage.setItem('auth_token', authToken);
      }

      let cachedGoogleProfile: any = null;
      try {
        const cachedStr = await storage.getItem(`user_cache_${cleanEmail}`);
        if (cachedStr) cachedGoogleProfile = JSON.parse(cachedStr);
      } catch {}

      const resolvedPhone = String(
        userData?.phone || userInfo.phone || cachedGoogleProfile?.phone || ''
      ).trim();

      const userProfile = {
        name: userData?.name || fallbackName,
        email: cleanEmail,
        avatar: userInfo.picture || userData?.image || userData?.avatar,
        phone: resolvedPhone,
      };

      const isExplicitlyUnverified =
        apiRequiresPhoneVerification === true ||
        apiPhoneVerified === false ||
        userData?.phoneVerified === false ||
        userData?.isPhoneVerified === false ||
        userData?.isVerified === false;

      const isExplicitlyVerified =
        apiPhoneVerified === true && apiRequiresPhoneVerification === false;

      const hasVerifiedPhone =
        isExplicitlyVerified ||
        (resolvedPhone.replace(/\D/g, '').length >= 10 && !isExplicitlyUnverified);

      if (!hasVerifiedPhone) {
        setPendingGoogleAuth({
          authToken,
          userData,
          userProfile,
          postLoginLanding,
          cleanEmail,
        });
        setGooglePhone('');
        setGoogleOtp('');
        setGoogleVerifyError(null);
        setGoogleVerifyStep('phone');
        setShowGooglePhoneModal(true);
        return;
      }

      await storage.setItem('auth_user', JSON.stringify(userProfile));
      loginUser(userProfile, authToken || undefined);

      await navigateAfterAuth(postLoginLanding);
    } catch (err: any) {
      const msg = err?.message || 'Failed to authenticate with Google API.';
      setErrorMessage(msg);
      Alert.alert('Google Sign-In Error', msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Post-Google Phone Verification: Step 1 (Send OTP)
  const handleGoogleSendPhoneOtp = async () => {
    setGoogleVerifyError(null);
    const cleanPhone = googlePhone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 11) {
      setGoogleVerifyError('Please enter a valid 11-digit mobile number.');
      return;
    }

    setIsGoogleVerifying(true);
    try {
      const res = await sendOtpMutation({ phone: cleanPhone, purpose: 'google_link' }).unwrap();
      if (res?.success === false) {
        throw new Error(res?.message || 'Failed to send verification code.');
      }
      setGoogleVerifyStep('otp');
      if (res?.debugOtp) {
        Alert.alert('Verification Code Sent', `Your OTP code is: ${res.debugOtp}`);
      }
    } catch (err: any) {
      setGoogleVerifyError(
        err?.data?.message || err?.message || 'Failed to send OTP. Please try again.'
      );
    } finally {
      setIsGoogleVerifying(false);
    }
  };

  // Post-Google Phone Verification: Step 2 (Verify OTP & Link via /auth/google/verify-phone)
  const handleGoogleVerifyPhoneOtp = async () => {
    if (!pendingGoogleAuth) return;
    setGoogleVerifyError(null);
    const cleanPhone = googlePhone.replace(/\D/g, '');
    const cleanOtp = googleOtp.trim();

    if (!cleanOtp || cleanOtp.length < 4) {
      setGoogleVerifyError('Please enter the 4-digit verification code.');
      return;
    }

    setIsGoogleVerifying(true);
    try {
      const verifyRes = await googleVerifyPhoneMutation({
        phone: cleanPhone,
        otp: cleanOtp,
      }).unwrap();

      if (verifyRes?.success === false) {
        throw new Error(
          verifyRes?.message || (verifyRes as any)?.error || 'Invalid or expired OTP code.'
        );
      }

      const finalToken = verifyRes?.token || pendingGoogleAuth.authToken || undefined;
      if (finalToken) {
        await storage.setItem('auth_token', finalToken);
      }

      const verifiedUser = verifyRes?.client || verifyRes?.user || pendingGoogleAuth.userData || {};
      const updatedProfile = {
        ...pendingGoogleAuth.userProfile,
        name: verifiedUser?.name || pendingGoogleAuth.userProfile.name,
        phone: verifiedUser?.phone || cleanPhone,
      };

      await storage.setItem(
        `user_cache_${pendingGoogleAuth.cleanEmail}`,
        JSON.stringify({ ...updatedProfile, phoneVerified: true })
      );
      await storage.setItem('auth_user', JSON.stringify(updatedProfile));

      loginUser(updatedProfile, finalToken);
      const nextLanding = verifyRes?.postLoginLanding || pendingGoogleAuth.postLoginLanding;
      setShowGooglePhoneModal(false);
      setPendingGoogleAuth(null);

      await navigateAfterAuth(nextLanding);
    } catch (err: any) {
      setGoogleVerifyError(
        err?.data?.message || err?.message || 'Invalid or expired verification code.'
      );
    } finally {
      setIsGoogleVerifying(false);
    }
  };

  const { signIn: googleSignIn } = useGoogleSignIn({
    onSuccess: (googleUser) => {
      handleGoogleAuthViaApi({
        name: googleUser.name || googleUser.given_name || 'Google User',
        email: googleUser.email,
        picture: googleUser.picture,
        googleId: googleUser.id,
        idToken: googleUser.idToken,
      });
    },
    onError: (err) => {
      setIsLoading(false);
      if (err === 'GOOGLE_CLIENT_ID_NOT_CONFIGURED') {
        Alert.alert(
          'Google Sign-In',
          'Google Sign-In client ID is not configured yet. Please use Phone Number or Email to login.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Google Sign-In Error', err);
      }
    },
  });

  const logoSource = isDarkMode
    ? require('../../../assets/images/jadubazar-logo-dark.webp')
    : require('../../../assets/images/jadubazar-logo-light.png');

  // 1. Standard Login (Email/Phone + Password - No OTP)
  const handleLogin = async () => {
    setErrorMessage(null);

    if (!emailOrPhone.trim() || !password.trim()) {
      const msg = 'Please enter your email or phone and password.';
      setErrorMessage(msg);
      Alert.alert('Required Fields', msg);
      return;
    }

    setIsLoading(true);
    try {
      const res = await loginMutation({
        emailOrPhone: emailOrPhone.trim(),
        password: password,
      }).unwrap();

      if (!res?.token) {
        const errMsg = res?.error || res?.message || 'Invalid email/phone or password';
        throw new Error(typeof errMsg === 'string' ? errMsg : 'Invalid email/phone or password');
      }

      const identifier = emailOrPhone.trim().toLowerCase();
      let cachedProfile: any = null;
      try {
        const cachedStr = await storage.getItem(`user_cache_${identifier}`);
        if (cachedStr) cachedProfile = JSON.parse(cachedStr);
      } catch (e) {}

      const isEmailInput = identifier.includes('@');
      const fallbackProfile = {
        name: cachedProfile?.name || (isEmailInput ? identifier.split('@')[0] : 'User'),
        email: isEmailInput ? identifier : cachedProfile?.email || '',
        phone: !isEmailInput ? identifier : cachedProfile?.phone || '',
      };

      const serverUser = res.client || res.data?.client || res.user || res.data?.user || res.data || res || {};
      const formattedUser = authService.formatUserProfile(serverUser, fallbackProfile);

      if (!formattedUser.name || formattedUser.name === 'User') {
        if (cachedProfile?.name && cachedProfile.name !== 'User') {
          formattedUser.name = cachedProfile.name;
          formattedUser.firstName = cachedProfile.firstName || cachedProfile.name.split(' ')[0];
        } else if (fallbackProfile.name && fallbackProfile.name !== 'User') {
          formattedUser.name = fallbackProfile.name;
          formattedUser.firstName = fallbackProfile.name.split(' ')[0];
        }
      }
      if (!formattedUser.email && fallbackProfile.email) {
        formattedUser.email = fallbackProfile.email;
      }
      if (!formattedUser.phone && fallbackProfile.phone) {
        formattedUser.phone = fallbackProfile.phone;
      }

      loginUser(formattedUser, res.token);

      await navigateAfterAuth(res.postLoginLanding);
    } catch (err: any) {
      console.error('Login Error:', err);
      const rawMsg = err?.data?.message || err?.message || '';

      let friendlyMsg = 'Invalid email/phone or password';
      if (
        rawMsg.toLowerCase().includes('cannot connect') ||
        rawMsg.toLowerCase().includes('failed to fetch')
      ) {
        friendlyMsg = 'Cannot connect to server. Please check your network connection.';
      } else if (
        rawMsg.toLowerCase().includes('password') ||
        rawMsg.toLowerCase().includes('user') ||
        rawMsg.toLowerCase().includes('credential') ||
        rawMsg.toLowerCase().includes('invalid') ||
        rawMsg.toLowerCase().includes('incorrect') ||
        rawMsg.toLowerCase().includes('not found')
      ) {
        friendlyMsg = 'Invalid email/phone or password';
      } else if (rawMsg && !rawMsg.startsWith('HTTP') && !rawMsg.startsWith('TypeError')) {
        friendlyMsg = rawMsg;
      }

      setErrorMessage(friendlyMsg);
      Alert.alert('Login Failed', friendlyMsg);
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Registration Step 1: Validate info and send verification SMS code
  const handleStartRegistration = async () => {
    setErrorMessage(null);
    const cleanName = fullName.trim();
    const cleanPhone = phone.replace(/\D/g, '');
    const cleanEmail = emailOrPhone.trim();

    if (!cleanName) {
      const msg = 'Please enter your full name.';
      setErrorMessage(msg);
      Alert.alert('Name Required', msg);
      return;
    }

    if (!cleanPhone || cleanPhone.length < 11) {
      const msg = 'Please enter a valid 11-digit mobile number for OTP verification.';
      setErrorMessage(msg);
      Alert.alert('Mobile Number Required', msg);
      return;
    }

    if (cleanEmail && !cleanEmail.includes('@')) {
      const msg = 'Please enter a valid email address.';
      setErrorMessage(msg);
      Alert.alert('Invalid Email', msg);
      return;
    }

    if (!password || password.length < 6) {
      const msg = 'Password must be at least 6 characters long.';
      setErrorMessage(msg);
      Alert.alert('Weak Password', msg);
      return;
    }

    setIsLoading(true);
    try {
      const otpRes = await sendOtpMutation({ phone: cleanPhone, purpose: 'registration' }).unwrap();
      setRegisterStep('otp');
      setOtpCode('');
      Alert.alert(
        'Verification Code Sent!',
        otpRes?.message || `A 4-digit verification code has been sent to ${cleanPhone}.`
      );
    } catch (err: any) {
      console.error('Registration OTP Send Error:', err);
      const msg = err?.data?.message || err?.message || 'Failed to send verification SMS.';
      setErrorMessage(msg);
      Alert.alert('SMS Failed', msg);
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Registration Step 2: Verify OTP code and finalize user registration
  const handleCompleteRegistration = async () => {
    setErrorMessage(null);
    const cleanName = fullName.trim();
    const cleanPhone = phone.replace(/\D/g, '');
    const cleanEmail = emailOrPhone.trim();
    const cleanOtp = otpCode.trim();

    if (!cleanOtp || cleanOtp.length < 4) {
      const msg = 'Please enter the 4-digit verification code.';
      setErrorMessage(msg);
      Alert.alert('Code Required', msg);
      return;
    }

    setIsLoading(true);
    try {
      // Step A: Verify OTP strictly with live backend API
      const otpRes = await verifyOtpMutation({
        phone: cleanPhone,
        otp: cleanOtp,
        name: cleanName,
        purpose: 'registration',
      }).unwrap();

      if (otpRes?.success === false || (!otpRes?.verified && !otpRes?.token && !otpRes?.phoneVerificationToken)) {
        throw new Error(
          otpRes?.message || (otpRes as any)?.error || 'Invalid or expired OTP verification code.'
        );
      }

      let token = otpRes?.token;
      let regUser = otpRes?.user || otpRes?.client;
      let regLanding = otpRes?.postLoginLanding;

      // Step B: Sync / Register customer with backend ERP
      try {
        const regRes = await registerMutation({
          name: cleanName,
          email: cleanEmail || undefined,
          phone: cleanPhone,
          password: password,
          phoneVerificationToken: otpRes?.phoneVerificationToken,
        }).unwrap();
        if (regRes?.token) token = regRes.token;
        if (regRes?.user || regRes?.data?.user || regRes?.client) {
          regUser = regRes.user || regRes.data?.user || regRes.client;
        }
        if (regRes?.postLoginLanding) {
          regLanding = regRes.postLoginLanding;
        }
      } catch (regErr) {
        console.log('[Auth] Register sync note:', regErr);
      }

      // Step C: Cache registered profile locally so info is never lost
      const registeredProfile = {
        name: cleanName,
        firstName: cleanName.split(' ')[0] || cleanName,
        email: cleanEmail || '',
        phone: cleanPhone,
      };

      if (cleanEmail) {
        await storage.setItem(
          `user_cache_${cleanEmail.toLowerCase()}`,
          JSON.stringify(registeredProfile)
        );
      }
      await storage.setItem(`user_cache_${cleanPhone}`, JSON.stringify(registeredProfile));

      const formattedUser = authService.formatUserProfile(regUser || {}, registeredProfile);
      formattedUser.name = cleanName;
      formattedUser.firstName = cleanName.split(' ')[0] || cleanName;
      formattedUser.phone = cleanPhone;
      if (cleanEmail) formattedUser.email = cleanEmail;

      loginUser(formattedUser, token);

      Alert.alert(
        'Account Created Successfully! 🎉',
        `Welcome to JaduBazar, ${cleanName}! Your account is verified and ready.`,
        [
          {
            text: 'Start Shopping',
            onPress: () => {
              navigateAfterAuth(regLanding);
            },
          },
        ]
      );
    } catch (err: any) {
      console.error('Registration Verification Error:', err);
      const msg = err?.data?.message || err?.message || 'Invalid or expired verification code.';
      setErrorMessage(msg);
      Alert.alert('Verification Failed', msg);
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Resend OTP code for Registration
  const handleResendOtp = async () => {
    setErrorMessage(null);
    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 11) {
      Alert.alert('Phone Required', 'Invalid mobile number.');
      return;
    }
    setIsLoading(true);
    try {
      const res = await sendOtpMutation({ phone: cleanPhone, purpose: 'registration' }).unwrap();
      Alert.alert(
        'Code Resent!',
        res?.message || `A new verification code was sent to ${cleanPhone}.`
      );
    } catch (err: any) {
      const msg = err?.data?.message || err?.message || 'Failed to resend verification code.';
      setErrorMessage(msg);
      Alert.alert('Failed', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    setIsLoading(true);
    googleSignIn();
    setTimeout(() => setIsLoading(false), 800);
  };

  const bg = isDarkMode ? 'bg-slate-950' : 'bg-white';
  const textPrimary = isDarkMode ? 'text-white' : 'text-slate-900';
  const textMuted = isDarkMode ? 'text-slate-400' : 'text-slate-500';
  const inputBg = isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200';
  const inputText = isDarkMode ? 'text-white' : 'text-slate-900';
  const placeholderColor = isDarkMode ? '#64748B' : '#94A3B8';

  if (showGooglePhoneModal) {
    return (
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          className={`flex-1 ${bg}`}
          contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 24, paddingTop: 56, paddingBottom: 40 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Back Button */}
          <TouchableOpacity
            onPress={() => {
              if (googleVerifyStep === 'otp') {
                setGoogleVerifyStep('phone');
                setGoogleOtp('');
                setGoogleVerifyError(null);
              } else if (!isGoogleVerifying) {
                setShowGooglePhoneModal(false);
                setPendingGoogleAuth(null);
              }
            }}
            className="w-10 h-10 rounded-full justify-center items-start mb-6"
            activeOpacity={0.7}
            disabled={isGoogleVerifying}
          >
            <Ionicons name="arrow-back" size={24} color={isDarkMode ? '#FFFFFF' : '#0F172A'} />
          </TouchableOpacity>

          {/* Brand Logo */}
          <View className="items-center mb-8">
            <Image
              source={logoSource}
              style={{ width: 150, height: 48 }}
              resizeMode="contain"
            />
          </View>

          {/* Header */}
          <View className="mb-8">
            <View className="flex-row items-center mb-2">
              <View className="w-9 h-9 rounded-full bg-[#FEF3C7] items-center justify-center mr-2.5">
                <Ionicons name="shield-checkmark-outline" size={20} color="#D97706" />
              </View>
              <Text className={`text-2xl font-black tracking-tight ${textPrimary}`}>
                {googleVerifyStep === 'phone' ? 'Verify Mobile Number' : 'Enter OTP Code'}
              </Text>
            </View>
            <Text className={`text-sm leading-5 ${textMuted}`}>
              {googleVerifyStep === 'phone'
                ? 'Please add and verify your mobile number to complete your Google sign-in.'
                : `We sent a verification code via SMS to +88${googlePhone.replace(/\D/g, '')}.`}
            </Text>
          </View>

          {googleVerifyError && (
            <View
              className={`mb-5 p-3.5 rounded-2xl border ${
                isDarkMode ? 'bg-red-950/40 border-red-900' : 'bg-red-50 border-red-200'
              }`}
            >
              <Text className="text-red-500 text-xs font-medium">{googleVerifyError}</Text>
            </View>
          )}

          {googleVerifyStep === 'phone' ? (
            <>
              <Text className={`text-xs font-bold mb-2 ${textPrimary}`}>Mobile Number</Text>
              <View
                className={`flex-row items-center border rounded-2xl px-4 mb-6 ${inputBg}`}
                style={{ height: 54 }}
              >
                <Ionicons name="call-outline" size={20} color="#94A3B8" style={{ marginRight: 10 }} />
                <TextInput
                  className={`flex-1 text-[15px] font-semibold ${inputText}`}
                  style={{ height: 48 }}
                  placeholder="01712345678"
                  placeholderTextColor={placeholderColor}
                  value={googlePhone}
                  onChangeText={(t) => {
                    setGooglePhone(t);
                    setGoogleVerifyError(null);
                  }}
                  keyboardType="phone-pad"
                  maxLength={15}
                />
              </View>

              <TouchableOpacity
                className="bg-[#FFBE00] rounded-2xl justify-center items-center"
                style={{ height: 54 }}
                onPress={handleGoogleSendPhoneOtp}
                activeOpacity={0.88}
                disabled={isGoogleVerifying}
              >
                {isGoogleVerifying ? (
                  <ActivityIndicator size="small" color="#000000" />
                ) : (
                  <Text className="text-black text-base font-black">Send OTP</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text className="text-xs font-bold text-slate-400 mb-1.5 ml-1">
                Enter 4-Digit Verification Code
              </Text>
              <TextInput
                className={`h-16 border rounded-2xl px-4 text-2xl tracking-[12px] text-center font-black mb-6 ${inputBg} ${inputText}`}
                placeholder="• • • •"
                placeholderTextColor={placeholderColor}
                value={googleOtp}
                onChangeText={(t) => {
                  setGoogleOtp(t);
                  setGoogleVerifyError(null);
                }}
                keyboardType="number-pad"
                maxLength={4}
                autoFocus={true}
              />

              <TouchableOpacity
                className="bg-[#FFBE00] rounded-2xl justify-center items-center mb-4"
                style={{ height: 54 }}
                onPress={handleGoogleVerifyPhoneOtp}
                activeOpacity={0.88}
                disabled={isGoogleVerifying}
              >
                {isGoogleVerifying ? (
                  <ActivityIndicator size="small" color="#000000" />
                ) : (
                  <Text className="text-black text-base font-black">Verify & Continue</Text>
                )}
              </TouchableOpacity>

              <View className="flex-row items-center justify-between pt-1">
                <TouchableOpacity
                  onPress={() => {
                    setGoogleVerifyStep('phone');
                    setGoogleOtp('');
                    setGoogleVerifyError(null);
                  }}
                  disabled={isGoogleVerifying}
                >
                  <Text className="text-xs font-medium text-slate-400">← Change mobile number</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleGoogleSendPhoneOtp}
                  disabled={isGoogleVerifying}
                >
                  <Text className="text-xs font-bold text-[#D97706]">Resend SMS OTP</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior="padding"
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <ScrollView
        style={{ flex: 1 }}
        className={bg}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingHorizontal: 24,
          paddingVertical: 40,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
      >
        {/* Back Button */}
        {navigation.canGoBack() && (
          <TouchableOpacity
            className="absolute top-5 left-5 w-9 h-9 rounded-full justify-center items-center z-10"
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Ionicons
              name="arrow-back-outline"
              size={22}
              color={isDarkMode ? '#F8FAFC' : '#0F172A'}
            />
          </TouchableOpacity>
        )}

        {/* Logo */}
        <View className="items-center mb-6">
          <Image
            source={logoSource}
            style={{ width: 160, height: 46 }}
            resizeMode="contain"
          />
        </View>

        {/* Heading */}
        <Text className={`text-3xl font-black mb-1.5 ${textPrimary}`}>
          {activeTab === 'login'
            ? 'Welcome Back'
            : registerStep === 'otp'
            ? 'Verify Mobile'
            : 'Create Account'}
        </Text>
        <Text className={`text-[15px] mb-6 ${textMuted}`}>
          {activeTab === 'login'
            ? 'Sign in with your email or phone to continue'
            : registerStep === 'otp'
            ? `Enter the 4-digit code sent to ${phone}`
            : 'Fill in your details to get started with JaduBazar'}
        </Text>

        {/* Tab Switcher (Login / Register) */}
        <View
          className={`flex-row rounded-2xl p-1 mb-6 ${
            isDarkMode ? 'bg-slate-800' : 'bg-slate-100'
          }`}
        >
          <TouchableOpacity
            className={`flex-1 h-11 rounded-xl justify-center items-center flex-row ${
              activeTab === 'login'
                ? isDarkMode
                  ? 'bg-slate-700 shadow-xs'
                  : 'bg-white shadow-xs'
                : ''
            }`}
            onPress={() => {
              setActiveTab('login');
              setRegisterStep('form');
              setErrorMessage(null);
            }}
            activeOpacity={0.8}
          >
            <Ionicons
              name="log-in-outline"
              size={16}
              color={activeTab === 'login' ? '#FFBE00' : '#94A3B8'}
              style={{ marginRight: 6 }}
            />
            <Text
              className={`text-sm font-bold ${
                activeTab === 'login' ? textPrimary : 'text-slate-400'
              }`}
            >
              Login
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            className={`flex-1 h-11 rounded-xl justify-center items-center flex-row ${
              activeTab === 'register'
                ? isDarkMode
                  ? 'bg-slate-700 shadow-xs'
                  : 'bg-white shadow-xs'
                : ''
            }`}
            onPress={() => {
              setActiveTab('register');
              setErrorMessage(null);
            }}
            activeOpacity={0.8}
          >
            <Ionicons
              name="person-add-outline"
              size={16}
              color={activeTab === 'register' ? '#FFBE00' : '#94A3B8'}
              style={{ marginRight: 6 }}
            />
            <Text
              className={`text-sm font-bold ${
                activeTab === 'register' ? textPrimary : 'text-slate-400'
              }`}
            >
              Register
            </Text>
          </TouchableOpacity>
        </View>

        {/* Error Notification Banner */}
        {errorMessage ? (
          <View className="mb-5 px-4 py-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex-row items-center gap-3 shadow-xs">
            <Ionicons name="alert-circle" size={20} color="#F43F5E" />
            <Text className="flex-1 text-sm font-bold text-rose-500">{errorMessage}</Text>
            <TouchableOpacity
              onPress={() => setErrorMessage(null)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={18} color="#F43F5E" />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* ============================================================ */}
        {/* CASE 1: LOGIN (Email / Phone + Password - NO OTP REQUIRED)   */}
        {/* ============================================================ */}
        {activeTab === 'login' && (
          <View>
            {/* Email or Phone Input */}
            <View className="mb-4">
              <Text className="text-xs font-bold text-slate-400 mb-1.5 ml-1">
                Email or Mobile Number
              </Text>
              <View className={`flex-row items-center h-14 border rounded-2xl px-4 ${inputBg}`}>
                <Ionicons
                  name="person-circle-outline"
                  size={20}
                  color="#94A3B8"
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  className={`flex-1 text-[15px] ${inputText}`}
                  placeholder="Email or phone number"
                  placeholderTextColor={placeholderColor}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={emailOrPhone}
                  onChangeText={(text) => {
                    setEmailOrPhone(text);
                    if (errorMessage) setErrorMessage(null);
                  }}
                />
              </View>
            </View>

            {/* Password Input */}
            <View className="mb-2">
              <Text className="text-xs font-bold text-slate-400 mb-1.5 ml-1">Password</Text>
              <View className={`flex-row items-center h-14 border rounded-2xl px-4 ${inputBg}`}>
                <Ionicons
                  name="lock-closed-outline"
                  size={19}
                  color="#94A3B8"
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  className={`flex-1 text-[15px] ${inputText}`}
                  placeholder="Enter your password"
                  placeholderTextColor={placeholderColor}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (errorMessage) setErrorMessage(null);
                  }}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#94A3B8"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Forgot Password */}
            <TouchableOpacity
              className="self-end mb-6 py-1"
              onPress={() => navigation.navigate('ForgotPassword')}
              activeOpacity={0.7}
            >
              <Text className="text-[13px] font-semibold text-[#D97706]">
                Forgot password?
              </Text>
            </TouchableOpacity>

            {/* Sign In Button */}
            <TouchableOpacity
              className="h-[54px] bg-[#FFBE00] rounded-2xl justify-center items-center mb-6 shadow-xs"
              onPress={handleLogin}
              activeOpacity={0.88}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#000000" />
              ) : (
                <Text className="text-black text-base font-black">Sign In</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* ============================================================ */}
        {/* CASE 2: REGISTRATION STEP 1 (Fill Info -> Send Verification)  */}
        {/* ============================================================ */}
        {activeTab === 'register' && registerStep === 'form' && (
          <View>
            {/* Full Name */}
            <View className="mb-4">
              <Text className="text-xs font-bold text-slate-400 mb-1.5 ml-1">Full Name *</Text>
              <View className={`flex-row items-center h-14 border rounded-2xl px-4 ${inputBg}`}>
                <Ionicons
                  name="person-outline"
                  size={19}
                  color="#94A3B8"
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  className={`flex-1 text-[15px] ${inputText}`}
                  placeholder="Raju Samadder"
                  placeholderTextColor={placeholderColor}
                  value={fullName}
                  onChangeText={(text) => {
                    setFullName(text);
                    if (errorMessage) setErrorMessage(null);
                  }}
                />
              </View>
            </View>

            {/* Mobile Number */}
            <View className="mb-4">
              <Text className="text-xs font-bold text-slate-400 mb-1.5 ml-1">Mobile Number *</Text>
              <View className={`flex-row items-center h-14 border rounded-2xl px-4 ${inputBg}`}>
                <Ionicons
                  name="call-outline"
                  size={19}
                  color="#94A3B8"
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  className={`flex-1 text-[15px] ${inputText}`}
                  placeholder="01712345678"
                  placeholderTextColor={placeholderColor}
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={(text) => {
                    setPhone(text);
                    if (errorMessage) setErrorMessage(null);
                  }}
                />
              </View>
            </View>

            {/* Email Address (Optional) */}
            <View className="mb-4">
              <Text className="text-xs font-bold text-slate-400 mb-1.5 ml-1">
                Email Address (Optional)
              </Text>
              <View className={`flex-row items-center h-14 border rounded-2xl px-4 ${inputBg}`}>
                <Ionicons
                  name="mail-outline"
                  size={19}
                  color="#94A3B8"
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  className={`flex-1 text-[15px] ${inputText}`}
                  placeholder="name@example.com"
                  placeholderTextColor={placeholderColor}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={emailOrPhone}
                  onChangeText={(text) => {
                    setEmailOrPhone(text);
                    if (errorMessage) setErrorMessage(null);
                  }}
                />
              </View>
            </View>

            {/* Password */}
            <View className="mb-6">
              <Text className="text-xs font-bold text-slate-400 mb-1.5 ml-1">
                Create Password (min. 6 characters) *
              </Text>
              <View className={`flex-row items-center h-14 border rounded-2xl px-4 ${inputBg}`}>
                <Ionicons
                  name="lock-closed-outline"
                  size={19}
                  color="#94A3B8"
                  style={{ marginRight: 10 }}
                />
                <TextInput
                  className={`flex-1 text-[15px] ${inputText}`}
                  placeholder="••••••••"
                  placeholderTextColor={placeholderColor}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (errorMessage) setErrorMessage(null);
                  }}
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#94A3B8"
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Continue & Send Code Button */}
            <TouchableOpacity
              className="h-[54px] bg-[#FFBE00] rounded-2xl justify-center items-center mb-6 shadow-xs"
              onPress={handleStartRegistration}
              activeOpacity={0.88}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#000000" />
              ) : (
                <View className="flex-row items-center">
                  <Text className="text-black text-base font-black mr-2">
                    Send Verification Code
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color="#000000" />
                </View>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* ============================================================ */}
        {/* CASE 3: REGISTRATION STEP 2 (Enter OTP & Complete Register)   */}
        {/* ============================================================ */}
        {activeTab === 'register' && registerStep === 'otp' && (
          <View className="mb-6">
            {/* OTP Verification Code Field (Supports Paste & Numeric Input) */}
            <View className="mb-4">
              <Text className="text-xs font-bold text-slate-400 mb-1.5 ml-1">
                Enter 4-Digit Verification Code
              </Text>
              <TextInput
                className={`h-16 border rounded-2xl px-4 text-2xl tracking-[12px] text-center font-black ${inputBg} ${inputText}`}
                placeholder="• • • •"
                placeholderTextColor={placeholderColor}
                keyboardType="number-pad"
                maxLength={4}
                autoFocus={true}
                value={otpCode}
                onChangeText={(text) => {
                  setOtpCode(text);
                  if (errorMessage) setErrorMessage(null);
                }}
              />
            </View>

            {/* Verify & Create Account Button */}
            <TouchableOpacity
              className="h-[54px] bg-[#FFBE00] rounded-2xl justify-center items-center mt-2 shadow-xs"
              onPress={handleCompleteRegistration}
              activeOpacity={0.88}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#000000" />
              ) : (
                <View className="flex-row items-center">
                  <Ionicons name="checkmark-circle-outline" size={20} color="#000000" style={{ marginRight: 6 }} />
                  <Text className="text-black text-base font-black">
                    Verify & Create Account
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Resend Code Button */}
            <TouchableOpacity
              onPress={handleResendOtp}
              className="self-center py-3 mt-2"
              disabled={isSubmitting}
              activeOpacity={0.7}
            >
              <Text className="text-xs font-bold text-[#D97706]">
                Didn't receive code? Resend SMS OTP
              </Text>
            </TouchableOpacity>

            {/* Change details / back to form step */}
            <TouchableOpacity
              onPress={() => {
                setRegisterStep('form');
                setErrorMessage(null);
              }}
              className="self-center py-2"
              activeOpacity={0.7}
            >
              <Text className="text-xs font-medium text-slate-400">
                ← Change mobile number or name
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Divider & Bottom Google Button */}
        {!(activeTab === 'register' && registerStep === 'otp') && (
          <>
            <View className="flex-row items-center mb-6">
              <View className={`flex-1 h-[1px] ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
              <Text className={`text-[11px] font-semibold tracking-widest mx-3 ${textMuted}`}>
                OR CONTINUE WITH
              </Text>
              <View className={`flex-1 h-[1px] ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
            </View>

            {/* Google Sign In / Registration with API */}
            <TouchableOpacity
              className={`flex-row items-center justify-center h-14 border rounded-2xl ${
                isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200 shadow-xs'
              }`}
              onPress={handleGoogleSignIn}
              activeOpacity={0.85}
              disabled={isSubmitting}
            >
              <GoogleIcon size={20} style={{ marginRight: 10 }} />
              <Text className={`text-[15px] font-bold ${textPrimary}`}>
                Continue with Google
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};
