const fs = require('fs');

function fixFile(file) {
  let code = fs.readFileSync(file, 'utf8');
  
  // Fix missing </View> for ListHeaderComponent
  code = code.replace(
    /<\/View>\n        }\n        ListEmptyComponent=/g,
    "</View>\n          </View>\n        }\n        ListEmptyComponent="
  );
  
  fs.writeFileSync(file, code);
  console.log(`Fixed ${file}`);
}

fixFile('src/features/events/screens/EventDetailScreen.tsx');
fixFile('src/features/campaigns/screens/CampaignDetailScreen.tsx');
