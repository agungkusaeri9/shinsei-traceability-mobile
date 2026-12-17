import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import DashboardScreen from '../features/dashboard/screens/DashboardScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';
import AccountDetailScreen from '../features/profile/screens/AccountDetailScreen';

import {
  AppTabParamList,
  WarehouseStackParamList,
  AreaStackParamList,
  SmtStackParamList,
  QaAssyStackParamList,
  DeliveryStackParamList,
  ProfileStackParamList,
} from '../types';
import { useAuth } from '../hooks/useAuth';
import AreaScreen from '../features/area/screens/AreaScreen';
import AreaWarehouseDashboard from '../features/area/screens/AreaWarehouseDashboard';
import AreaSmtDashboard from '../features/area/screens/AreaSmtDashboard';
import WarehouseScreen from '../features/warehouse/screens/WarehouseScreen';
import StockInScreen from '../features/warehouse/screens/StockInScreen';
import StockOutScreen from '../features/warehouse/screens/StockOutScreen';
import PartAcceptanceScreen from '../features/warehouse/screens/PartAcceptanceScreen';
import ReprintStkScreen from '../features/warehouse/screens/ReprintStkScreen';
import PartRegisterScreen from '../features/smt/screens/PartRegisterScreen';
import PartChangingScreen from '../features/smt/screens/PartChangingScreen';
import FinishScreen from '../features/smt/screens/FinishScreen';
import SmtAcceptanceScreen from '../features/smt/screens/SmtAcceptanceScreen';
import ConfirmPartScreen from '../features/smt/screens/ConfirmPartScreen';
import QaAssyHomeScreen from '../features/qaAssy/screens/QaAssyHomeScreen';
import QaRegisterScreen from '../features/qaAssy/screens/QaRegisterScreen';
import QaAddPartScreen from '../features/qaAssy/screens/QaAddPartScreen';
import QaFinishScreen from '../features/qaAssy/screens/QaFinishScreen';
import QaAcceptanceScreen from '../features/qaAssy/screens/QaAcceptanceScreen';
import {
  DashboardIcon,
  ProfileIcon,
  AreaIcon,
  WarehouseTabIcon,
  SmtTabIcon,
  QaAssyTabIcon,
  DeliveryTabIcon,
} from '../utils/tabIcons';
import SmtHomeScreen from '../features/smt/screens/SmtHomeScreen';
import DeliveryScreen from '../features/delivery/screens/DeliveryScreen';
import SettingsScreen from '../features/auth/screens/SettingsScreen';
import SettingsHomeScreen from '../features/profile/screens/SettingsHomeScreen';
import OtaSettingsScreen from '../features/profile/screens/OtaSettingsScreen';
import UpdateHistoryScreen from '../features/profile/screens/UpdateHistoryScreen';
import { getRoleAccess } from './roleAccess';

const Tab = createBottomTabNavigator<AppTabParamList>();
const WarehouseStack = createNativeStackNavigator<WarehouseStackParamList>();
const AreaStack = createNativeStackNavigator<AreaStackParamList>();
const SmtStack = createNativeStackNavigator<SmtStackParamList>();
const QaAssyStack = createNativeStackNavigator<QaAssyStackParamList>();
const DeliveryStack = createNativeStackNavigator<DeliveryStackParamList>();
const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();

function WarehouseNavigator() {
  return (
    <WarehouseStack.Navigator
      initialRouteName="WarehouseHome"
      screenOptions={{ headerShown: false }}
    >
      <WarehouseStack.Screen name="WarehouseHome" component={WarehouseScreen} />
      <WarehouseStack.Screen name="StockIn" component={StockInScreen} />
      <WarehouseStack.Screen name="StockOut" component={StockOutScreen} />
      <WarehouseStack.Screen
        name="PartAcceptance"
        component={PartAcceptanceScreen}
      />
      <WarehouseStack.Screen name="ReprintStk" component={ReprintStkScreen} />
    </WarehouseStack.Navigator>
  );
}

function AreaNavigator() {
  return (
    <AreaStack.Navigator screenOptions={{ headerShown: false }}>
      <AreaStack.Screen name="AreaHome" component={AreaScreen} />
      <AreaStack.Screen
        name="WarehouseDashboard"
        component={AreaWarehouseDashboard}
      />
      {/* Register - disabled, moved to SMT Part Register */}
      {/* <AreaStack.Screen name="Register" component={RegisterScreen} /> */}
      <AreaStack.Screen name="StockIn" component={StockInScreen} />
      <AreaStack.Screen name="StockOut" component={StockOutScreen} />
      <AreaStack.Screen
        name="PartAcceptance"
        component={PartAcceptanceScreen}
      />
      <AreaStack.Screen name="ReprintStk" component={ReprintStkScreen} />
      <AreaStack.Screen name="SmtDashboard" component={AreaSmtDashboard} />
      <AreaStack.Screen name="SmtHome" component={AreaSmtDashboard} />
      <AreaStack.Screen name="PartRegister" component={PartRegisterScreen} />
      <AreaStack.Screen name="PartChanging" component={PartChangingScreen} />
      <AreaStack.Screen
        name="ConfirmPart"
        component={ConfirmPartScreen}
      />
      <AreaStack.Screen name="Finish" component={FinishScreen} />
      <AreaStack.Screen name="SmtAcceptance" component={SmtAcceptanceScreen} />
      <AreaStack.Screen name="QaAssyHome" component={QaAssyHomeScreen} />
      <AreaStack.Screen name="QaRegister" component={QaRegisterScreen} />
      <AreaStack.Screen name="QaAddPart" component={QaAddPartScreen} />
      <AreaStack.Screen name="QaFinish" component={QaFinishScreen} />
      <AreaStack.Screen name="QaAcceptance" component={QaAcceptanceScreen} />
      <AreaStack.Screen name="DeliveryHome" component={DeliveryScreen} />
    </AreaStack.Navigator>
  );
}

