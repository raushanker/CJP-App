import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from '../components/SafeAreaView';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '../components';
import { makeStyles, useAppTheme } from '../../core/theme';

const ErrorScreen: React.FC = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const theme = useAppTheme();
  const styles = useStyles();

  const title = route.params?.title || 'Something went wrong';
  const message = route.params?.message || 'Please try again later.';
  const isNetwork = route.params?.isNetwork || false;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Ionicons 
          name={isNetwork ? 'wifi-outline' : 'warning-outline'} 
          size={100} 
          color={theme.colors.primary} 
          style={styles.icon}
        />
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.message}>{message}</Text>
        
        <Button 
          title="Go Back" 
          onPress={() => navigation.goBack()} 
          style={styles.button}
        />
      </View>
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.xl,
  },
  icon: {
    marginBottom: theme.spacing.lg,
  },
  title: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  message: {
    color: theme.colors.textSecondary,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: theme.spacing.xxl,
    lineHeight: 24,
  },
  button: {
    width: '100%',
    maxWidth: 300,
  },
}));

export default ErrorScreen;
