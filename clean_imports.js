const fs = require('fs');

function cleanFile(file) {
  let code = fs.readFileSync(file, 'utf8');
  
  // The bad string that got inserted everywhere instead of `import {`
  const badString = `import {
  TextInput,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ListRenderItemInfo,`;

  // We want to replace the bad string WITH `import {` except for the FIRST occurrence, 
  // but wait! Even the first occurrence is now:
  // import {
  //   TextInput,
  //   KeyboardAvoidingView,
  //   Platform,
  //   FlatList,
  //   ListRenderItemInfo, SafeAreaView } from '../../../shared/components/SafeAreaView';

  // Let's just remove the block:
  // "  TextInput,\n  KeyboardAvoidingView,\n  Platform,\n  FlatList,\n  ListRenderItemInfo,"
  // Wait, no, it's safer to just replace it all.
  
  const badInsert = `  TextInput,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ListRenderItemInfo, `;
  
  code = code.split(badInsert).join('');
  
  const badInsert2 = `  TextInput,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  ListRenderItemInfo,\n`;

  code = code.split(badInsert2).join('');
  
  // Now add the proper imports at the top
  if (!code.includes('import { TextInput, KeyboardAvoidingView, Platform, FlatList, ListRenderItemInfo } from \'react-native\';')) {
    code = `import { TextInput, KeyboardAvoidingView, Platform, FlatList, ListRenderItemInfo } from 'react-native';\n` + code;
  }
  
  fs.writeFileSync(file, code);
  console.log(`Cleaned ${file}`);
}

cleanFile('src/features/events/screens/EventDetailScreen.tsx');
cleanFile('src/features/campaigns/screens/CampaignDetailScreen.tsx');
