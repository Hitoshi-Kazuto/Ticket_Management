import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '../context/AuthContext';

import LoginScreen from '../screens/LoginScreen';
import TicketListScreen from '../screens/TicketListScreen';
import TicketDetailScreen from '../screens/TicketDetailScreen';
import CreateTicketScreen from '../screens/CreateTicketScreen';
import ClosedTicketsScreen from '../screens/ClosedTicketsScreen';
import AssignStaffScreen from '../screens/AssignStaffScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// ── Main bottom tab navigator ─────────────────────────────────────────────────
const MainTabs = () => {
  const { user } = useAuth();
  const isHelpdesk = user?.role === 'Helpdesk';

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Tickets: focused ? 'ticket' : 'ticket-outline',
            'Closed Tickets': focused ? 'archive' : 'archive-outline',
            'Assign Staff': focused ? 'people' : 'people-outline',
            Profile: focused ? 'person' : 'person-outline',
          };
          return <Ionicons name={icons[route.name] || 'ellipse'} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#3b82f6',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: {
          height: 65,
          paddingBottom: 10,
          paddingTop: 6,
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderTopColor: '#f3f4f6',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 10,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle: { backgroundColor: '#fff' },
        headerTitleStyle: { fontSize: 17, fontWeight: '800', color: '#111827' },
        headerShadowVisible: false,
        headerTintColor: '#3b82f6',
      })}
    >
      <Tab.Screen
        name="Tickets"
        component={TicketListScreen}
        options={{ title: 'Active Tickets', headerTitle: 'Active Tickets' }}
      />
      <Tab.Screen
        name="Closed Tickets"
        component={ClosedTicketsScreen}
        options={{ title: 'Closed', headerTitle: 'Closed & Withdrawn' }}
      />
      {isHelpdesk && (
        <Tab.Screen
          name="Assign Staff"
          component={AssignStaffScreen}
          options={{ title: 'Assign', headerTitle: 'Assign Staff' }}
        />
      )}
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profile', headerTitle: 'My Profile' }}
      />
    </Tab.Navigator>
  );
};

// ── Root stack navigator ───────────────────────────────────────────────────────
const AppNavigator = () => {
  const { token, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#eff6ff' }}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#fff' },
          headerTitleStyle: { fontSize: 17, fontWeight: '800', color: '#111827' },
          headerShadowVisible: false,
          headerTintColor: '#3b82f6',
        }}
      >
        {!token ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen
              name="TicketDetail"
              component={TicketDetailScreen}
              options={({ route }) => ({
                title: `#${route.params?.ticket?.ticket_id || ''}`,
                headerTitle: 'Ticket Details',
              })}
            />
            <Stack.Screen
              name="CreateTicket"
              component={CreateTicketScreen}
              options={{ headerTitle: 'New Ticket' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
