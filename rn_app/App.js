import React, { useState, useEffect, useMemo } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { AuthContext } from './src/AuthContext';
import { I18nProvider, useI18n } from './src/i18n';
import { ToastProvider } from './src/components/ToastProvider';
import { OTP_ENABLED } from './src/config';
import { authService } from './src/services/auth';
import { setUnauthorizedHandler } from './src/services/api';
import SplashLanguageScreen from './src/screens/SplashLanguageScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import OtpAuthScreen from './src/screens/OtpAuthScreen';
import HomeScreen from './src/screens/HomeScreen';
import SearchScreen from './src/screens/SearchScreen';
import ActivityScreen from './src/screens/ActivityScreen';
import RoomsScreen from './src/screens/RoomsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ProfileDetailScreen from './src/screens/ProfileDetailScreen';
import ChatScreen from './src/screens/ChatScreen';
import ProfileWizardScreen from './src/screens/ProfileWizardScreen';
import PartnerPreferencesScreen from './src/screens/PartnerPreferencesScreen';
import TrustCenterScreen from './src/screens/TrustCenterScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import SafetyCenterScreen from './src/screens/SafetyCenterScreen';
import MembershipPlansScreen from './src/screens/MembershipPlansScreen';
import CoManagerScreen from './src/screens/CoManagerScreen';
import DeactivateAccountScreen from './src/screens/DeactivateAccountScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const MOBILE_WEB_MAX_WIDTH = 767;
const WEB_SCENE_STYLE = Platform.OS === 'web'
  ? { flex: 1, minHeight: 0, overflow: 'hidden' }
  : { flex: 1 };

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const styleId = 'app-input-focus-fix';
  let styleEl = document.getElementById(styleId);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = styleId;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `
    input,
    input:focus,
    input:focus-visible,
    textarea,
    textarea:focus,
    textarea:focus-visible,
    select,
    select:focus,
    select:focus-visible {
      outline: none !important;
      outline-style: none !important;
      outline-width: 0 !important;
      outline-color: transparent !important;
      box-shadow: none !important;
      caret-color: #6200ee;
    }
    input::-ms-clear,
    input::-ms-reveal {
      display: none;
    }
  `;
}

const webStyles = StyleSheet.create({
  shell: {
    width: '100%',
    height: Platform.OS === 'web' ? '100vh' : '100%',
    overflow: 'auto',
    flexDirection: 'column',
  },
  content: {
    flex: 1,
    minHeight: 0,
    minWidth: 0,
    overflow: 'auto',
  },
  topBar: {
    width: '100%',
    height: 64,
    minHeight: 64,
    flexShrink: 0,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e7e7e7',
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: {
    color: '#6200ee',
    fontSize: 20,
    fontWeight: '700',
    marginRight: 32,
  },
  menu: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuItem: {
    paddingHorizontal: 14,
    height: 64,
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  activeMenuItem: {
    borderBottomColor: '#6200ee',
  },
  menuText: {
    color: '#555',
    fontSize: 15,
  },
  activeMenuText: {
    color: '#6200ee',
    fontWeight: '700',
  },
});

function NativeAppTabs() {
  const { t } = useI18n();
  return (
    <Tab.Navigator
      sceneContainerStyle={WEB_SCENE_STYLE}
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Home: focused ? 'home' : 'home-outline',
            Search: focused ? 'search' : 'search-outline',
            Activity: focused ? 'notifications' : 'notifications-outline',
            Rooms: focused ? 'chatbubbles' : 'chatbubbles-outline',
            Profile: focused ? 'person' : 'person-outline',
          };
          return <Ionicons name={icons[route.name]} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#6200ee',
        tabBarInactiveTintColor: '#888',
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('home') }} />
      <Tab.Screen name="Search" component={SearchScreen} options={{ title: t('search') }} />
      <Tab.Screen name="Activity" component={ActivityScreen} options={{ title: t('activity') }} />
      <Tab.Screen name="Rooms" component={RoomsScreen} options={{ title: t('chats') }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: t('profile') }} />
    </Tab.Navigator>
  );
}

