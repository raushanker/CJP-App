import React from 'react';
import { Image, View } from 'react-native';

interface QRCodeWrapperProps {
  value: string;
  size?: number;
  color?: string;
  backgroundColor?: string;
}

export const QRCodeWrapper: React.FC<QRCodeWrapperProps> = ({
  value,
  size = 110,
}) => {
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(value)}&color=ffffff&bgcolor=1a1a1a`;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1A1A1A', borderRadius: 8, padding: 8 }}>
      <Image
        source={{ uri: qrUrl }}
        style={{ width: size - 16, height: size - 16 }}
        resizeMode="contain"
      />
    </View>
  );
};

export default QRCodeWrapper;
