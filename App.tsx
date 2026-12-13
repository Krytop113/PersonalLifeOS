import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StatusBar, TouchableOpacity, View } from 'react-native';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { CalendarDays, CheckSquare, Home, Settings, Wallet, Wrench } from 'lucide-react-native';
import { AssetMaintenanceModal } from './src/components/assets/AssetMaintenanceModal';
import { PinLockScreen } from './src/components/common/PinLockScreen';
import { SettingsModal } from './src/components/common/SettingsModal';
import { COLORS } from './src/components/common/theme';
import { initializeDatabase } from './src/db/schema';
import CalendarScreen from './src/screens/CalendarScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import FinanceScreen from './src/screens/FinanceScreen';
import JournalScreen from './src/screens/JournalScreen';
import { notificationService } from './src/services/notification.service';
import { settingsService } from './src/services/settings.service';

const Tab = createBottomTabNavigator();

const AppDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: COLORS.bgPrimary,
    card: COLORS.bgSurface,
    text: COLORS.textPrimary,
    border: COLORS.borderSubtle,
    primary: COLORS.accentPrimary,
  },
};

export default function App() {
  const [ready, setReady] = useState(false);
  const [pinCode, setPinCode] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [maintenanceVisible, setMaintenanceVisible] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    async function bootstrap() {
      await initializeDatabase();
      await notificationService.initChannelAndPermissions();
      const savedPin = await settingsService.getPin();
      setPinCode(savedPin);
      setUnlocked(!savedPin);
      setReady(true);
    }
    bootstrap();
  }, []);

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: COLORS.bgPrimary,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color={COLORS.accentPrimary} />
      </View>
    );
  }

  if (pinCode && !unlocked) {
    return (
      <>
        <StatusBar barStyle="light-content" />
        <PinLockScreen
          expectedPin={pinCode}
          onUnlock={() => setUnlocked(true)}
          onPinReset={() => {
            setPinCode(null);
            setUnlocked(true);
          }}
        />
      </>
    );
  }

  return (
    <NavigationContainer theme={AppDarkTheme} key={reloadKey}>
      <StatusBar barStyle="light-content" />
      <Tab.Navigator
        initialRouteName="Beranda"
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.bgSurface },
          headerTintColor: COLORS.textPrimary,
          tabBarStyle: {
            backgroundColor: COLORS.bgSurface,
            borderTopColor: COLORS.borderSubtle,
          },
          tabBarActiveTintColor: COLORS.accentPrimary,
          tabBarInactiveTintColor: COLORS.textSecondary,
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginRight: 16 }}>
              <TouchableOpacity onPress={() => setMaintenanceVisible(true)}>
                <Wrench size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setSettingsVisible(true)}>
                <Settings size={20} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>
          ),
        }}
      >
        <Tab.Screen
          name="Beranda"
          options={{
            title: 'Beranda',
            headerShown: false,
            tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
          }}
        >
          {() => (
            <DashboardScreen
              onOpenSettings={() => setSettingsVisible(true)}
              onOpenMaintenance={() => setMaintenanceVisible(true)}
            />
          )}
        </Tab.Screen>
        <Tab.Screen
          name="Catatan"
          component={JournalScreen}
          options={{
            title: 'Catatan',
            tabBarIcon: ({ color, size }) => <CheckSquare size={size} color={color} />,
          }}
        />
        <Tab.Screen
          name="Keuangan"
          component={FinanceScreen}
          options={{
            title: 'Keuangan',
            tabBarIcon: ({ color, size }) => <Wallet size={size} color={color} />,
          }}
        />
        <Tab.Screen
          name="Jadwal"
          component={CalendarScreen}
          options={{
            title: 'Jadwal',
            tabBarIcon: ({ color, size }) => <CalendarDays size={size} color={color} />,
          }}
        />
      </Tab.Navigator>

      <SettingsModal
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
        onDataRestored={() => setReloadKey((k) => k + 1)}
        onRequirePinVerification={(newPin) => {
          setPinCode(newPin);
          setUnlocked(false);
        }}
      />

      <AssetMaintenanceModal
        visible={maintenanceVisible}
        onClose={() => setMaintenanceVisible(false)}
        onDataChanged={() => setReloadKey((k) => k + 1)}
      />
    </NavigationContainer>
  );
}
