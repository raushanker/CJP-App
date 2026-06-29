const fs = require('fs');

function cleanFile(file) {
  let code = fs.readFileSync(file, 'utf8');
  
  // Remove all the stray "TouchableOpacity," that were injected at the start of lines
  code = code.replace(/  TouchableOpacity, /g, '');
  code = code.replace(/  TouchableOpacity,\n/g, '');
  
  if (!code.includes('import { Avatar }')) {
    code = code.replace("import {\nHeader } from '../../../shared/components/Header';", "import { Header } from '../../../shared/components/Header';\nimport { Avatar } from '../../../shared/components/Avatar';\nimport { UserName } from '../../../shared/components/UserName';");
    code = code.replace("import {\n  Header } from '../../../shared/components/Header';", "import { Header } from '../../../shared/components/Header';\nimport { Avatar } from '../../../shared/components/Avatar';\nimport { UserName } from '../../../shared/components/UserName';");
  }
  
  if (!code.includes('import { formatTimeAgo }')) {
    code = code.replace("import {\nmakeStyles, useAppTheme } from '../../../core/theme';", "import { makeStyles, useAppTheme } from '../../../core/theme';\nimport { formatTimeAgo } from '../../../core/utils';");
    code = code.replace("import {\n  makeStyles, useAppTheme } from '../../../core/theme';", "import { makeStyles, useAppTheme } from '../../../core/theme';\nimport { formatTimeAgo } from '../../../core/utils';");
  }
  
  fs.writeFileSync(file, code);
  console.log(`Cleaned imports in ${file}`);
}

cleanFile('src/features/campaigns/screens/CampaignDetailScreen.tsx');
