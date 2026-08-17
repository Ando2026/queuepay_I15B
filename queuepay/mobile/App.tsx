import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import QueueScreen from './src/screens/QueueScreen';
import MyTicketScreen from './src/screens/MyTicketScreen';
import MainTabs from './src/navigation/MainTabs';
import IncomingCallOverlay from './src/components/IncomingCallOverlay';
import { ActivityIndicator, View } from 'react-native';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3ECDD' }}>
        <ActivityIndicator size="large" color="#E7A253" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!isAuthenticated ? (
        <>
          <Stack.Screen name="Login">{(props: any) => <LoginScreen {...props} />}</Stack.Screen>
          <Stack.Screen name="Register">{(props: any) => <RegisterScreen {...props} />}</Stack.Screen>
        </>
      ) : (
        <>
          <Stack.Screen name="MainTabs" component={MainTabs} />
          <Stack.Screen name="Queue">{(props: any) => <QueueScreen {...props} />}</Stack.Screen>
          <Stack.Screen name="MyTicket">{(props: any) => <MyTicketScreen {...props} />}</Stack.Screen>
        </>
      )}
    </Stack.Navigator>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
      <IncomingCallOverlay />
    </AuthProvider>
  );
};

export default App;