import React from 'react';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { AppTabParamList } from '../../../types';
import { useAuth } from '../../../hooks/useAuth';
import AdminDashboard from './AdminDashboard';
import SuperAdminDashboard from './SuperAdminDashboard';
import WarehouseDashboard from './WarehouseDashboard';
import SmtDashboard from './SmtDashboard';
import { APP_ROLES, normalizeRole } from '../../../navigation/roleAccess';

type Props = {
  navigation: BottomTabNavigationProp<AppTabParamList, 'Dashboard'>;
};

/**
 * Role-based dashboard router.
 * Renders the appropriate dashboard according to the authenticated user's role.
 */
const DashboardScreen: React.FC<Props> = ({ navigation }) => {
  const { user } = useAuth();
  const role = normalizeRole(user?.role);

  switch (role) {
    case APP_ROLES.superadmin:
      return (
        <SuperAdminDashboard
          navigation={navigation}
          headerVariant="superadmin"
        />
      );
    case APP_ROLES.ppic:
      return (
        <SuperAdminDashboard navigation={navigation} headerVariant="ppic" />
      );
    case APP_ROLES.warehouse:
    case APP_ROLES.warehouseLeader:
      return <WarehouseDashboard navigation={navigation} />;
    case APP_ROLES.smt:
      return <SmtDashboard navigation={navigation} />;
    case APP_ROLES.admin:
      return <AdminDashboard navigation={navigation} />;
    default:
      return null;
  }
};

export default DashboardScreen;
