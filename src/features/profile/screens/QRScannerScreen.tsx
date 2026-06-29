import React, { useState, useEffect } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import { View, Text, StyleSheet, Alert } from 'react-native';
import { Camera, CameraView } from 'expo-camera';

import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { Button, Header } from '../../../shared/components';

const QRScannerScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();
  
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [scannedData, setScannedData] = useState<any>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  const handleBarCodeScanned = ({ type, data }: { type: string; data: string }) => {
    setScanned(true);
    try {
      const parsedData = JSON.parse(data);
      // Validate it's a CJP membership QR
      if (parsedData.memberId && parsedData.email) {
        setScannedData(parsedData);
      } else {
        Alert.alert('Invalid QR Code', 'This is not a valid CJP Membership QR code.');
      }
    } catch (e) {
      Alert.alert('Invalid Format', 'Could not read QR code data.');
    }
  };

  const resetScanner = () => {
    setScanned(false);
    setScannedData(null);
  };

  if (hasPermission === null) {
    return <View style={styles.center}><Text style={{color: theme.colors.text}}>Requesting camera permission...</Text></View>;
  }
  if (hasPermission === false) {
    return <View style={styles.center}><Text style={{color: theme.colors.error}}>No access to camera</Text></View>;
  }

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header title="Verify Member" showBack onBack={() => navigation.goBack()} />

      {!scannedData ? (
        <View style={styles.scannerContainer}>
          <CameraView
            onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
            barcodeScannerSettings={{
              barcodeTypes: ["qr"],
            }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.overlay}>
            <View style={styles.scanFrame} />
            <Text style={styles.scanText}>Position QR Code within the frame</Text>
          </View>
          {scanned && (
            <Button title="Tap to Scan Again" onPress={() => setScanned(false)} style={styles.scanAgainBtn} />
          )}
        </View>
      ) : (
        <View style={styles.resultContainer}>
          <Ionicons name="checkmark-circle" size={80} color={theme.colors.success} />
          <Text style={styles.successTitle}>Member Verified!</Text>
          
          <View style={styles.detailsCard}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Member ID</Text>
              <Text style={styles.detailValue}>{scannedData.memberId}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Name</Text>
              <Text style={styles.detailValue}>{scannedData.name}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Email</Text>
              <Text style={styles.detailValue}>{scannedData.email}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Phone</Text>
              <Text style={styles.detailValue}>{scannedData.phone}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Location</Text>
              <Text style={styles.detailValue}>{scannedData.district}, {scannedData.state}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>DOB</Text>
              <Text style={styles.detailValue}>{scannedData.dob}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Member Since</Text>
              <Text style={styles.detailValue}>{scannedData.memberSince}</Text>
            </View>
          </View>

          <Button title="Scan Another" onPress={resetScanner} style={{ width: '100%', marginTop: theme.spacing.xl }} />
        </View>
      )}
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  scannerContainer: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: theme.colors.primary,
    backgroundColor: 'transparent',
  },
  scanText: {
    color: '#FFF',
    marginTop: theme.spacing.xl,
    fontSize: 16,
    fontWeight: '500',
  },
  scanAgainBtn: {
    position: 'absolute',
    bottom: 50,
    alignSelf: 'center',
  },
  resultContainer: {
    flex: 1,
    padding: theme.spacing.xl,
    alignItems: 'center',
  },
  successTitle: {
    ...theme.typography.heading2,
    color: theme.colors.success,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  detailsCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.md,
    width: '100%',
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  detailLabel: {
    color: theme.colors.textSecondary,
    fontSize: 14,
  },
  detailValue: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '500',
  },
}));

export default QRScannerScreen;
