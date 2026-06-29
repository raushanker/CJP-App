import React from 'react';
import QRCode from 'react-native-qrcode-svg';

interface QRCodeWrapperProps {
  value: string;
  size?: number;
  color?: string;
  backgroundColor?: string;
}

export const QRCodeWrapper: React.FC<QRCodeWrapperProps> = ({
  value,
  size = 110,
  color = '#FFFFFF',
  backgroundColor = 'transparent',
}) => {
  return (
    <QRCode
      value={value}
      size={size}
      color={color}
      backgroundColor={backgroundColor}
    />
  );
};

export default QRCodeWrapper;