const webRoutes = [
  { name: 'Home', component: HomeScreen, titleKey: 'home' },
  { name: 'Search', component: SearchScreen, titleKey: 'search' },
  { name: 'Activity', component: ActivityScreen, titleKey: 'activity' },
  { name: 'Rooms', component: RoomsScreen, titleKey: 'chats' },
  { name: 'Profile', component: ProfileScreen, titleKey: 'profile' },
];

function WebScreenShell({ activeRoute, navigation, children }) {
  const { t } = useI18n();

  return (
    <View style={webStyles.shell}>
      <View style={webStyles.topBar}>
        <Text style={webStyles.brand}>{t('appName')}</Text>
        <View style={webStyles.menu}>
          {webRoutes.map((route) => {
            const focused = activeRoute === route.name;

            return (
              <Pressable
                key={route.name}
                onPress={() => navigation.navigate(route.name)}
                style={[webStyles.menuItem, focused && webStyles.activeMenuItem]}
              >
                <Text style={[webStyles.menuText, focused && webStyles.activeMenuText]}>
                  {t(route.titleKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      <View style={webStyles.content}>{children}</View>
    </View>
  );
}

function WebAppTabs() {
  const { t } = useI18n();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {webRoutes.map((route) => (
        <Stack.Screen
          key={route.name}
          name={route.name}
          options={{ title: t(route.titleKey) }}
        >
          {(props) => (
            <WebScreenShell
              activeRoute={route.name}
              navigation={props.navigation}
            >
              {React.createElement(route.component, props)}
            </WebScreenShell>
          )}
        </Stack.Screen>
      ))}
    </Stack.Navigator>
  );
}

function AppTabs() {
  return <NativeAppTabs />;
}

function AuthStack() {
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false, gestureEnabled: false, cardStyle: WEB_SCENE_STYLE }}
      initialRouteName="Splash"
    >
      <Stack.Screen name="Splash" component={SplashLanguageScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      {OTP_ENABLED ? <Stack.Screen name="OtpAuth" component={OtpAuthScreen} /> : null}
    </Stack.Navigator>
  );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUnauthorizedHandler(() => setIsAuthenticated(false));
    (async () => {
      try {
        const ok = await authService.isAuthenticated();
        setIsAuthenticated(ok);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const authContext = useMemo(
    () => ({
      signIn: () => setIsAuthenticated(true),
      signOut: async () => {
        await authService.logout();
        setIsAuthenticated(false);
      },
    }),
    []
  );

  if (loading) return null;

  return (
    <I18nProvider>
      <ToastProvider>
        <AuthContext.Provider value={authContext}>
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              cardStyle: WEB_SCENE_STYLE,
            }}
          >
            {isAuthenticated ? (
              <>
                <Stack.Screen name="App" component={AppTabs} options={{ headerShown: false }} />
                <Stack.Screen name="ProfileDetail" component={ProfileDetailScreen} options={{ title: 'Profile Detail' }} />
                <Stack.Screen
                  name="Chat"
                  component={ChatScreen}
                  options={({ route }) => ({
                    title: route.params?.otherName || 'Chat',
                  })}
                />
                <Stack.Screen name="ProfileWizard" component={ProfileWizardScreen} options={{ title: 'Profile Wizard' }} />
                <Stack.Screen name="PartnerPreferences" component={PartnerPreferencesScreen} options={{ title: 'Partner Preferences' }} />
                    <Stack.Screen name="TrustCenter" component={SettingsScreen} options={{ title: 'Settings & Safety' }} />
                    <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Privacy & Settings' }} />
                    <Stack.Screen name="SafetyCenter" component={SettingsScreen} options={{ title: 'Settings & Safety' }} />
                <Stack.Screen name="MembershipPlans" component={MembershipPlansScreen} options={{ title: 'Membership Plans' }} />
                <Stack.Screen name="CoManager" component={CoManagerScreen} options={{ title: 'Family Co-Management' }} />
                <Stack.Screen name="DeactivateAccount" component={DeactivateAccountScreen} options={{ title: 'Deactivate / Found Match' }} />
              </>
            ) : (
              <Stack.Screen name="Auth" component={AuthStack} options={{ headerShown: false }} />
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </AuthContext.Provider>
      </ToastProvider>
    </I18nProvider>
  );
}
