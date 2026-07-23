import { InterstitialAd, TestIds } from 'react-native-google-mobile-ads';

// Use Test ID in development to prevent accidental invalid clicks and policy violations
export const INTERSTITIAL_AD_UNIT_ID = __DEV__ 
  ? TestIds.INTERSTITIAL 
  : 'ca-app-pub-3223529063688568/4066576354';

export const BANNER_AD_UNIT_ID = __DEV__
  ? TestIds.BANNER
  : 'ca-app-pub-3223529063688568/3491861287';

let interstitial: InterstitialAd | null = null;

export const preloadInterstitialAd = () => {
  if (interstitial) return interstitial;

  interstitial = InterstitialAd.createForAdRequest(INTERSTITIAL_AD_UNIT_ID, {
    requestNonPersonalizedAdsOnly: true,
  });
  
  interstitial.load();
  return interstitial;
};

export const getInterstitialAd = () => interstitial;

export const resetInterstitialAd = () => {
  interstitial = null;
};
