import React from 'react';
import { Modal, View, Image, TouchableOpacity, StyleSheet, Text, ScrollView, useWindowDimensions } from 'react-native';

interface ImageViewerProps {
  images: string[];
  imageIndex: number;
  visible: boolean;
  onRequestClose: () => void;
}

export const ImageViewer: React.FC<ImageViewerProps> = ({ images, imageIndex, visible, onRequestClose }) => {
  const { width } = useWindowDimensions();
  
  if (!images || images.length === 0 || !visible) return null;

  return (
    <Modal visible={visible} transparent={true} onRequestClose={onRequestClose}>
      <View style={styles.container}>
        <TouchableOpacity style={styles.closeButton} onPress={onRequestClose}>
          <Text style={styles.closeText}>Close</Text>
        </TouchableOpacity>
        
        <ScrollView 
          horizontal 
          pagingEnabled 
          contentOffset={{ x: imageIndex * width, y: 0 }} 
          style={styles.scroll}
        >
          {images.map((uri, index) => (
            <View key={index} style={[styles.imageContainer, { width }]}>
              <Image source={{ uri }} style={styles.image} resizeMode="contain" />
            </View>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    flex: 1,
    width: '100%',
  },
  imageContainer: {
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '80%',
  },
  closeButton: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
    padding: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 8,
  },
  closeText: {
    color: 'white',
    fontWeight: 'bold',
  }
});