function SmtNavigator() {
  return (
    <SmtStack.Navigator
      initialRouteName="SmtHome"
      screenOptions={{ headerShown: false }}
    >
      <SmtStack.Screen name="SmtHome" component={SmtHomeScreen} />
      <SmtStack.Screen name="PartRegister" component={PartRegisterScreen} />
      <SmtStack.Screen name="PartChanging" component={PartChangingScreen} />
      <SmtStack.Screen
        name="ConfirmPart"
        component={ConfirmPartScreen}
      />
      <SmtStack.Screen name="Finish" component={FinishScreen} />
      <SmtStack.Screen name="SmtAcceptance" component={SmtAcceptanceScreen} />
    </SmtStack.Navigator>
  );
}

function QaAssyNavigator() {
  return (
    <QaAssyStack.Navigator
      initialRouteName="QaAssyHome"
      screenOptions={{ headerShown: false }}
    >
      <QaAssyStack.Screen name="QaAssyHome" component={QaAssyHomeScreen} />
      <QaAssyStack.Screen name="QaRegister" component={QaRegisterScreen} />
      <QaAssyStack.Screen name="QaAddPart" component={QaAddPartScreen} />
      <QaAssyStack.Screen name="QaFinish" component={QaFinishScreen} />
      <QaAssyStack.Screen name="QaAcceptance" component={QaAcceptanceScreen} />
    </QaAssyStack.Navigator>
  );
}

function DeliveryNavigator() {
  return (
    <DeliveryStack.Navigator
      initialRouteName="DeliveryHome"
      screenOptions={{ headerShown: false }}
    >
      <DeliveryStack.Screen name="DeliveryHome" component={DeliveryScreen} />
    </DeliveryStack.Navigator>
  );
}

function ProfileNavigator() {
  return (
    <ProfileStack.Navigator
      screenOptions={{
        headerTitleAlign: 'center',
      }}
    >
      <ProfileStack.Screen
        name="ProfileHome"
        component={ProfileScreen}
        options={{
          title: 'Profile',
          headerShown: true,
        }}
      />
      <ProfileStack.Screen
        name="AccountDetail"
        component={AccountDetailScreen}
        options={{
          title: 'Detail Akun',
          headerShown: true,
          headerBackTitle: 'Kembali',
        }}
      />
      <ProfileStack.Screen
        name="Settings"
        component={SettingsHomeScreen}
        options={{
          title: 'Pengaturan',
          headerShown: true,
        }}
      />
      <ProfileStack.Screen
        name="ChangeIPAddress"
        component={SettingsScreen}
        options={{
          title: 'Change IP Address',
          headerShown: true,
          headerBackTitle: 'Kembali',
        }}
      />
      <ProfileStack.Screen
        name="OtaSettings"
        component={OtaSettingsScreen}
        options={{
          title: 'Server OTA',
          headerShown: true,
          headerBackTitle: 'Kembali',
        }}
      />
      <ProfileStack.Screen
        name="UpdateHistory"
        component={UpdateHistoryScreen}
        options={{
          title: 'History Pembaruan',
          headerShown: true,
          headerBackTitle: 'Kembali',
        }}
      />
    </ProfileStack.Navigator>
  );
}

const AppNavigator: React.FC = () => {
  const { user } = useAuth();
  const access = getRoleAccess(user?.role);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      {access.dashboard && (
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{
            title: 'Dashboard',
            tabBarIcon: DashboardIcon,
          }}
        />
      )}

      {access.area && (
        <Tab.Screen
          name="Area"
          component={AreaNavigator}
          options={{
            title: 'Area',
            tabBarIcon: AreaIcon,
          }}
        />
      )}

      {access.warehouse && (
        <Tab.Screen
          name="Warehouse"
          component={WarehouseNavigator}
          options={{
            title: 'Warehouse',
            tabBarIcon: WarehouseTabIcon,
          }}
        />
      )}

      {access.smt && (
        <Tab.Screen
          name="SMT"
          component={SmtNavigator}
          options={{
            title: 'SMT',
            tabBarIcon: SmtTabIcon,
          }}
        />
      )}

      {access.qaAssy && (
        <Tab.Screen
          name="QAAssy"
          component={QaAssyNavigator}
          options={{
            title: 'QA & Assy',
            tabBarIcon: QaAssyTabIcon,
          }}
        />
      )}

      {access.delivery && (
        <Tab.Screen
          name="Delivery"
          component={DeliveryNavigator}
          options={{
            title: 'Delivery',
            tabBarIcon: DeliveryTabIcon,
          }}
        />
      )}

      <Tab.Screen
        name="Profile"
        component={ProfileNavigator}
        options={{
          title: 'Profile',
          tabBarIcon: ProfileIcon,
          headerShown: false,
        }}
      />
    </Tab.Navigator>
  );
};

export default AppNavigator;
