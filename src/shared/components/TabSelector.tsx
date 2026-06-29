import React from 'react';
import {
  Pressable, ScrollView, StyleSheet, Text,
  type StyleProp, type ViewStyle,
} from 'react-native';
import { makeStyles, useAppTheme } from '../../core/theme';
import { useTranslation } from '../../core/i18n';

export interface TabSelectorProps {
  tabs: string[];
  activeTab: string;
  onTabChange: (tab: string) => void;
  style?: StyleProp<ViewStyle>;
}

export const TabSelector: React.FC<TabSelectorProps> = ({
  tabs, activeTab, onTabChange, style,
}) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { t } = useTranslation();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.contentContainer, style]}
      style={styles.scrollView}
    >
      {tabs.map((tab) => {
        const isActive = tab === activeTab;
        return (
          <Pressable
            key={tab}
            onPress={() => onTabChange(tab)}
            style={[
              styles.tab,
              isActive ? styles.activeTab : styles.inactiveTab,
            ]}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
          >
            <Text style={[styles.tabText, isActive ? styles.activeText : styles.inactiveText]}>
              {t(tab)}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  scrollView: { flexGrow: 0 },
  contentContainer: { flexDirection: 'row', paddingHorizontal: theme.spacing.md, gap: theme.spacing.sm, paddingVertical: theme.spacing.sm },
  tab: {
    paddingHorizontal: theme.spacing.lg, 
    paddingVertical: 12,
    borderRadius: theme.borderRadius.full,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  activeTab: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary, shadowColor: theme.colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 4 },
  inactiveTab: { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
  pressed: { opacity: 0.7 },
  tabText: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  activeText: { color: '#FFFFFF' },
  inactiveText: { color: theme.colors.textSecondary },
}));

export default TabSelector;
