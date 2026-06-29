import React, {  useState } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native';

import { useNavigation } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { Header, Input, Button } from '../../../shared/components';

const CreatePetitionScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<any>();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [target, setTarget] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleCreate = () => {
    if (!title.trim() || !description.trim() || !target.trim()) {
      Alert.alert('Missing Fields', 'Please fill in all required fields.');
      return;
    }
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      Alert.alert('Petition Created!', 'Your petition is now live.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    }, 1500);
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header title="Create Petition" showBack onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            📢 Your petition will be reviewed and made public. Make sure it aligns with CJP's community guidelines.
          </Text>
        </View>

        <Input
          label="Petition Title *"
          value={title}
          onChangeText={setTitle}
          placeholder="A clear, compelling title for your petition"
          icon="document-text-outline"
        />
        <Input
          label="Description *"
          value={description}
          onChangeText={setDescription}
          placeholder="Describe the issue, why it matters, and what change you want..."
          multiline
          style={{ minHeight: 160 }}
        />
        <Input
          label="Signature Target *"
          value={target}
          onChangeText={setTarget}
          placeholder="e.g. 10000"
          icon="people-outline"
        />

        <View style={styles.tipBox}>
          <Text style={styles.tipTitle}>💡 Tips for a successful petition:</Text>
          {[
            'Use a specific, actionable title',
            'Explain the problem clearly',
            'Set a realistic signature target',
            'Share on social media after launching',
          ].map((tip, idx) => (
            <Text key={idx} style={styles.tipItem}>• {tip}</Text>
          ))}
        </View>

        <Button
          title={isLoading ? 'Creating...' : 'Create Petition'}
          onPress={handleCreate}
          variant="primary"
          loading={isLoading}
          size="lg"
        />
      </ScrollView>
    </SafeAreaView>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xxl, gap: theme.spacing.md },
  infoCard: {
    backgroundColor: theme.colors.primary + '15', borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.primary + '33', padding: theme.spacing.md,
  },
  infoText: { color: theme.colors.text, fontSize: 13, lineHeight: 20 },
  tipBox: {
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md, gap: theme.spacing.xs,
  },
  tipTitle: { color: theme.colors.text, fontWeight: '600', fontSize: 14, marginBottom: theme.spacing.xs },
  tipItem: { color: theme.colors.textSecondary, fontSize: 13, lineHeight: 20 },
}));

export default CreatePetitionScreen;
