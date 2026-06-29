import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ImageViewing from 'react-native-image-viewing';

interface ImageViewerProps {
  images: string[];
  imageIndex: number;
  visible: boolean;
  onRequestClose: () => void;
}

/**
 * Custom header component for the fullscreen viewer.
 * Positions the close button BELOW the status bar using safe area insets,
 * while keeping the image itself behind the status bar (fully fullscreen).
 */
const CloseHeader: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 4 }]}>
      <Pressable
        onPress={onClose}
        style={styles.closeBtn}
        hitSlop={16}
      >
        <Ionicons name="close" size={24} color="#fff" />
      </Pressable>
    </View>
  );
};

export const ImageViewer: React.FC<ImageViewerProps> = ({
  images,
  imageIndex,
  visible,
  onRequestClose,
}) => {
  if (!images || images.length === 0) return null;

  const formattedImages = images.map((uri) => ({ uri }));

  return (
    <ImageViewing
      images={formattedImages}
      imageIndex={imageIndex}
      visible={visible}
      onRequestClose={onRequestClose}
      swipeToCloseEnabled={true}
      doubleTapToZoomEnabled={true}
      delayLongPress={200}
      HeaderComponent={({ imageIndex: _i }) => (
        <CloseHeader onClose={onRequestClose} />
      )}
    />
  );
};

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    zIndex: 100,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
