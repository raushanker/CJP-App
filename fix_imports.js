const fs = require('fs');

function fixFile(file) {
  let code = fs.readFileSync(file, 'utf8');
  
  if (!code.includes('import { Avatar }')) {
    code = code.replace("import { Header } from '../../../shared/components/Header';", "import { Header } from '../../../shared/components/Header';\nimport { Avatar } from '../../../shared/components/Avatar';\nimport { UserName } from '../../../shared/components/UserName';");
  }
  
  if (!code.includes('import { formatTimeAgo }')) {
    code = code.replace("import { makeStyles, useAppTheme } from '../../../core/theme';", "import { makeStyles, useAppTheme } from '../../../core/theme';\nimport { formatTimeAgo } from '../../../core/utils';");
  }
  
  if (!code.includes('TouchableOpacity,')) {
    code = code.replace("import {", "import { TouchableOpacity,");
  }
  
  // Fix AlertButton
  code = code.replace("options.push({ text: 'Cancel', style: 'cancel' });", "options.push({ text: 'Cancel', style: 'cancel' as const });");
  
  fs.writeFileSync(file, code);
  console.log(`Fixed imports in ${file}`);
}

fixFile('src/features/events/screens/EventDetailScreen.tsx');
fixFile('src/features/campaigns/screens/CampaignDetailScreen.tsx');

