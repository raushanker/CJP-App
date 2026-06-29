// Native Firebase implementation
import { getCrashlytics, setCrashlyticsCollectionEnabled, recordError as firebaseRecordError } from '@react-native-firebase/crashlytics';

export const recordError = (crashlytics: any, error: any) => {
  firebaseRecordError(crashlytics, error);
};

export { getCrashlytics, setCrashlyticsCollectionEnabled };
