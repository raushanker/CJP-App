import os
import re

TARGET_DIR = 'src/features'

def process_file(filepath):
    with open(filepath, 'r') as f:
        content = f.read()

    # Revert SafeAreaView injection
    content = content.replace("<SafeAreaView style={[styles.container, { backgroundColor: theme.colors.primary }]} edges={['top']}>\n      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>", "<SafeAreaView style={styles.container}>")
    
    # Also in case fix_quotes wasn't run on some:
    content = content.replace("<SafeAreaView style={[styles.container, { backgroundColor: theme.colors.primary }]} edges={[\\'top\\']}>\n      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>", "<SafeAreaView style={styles.container}>")

    content = content.replace("</View>\n    </SafeAreaView>", "</SafeAreaView>")
    content = content.replace("</View>\n</SafeAreaView>", "</SafeAreaView>")
    
    # Revert headerTitle color hack
    content = re.sub(
        r',\s*color:\s*"#FFFFFF"\s*}',
        r' }',
        content
    )
    
    # Revert generic header backgrounds
    content = re.sub(
        r'(header:\s*{[^}]*?)backgroundColor:\s*theme\.colors\.primary,',
        r'\1backgroundColor: theme.colors.background,',
        content
    )
    content = re.sub(
        r'(header:\s*{[^}]*?)borderBottomColor:\s*theme\.colors\.primary,',
        r'\1borderBottomColor: theme.colors.border,',
        content
    )
    content = re.sub(
        r'(headerTitle:\s*{[^}]*?)color:\s*"#FFFFFF",',
        r'\1color: theme.colors.text,',
        content
    )

    with open(filepath, 'w') as f:
        f.write(content)

for root, _, files in os.walk(TARGET_DIR):
    for file in files:
        if file.endswith('.tsx'):
            process_file(os.path.join(root, file))

