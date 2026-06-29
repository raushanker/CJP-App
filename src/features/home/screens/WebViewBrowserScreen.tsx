import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Alert, Linking, TouchableOpacity } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { SafeAreaView, AppHeader } from '../../../shared/components';
import { useAppTheme } from '../../../core/theme';

const WebViewBrowserScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const theme = useAppTheme();
  const { url, title } = route.params || {};
  const [loading, setLoading] = useState(true);

  if (!url) {
    navigation.goBack();
    return null;
  }

  const handleOpenExternal = () => {
    Linking.openURL(url);
  };

  const rightActions = (
    <TouchableOpacity 
      onPress={handleOpenExternal} 
      style={{ padding: 8, marginRight: 8 }} 
      activeOpacity={0.6}
      hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
    >
      <Ionicons name="open-outline" size={24} color="#FFF" />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <AppHeader title={title || 'Browser'} showBack rightActions={rightActions} />
      <View style={styles.webviewContainer}>
        {loading && (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        )}
        <WebView 
          source={{ uri: url }} 
          style={styles.webview}
          onLoadEnd={() => setLoading(false)}
          cacheEnabled={true}
          domStorageEnabled={true}
          javaScriptEnabled={true}
          startInLoadingState={true}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  webviewContainer: {
    flex: 1,
    position: 'relative',
  },
  webview: {
    flex: 1,
  },
  loaderContainer: {
    position: 'absolute',
    top: 0, bottom: 0, left: 0, right: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    zIndex: 1,
  }
});

export default WebViewBrowserScreen;
