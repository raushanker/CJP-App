import React from 'react';
import { View, ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '../../core/theme';

export interface SafeAreaViewProps extends ViewProps {
  edges?: ('top' | 'right' | 'bottom' | 'left')[];
}

export const SafeAreaView: React.FC<SafeAreaViewProps> = ({ style, children, edges = ['top', 'bottom', 'left', 'right'], ...props }) => {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  
  return (
    <View 
      style={[{ 
        flex: 1, 
        backgroundColor: theme.colors.background,
        paddingTop: edges.includes('top') ? Math.max(insets.top, 0) : 0,
        paddingBottom: edges.includes('bottom') ? Math.max(insets.bottom, 0) : 0,
        paddingLeft: edges.includes('left') ? Math.max(insets.left, 0) : 0,
        paddingRight: edges.includes('right') ? Math.max(insets.right, 0) : 0,
      }, style]} 
      {...props}
    >
      {children}
    </View>
  );
};

export default SafeAreaView;
