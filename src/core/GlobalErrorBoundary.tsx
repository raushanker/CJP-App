import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getCrashlytics, recordError } from './nativeFirebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class GlobalErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log the error to Crashlytics
    recordError(getCrashlytics(), error);
    console.error('Uncaught error:', error, errorInfo);
  }

  handleRestart = () => {
    // For a real production app, RN Restart package might be needed.
    // For now, we clear the error state to attempt re-render or instruct the user to restart.
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.container}>
          <View style={styles.content}>
            <Ionicons name="warning-outline" size={100} color="#FF6B2C" style={styles.icon} />
            <Text style={styles.title}>Oops! Something went wrong.</Text>
            <Text style={styles.message}>
              We've been notified about this issue and are working to fix it.
            </Text>
            
            {/* Show error message in dev mode for easier debugging */}
            {__DEV__ && this.state.error && (
              <Text style={styles.devError}>{this.state.error.toString()}</Text>
            )}

            <TouchableOpacity style={styles.button} onPress={this.handleRestart}>
              <Text style={styles.buttonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0B0B', // Using dark theme background
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  icon: {
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 16,
    textAlign: 'center',
  },
  message: {
    fontSize: 16,
    color: '#AFAFAF',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  devError: {
    fontSize: 12,
    color: '#FF6B2C',
    textAlign: 'center',
    marginBottom: 32,
    padding: 16,
    backgroundColor: 'rgba(255, 107, 44, 0.1)',
    borderRadius: 8,
  },
  button: {
    backgroundColor: '#FF6B2C',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 30,
    width: '100%',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
