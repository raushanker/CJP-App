import React, { useCallback, useState } from 'react';
import YoutubeIframe from 'react-native-youtube-iframe';
import * as ScreenOrientation from 'expo-screen-orientation';
import { Platform, View, LayoutChangeEvent } from 'react-native';

interface YoutubePlayerProps {
  height?: number;
  videoId: string;
}

export const YoutubePlayer: React.FC<YoutubePlayerProps> = ({ height = 200, videoId }) => {
  const [containerWidth, setContainerWidth] = useState<number | undefined>(undefined);

  const onFullScreenChange = useCallback((isFullScreen: boolean) => {
    if (Platform.OS === 'web') return;
    
    if (isFullScreen) {
      ScreenOrientation.unlockAsync();
    } else {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    }
  }, []);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width } = event.nativeEvent.layout;
    if (width > 0 && width !== containerWidth) {
      setContainerWidth(width);
    }
  };

  return (
    <View style={{ width: '100%', height, backgroundColor: 'black' }} onLayout={handleLayout}>
      {containerWidth ? (
        <YoutubeIframe 
          width={containerWidth}
          height={height} 
          videoId={videoId} 
          onFullScreenChange={onFullScreenChange}
          initialPlayerParams={{
            modestbranding: 1,
            rel: 0,
            iv_load_policy: 3,
            color: 'white'
          }}
          webViewProps={{
            androidLayerType: 'hardware',
            androidHardwareAccelerationDisabled: false,
            containerStyle: { backgroundColor: 'black' },
          }}
          webViewStyle={{ backgroundColor: 'black' }} 
        />
      ) : null}
    </View>
  );
};

export default YoutubePlayer;
