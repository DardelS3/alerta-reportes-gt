import { Drawer } from 'expo-router/drawer';

import { AppDrawerContent } from '../../components/AppDrawerContent';

export default function DrawerLayout() {
  return (
    <Drawer
      drawerContent={(props) => <AppDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: 'front',
        drawerStyle: { width: 288 },
      }}
    >
      <Drawer.Screen name="index" options={{ title: 'Mapa' }} />
      <Drawer.Screen name="reports" options={{ title: 'Mis reportes' }} />
      <Drawer.Screen name="emergencias" options={{ title: 'Emergencias' }} />
      <Drawer.Screen name="acerca" options={{ title: 'Acerca de' }} />
    </Drawer>
  );
}
