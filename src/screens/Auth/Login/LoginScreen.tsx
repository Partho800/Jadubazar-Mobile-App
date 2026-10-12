import React, { useState } from 'react';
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
import { useNavigation, useRoute } from '@react-navigation/native';
import { useTheme } from '../../../context/ThemeContext';
import { useUser } from '../../../context/UserContext';
import { AppText as Text } from '../../../components/common/AppText';
import { GoogleIcon } from '../../../components/common/GoogleIcon';
import { useGoogleSignIn } from '../useGoogleSignIn';
import { authService } from '../../../api/services/auth.service';
import { useLoginMutation, useRegisterMutation } from '../../../api/rtk/authApi';
import { storage } from '../../../storage/storage';

export const LoginScreen: React.FC = () => {
  const { isDarkMode } = useTheme();
  const { user, loginUser } = useUser();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const initialTab =
    route.name === 'Register' || route.params?.tab === 'register' ? 'register' : 'login';

  const [loginMutation, { isLoading: isRtkLoginLoading }] = useLoginMutation();
  const [registerMutation, { isLoading: isRtkRegisterLoading }] = useRegisterMutation();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isSubmitting = isLoading || isRtkLoginLoading || isRtkRegisterLoading;

  const { signIn: googleSignIn } = useGoogleSignIn({
    onSuccess: (googleUser) => {
      setIsLoading(false);
      loginUser({
        name: googleUser.name || googleUser.given_name || 'Google User',
        email: googleUser.email,
        avatar: googleUser.picture,
      });
      navigation.navigate('MainTabs', {
        screen: 'ProfileTab',
        params: { viewMode: 'dashboard', timestamp: Date.now() },
      });
    },
    onError: (err) => {
      setIsLoading(false);
      if (err === 'GOOGLE_CLIENT_ID_NOT_CONFIGURED') {
        Alert.alert(
          'Setup Required',
          'Please add EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in your .env file.\nGet it from Google Cloud Console.'
        );
      } else {
        Alert.alert('Error', err);
      }
    },
  });

  const logoSource = isDarkMode
    ? require('../../../assets/images/jadubazar-logo-dark.webp')
    : require('../../../assets/images/jadubazar-logo-light.png');

  const handleAuthSubmit = async () => {
    setErrorMessage(null);

    if (activeTab === 'login') {
      if (!emailOrPhone.trim() || !password.trim()) {
        const msg = 'Please enter your email or phone and password.';
        setErrorMessage(msg);
        Alert.alert('Required Fields', msg);
        return;
      }
    } else {
      if (!fullName.trim() || !emailOrPhone.trim() || !password.trim()) {
        const msg = 'Please fill in all required fields.';
        setErrorMessage(msg);
        Alert.alert('Required Fields', msg);
        return;
      }
      if (!emailOrPhone.includes('@')) {
        const msg = 'Please enter a valid email address.';
        setErrorMessage(msg);
        Alert.alert('Invalid Email', msg);
        return;
      }
      if (password.length < 6) {
        const msg = 'Password must be at least 6 characters long.';
        setErrorMessage(msg);
        Alert.alert('Weak Password', msg);
        return;
      }
    }

    setIsLoading(true);
    try {
      if (activeTab === 'login') {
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
          email: isEmailInput ? identifier : (cachedProfile?.email || ''),
          phone: !isEmailInput ? identifier : (cachedProfile?.phone || ''),
        };

        const serverUser = res.user || res.data?.user || res.data || {};
        const formattedUser = authService.formatUserProfile(serverUser, fallbackProfile);

        // Ensure real name, email, and phone are never lost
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

        // Immediate redirect to Dashboard
        navigation.navigate('MainTabs', {
          screen: 'ProfileTab',
          params: { viewMode: 'dashboard', timestamp: Date.now() },
        });
      } else {
        // Registration
        const cleanName = fullName.trim();
        const cleanEmail = emailOrPhone.trim();
        const cleanPhone = phone.trim() || undefined;

        const regPayload = {
          name: cleanName,
          email: cleanEmail,
          phone: cleanPhone,
          password: password,
        };

        const res = await registerMutation(regPayload).unwrap();

        // Cache registration details locally so they can never be lost
        const registeredProfile = {
          name: cleanName,
          firstName: cleanName.split(' ')[0] || cleanName,
          email: cleanEmail || '',
          phone: cleanPhone || '',
        };

        if (cleanEmail) {
          await storage.setItem(`user_cache_${cleanEmail.toLowerCase()}`, JSON.stringify(registeredProfile));
        }
        if (cleanPhone) {
          await storage.setItem(`user_cache_${cleanPhone}`, JSON.stringify(registeredProfile));
        }

        const serverUser = res.user || res.data?.user || res.data || {};
        const formattedUser = authService.formatUserProfile(serverUser, registeredProfile);

        // Ensure user's typed name, email, and phone are preserved 100%
        formattedUser.name = cleanName;
        formattedUser.firstName = cleanName.split(' ')[0] || cleanName;
        if (cleanEmail) formattedUser.email = cleanEmail;
        if (cleanPhone) formattedUser.phone = cleanPhone;

        let token = res.token;
        if (!token) {
          try {
            const loginRes = await loginMutation({
              emailOrPhone: cleanEmail || cleanPhone || cleanName,
              password: password,
            }).unwrap();
            token = loginRes?.token;
          } catch (e) {}
        }

        loginUser(formattedUser, token);

        // Immediate redirect to Dashboard upon registration
        navigation.navigate('MainTabs', {
          screen: 'ProfileTab',
          params: { viewMode: 'dashboard', timestamp: Date.now() },
        });
      }
    } catch (err: any) {
      console.error('Authentication Error:', err);
      const rawMsg = err?.message || '';

      let friendlyMsg = 'Invalid email/phone or password';
      if (rawMsg.toLowerCase().includes('cannot connect') || rawMsg.toLowerCase().includes('network') || rawMsg.toLowerCase().includes('failed to fetch')) {
        friendlyMsg = 'Cannot connect to server. Please check your network connection.';
      } else if (rawMsg.toLowerCase().includes('password') || rawMsg.toLowerCase().includes('user') || rawMsg.toLowerCase().includes('credential') || rawMsg.toLowerCase().includes('invalid') || rawMsg.toLowerCase().includes('incorrect') || rawMsg.toLowerCase().includes('not found') || rawMsg.toLowerCase().includes('mismatch')) {
        friendlyMsg = 'Invalid email/phone or password';
      } else if (rawMsg && !rawMsg.startsWith('HTTP') && !rawMsg.startsWith('TypeError')) {
        friendlyMsg = rawMsg;
      }

      setErrorMessage(friendlyMsg);

      Alert.alert(
        activeTab === 'login' ? 'Login Failed' : 'Registration Failed',
        friendlyMsg
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    setIsLoading(true);
    googleSignIn();
    // Reset loading if signIn doesn't proceed (e.g. client ID not set)
    setTimeout(() => setIsLoading(false), 500);
  };

  const bg = isDarkMode ? 'bg-slate-950' : 'bg-white';
  const textPrimary = isDarkMode ? 'text-white' : 'text-slate-900';
  const textMuted = isDarkMode ? 'text-slate-400' : 'text-slate-500';
  const inputBg = isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200';
  const inputText = isDarkMode ? 'text-white' : 'text-slate-900';
  const placeholderColor = isDarkMode ? '#64748B' : '#94A3B8';

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        className={`flex-1 ${bg}`}
        contentContainerClassName="flex-grow justify-center px-6 py-10"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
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
        <View className="items-center mb-8">
          <Image
            source={logoSource}
            style={{ width: 160, height: 46 }}
            resizeMode="contain"
          />
        </View>

        {/* Heading */}
        <Text className={`text-3xl font-black mb-1.5 ${textPrimary}`}>
          {activeTab === 'login' ? 'Welcome Back' : 'Create Account'}
        </Text>
        <Text className={`text-[15px] mb-8 ${textMuted}`}>
          {activeTab === 'login'
            ? 'Sign in to continue shopping'
            : 'Sign up and start shopping'}
        </Text>

        {/* Tab Switcher */}
        <View
          className={`flex-row rounded-2xl p-1 mb-7 ${isDarkMode ? 'bg-slate-800' : 'bg-slate-100'}`}
        >
          <TouchableOpacity
            className={`flex-1 h-11 rounded-xl justify-center items-center flex-row ${
              activeTab === 'login'
                ? isDarkMode
                  ? 'bg-slate-700'
                  : 'bg-white'
                : ''
            }`}
            onPress={() => {
              setActiveTab('login');
              setErrorMessage(null);
            }}
            activeOpacity={0.8}
          >
            <Ionicons
              name="log-in-outline"
              size={16}
              color={activeTab === 'login' ? '#FFBE00' : '#94A3B8'}
              style={{ marginRight: 5 }}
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
                  ? 'bg-slate-700'
                  : 'bg-white'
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
              style={{ marginRight: 5 }}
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
          <View className="mb-6 px-4 py-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex-row items-center gap-3 shadow-sm">
            <Ionicons name="alert-circle" size={20} color="#F43F5E" />
            <Text className="flex-1 text-sm font-bold text-rose-500">
              {errorMessage}
            </Text>
            <TouchableOpacity
              onPress={() => setErrorMessage(null)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={18} color="#F43F5E" />
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Full Name (Register only) */}
        {activeTab === 'register' && (
          <View className="mb-4">
            <TextInput
              className={`h-14 border rounded-2xl px-4 text-[15px] ${inputBg} ${inputText}`}
              placeholder="Enter your full name"
              placeholderTextColor={placeholderColor}
              value={fullName}
              onChangeText={(text) => {
                setFullName(text);
                if (errorMessage) setErrorMessage(null);
              }}
            />
          </View>
        )}

        {/* Email / Phone */}
        <View className="mb-4">
          <TextInput
            className={`h-14 border rounded-2xl px-4 text-[15px] ${inputBg} ${inputText}`}
            placeholder={activeTab === 'register' ? 'Gmail' : 'Email or phone number'}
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

        {/* Phone (Register only) */}
        {activeTab === 'register' && (
          <View className="mb-4">
            <TextInput
              className={`h-14 border rounded-2xl px-4 text-[15px] ${inputBg} ${inputText}`}
              placeholder="Phone number"
              placeholderTextColor={placeholderColor}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={(text) => {
                setPhone(text);
                if (errorMessage) setErrorMessage(null);
              }}
            />
          </View>
        )}

        {/* Password */}
        <View className={`flex-row items-center h-14 border rounded-2xl px-4 mb-2 ${inputBg}`}>
          <TextInput
            className={`flex-1 text-[15px] ${inputText}`}
            placeholder="Password"
            placeholderTextColor={placeholderColor}
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (errorMessage) setErrorMessage(null);
            }}
          />
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} activeOpacity={0.7}>
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color="#94A3B8"
            />
          </TouchableOpacity>
        </View>

        {/* Forgot Password */}
        {activeTab === 'login' && (
          <TouchableOpacity
            className="self-end mb-6"
            onPress={() => navigation.navigate('ForgotPassword')}
            activeOpacity={0.7}
          >
            <Text className="text-[13px] font-semibold text-[#D97706]">
              Forgot password?
            </Text>
          </TouchableOpacity>
        )}

        {activeTab === 'register' && <View className="mb-6" />}

        {/* Sign In / Create Account Button */}
        <TouchableOpacity
          className="h-[54px] bg-[#FFBE00] rounded-2xl justify-center items-center mb-6"
          onPress={handleAuthSubmit}
          activeOpacity={0.88}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#000000" />
          ) : (
            <Text className="text-black text-base font-black">
              {activeTab === 'login' ? 'Sign In' : 'Create Account'}
            </Text>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <View className="flex-row items-center mb-6">
          <View className={`flex-1 h-[1px] ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
          <Text className={`text-[11px] font-semibold tracking-widest mx-3 ${textMuted}`}>
            OR CONTINUE WITH
          </Text>
          <View className={`flex-1 h-[1px] ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'}`} />
        </View>

        {/* Google Sign In */}
        <TouchableOpacity
          className={`flex-row items-center justify-center h-14 border rounded-2xl ${
            isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'
          }`}
          onPress={handleGoogleSignIn}
          activeOpacity={0.85}
        >
          <GoogleIcon size={20} style={{ marginRight: 10 }} />
          <Text className={`text-[15px] font-semibold ${textPrimary}`}>
            Continue with Google
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};
