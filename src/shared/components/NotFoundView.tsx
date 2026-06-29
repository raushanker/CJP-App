import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Button } from './Button';
import { useAppTheme } from '../../core/theme';
import { useTranslation } from '../../core/i18n';

interface NotFoundViewProps {
  title?: string;
  message?: string;
}

export const NotFoundView: React.FC<NotFoundViewProps> = ({ 
  title, 
  message 
}) => {
  const theme = useAppTheme();
  const navigation = useNavigation<any>();
  const { t } = useTranslation();

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.iconContainer}>
        <Ionicons name="document-text-outline" size={64} color={theme.colors.textSecondary} />
        <View style={[styles.badge, { backgroundColor: theme.colors.surface }]}>
          <Ionicons name="close-circle" size={32} color={theme.colors.error} />
        </View>
      </View>
      
      <Text style={[styles.title, { color: theme.colors.text }]}>
        {title || t('Not Found')}
      </Text>
      <Text style={[styles.message, { color: theme.colors.textSecondary }]}>
        {message || t('This content is not available or has been deleted.')}
      </Text>
      
      <Button 
        title={t('Go Back')} 
        onPress={() => {
          if (navigation.canGoBack()) {
            navigation.goBack();
          } else {
            navigation.navigate('Main', { screen: 'Home' });
          }
        }}
        style={styles.button}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  iconContainer: {
    marginBottom: 24,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    bottom: -8,
    right: -12,
    borderRadius: 20,
    padding: 2,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  button: {
    minWidth: 200,
  }
});
