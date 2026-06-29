import os
import re

TARGET_DIR = 'src/features'

def process_file(filepath):
    with open(filepath, 'r') as f:
        content = f.read()

    # If it's HomeScreen, fix logo and icons
    if 'HomeScreen.tsx' in filepath:
        # replace background in header
        content = re.sub(
            r'backgroundColor: theme\.colors\.background,',
            r'backgroundColor: theme.colors.primary,',
            content
        )
        content = re.sub(
            r'borderBottomColor: theme\.colors\.border,',
            r'borderBottomColor: theme.colors.primary,',
            content
        )
        # replace icon colors
        content = re.sub(
            r'<Ionicons name="search" size={22} color={theme\.colors\.text} />',
            r'<Ionicons name="search" size={22} color="#FFFFFF" />',
            content
        )
        content = re.sub(
            r'<Ionicons name="notifications" size={22} color={theme\.colors\.text} />',
            r'<Ionicons name="notifications" size={22} color="#FFFFFF" />',
            content
        )
        # fix safeareaview background if it isn't set, wait, SafeAreaView inherits from container
        # let's inject a safe area view specifically for header? Or better, just fix the header style
        # SafeAreaView uses theme.colors.background, but if we want the top part to be primary,
        # we can set SafeAreaView backgroundColor to primary, and then a wrapping View for the rest to be background.
        # But this might be too complex for a regex.
        # Alternatively, we can use <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.primary }} ...>
        content = re.sub(
            r'<SafeAreaView style={styles\.container} edges={\[\'top\'\]}>',
            r'<SafeAreaView style={[styles.container, { backgroundColor: theme.colors.primary }]} edges={[\'top\']}>\n      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>',
            content
        )
        # we need to close the extra View before </SafeAreaView>
        content = re.sub(
            r'</SafeAreaView>',
            r'</View>\n    </SafeAreaView>',
            content
        )
    
    # Generic replacement for basic headers in Campaigns, Events, Profile
    else:
        # If it has a standard header block:
        # header: {
        #   flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        #   paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.md,
        #   borderBottomWidth: 1, borderBottomColor: theme.colors.border,
        #   backgroundColor: theme.colors.background,
        # },
        content = re.sub(
            r'(header:\s*{[^}]*?)backgroundColor:\s*theme\.colors\.background,',
            r'\1backgroundColor: theme.colors.primary,',
            content
        )
        content = re.sub(
            r'(header:\s*{[^}]*?)borderBottomColor:\s*theme\.colors\.border,',
            r'\1borderBottomColor: theme.colors.primary,',
            content
        )
        content = re.sub(
            r'(headerTitle:\s*{[^}]*?)color:\s*theme\.colors\.text,?',
            r'\1color: "#FFFFFF",',
            content
        )
        # Set text color in headerTitle if it just inherits typography
        # Some are like headerTitle: { ...theme.typography.heading2, fontSize: 22 },
        # add color: '#FFFFFF'
        content = re.sub(
            r'(headerTitle:\s*{[^}]*?)(?=})',
            r'\1, color: "#FFFFFF" ',
            content
        )
        # For Settings and Profile, might have standard icons in the header
        content = re.sub(
            r'<Ionicons name="settings-outline" size={24} color={theme\.colors\.text} />',
            r'<Ionicons name="settings-outline" size={24} color="#FFFFFF" />',
            content
        )
        content = re.sub(
            r'<Ionicons name="log-out-outline" size={24} color={theme\.colors\.error} />',
            r'<Ionicons name="log-out-outline" size={24} color="#FFFFFF" />',
            content
        )

        # Same SafeAreaView trick
        if re.search(r'<SafeAreaView[^>]*>', content) and 'styles.header' in content:
             content = re.sub(
                r'(<SafeAreaView[^>]*style={styles\.container}[^>]*>)',
                r'\1\n      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>',
                content
             )
             content = re.sub(
                r'</SafeAreaView>',
                r'</View>\n    </SafeAreaView>',
                content
             )

    # Some screens use <Header /> from shared components.
    # The <Header /> component uses SafeAreaView inside itself? No, standard view.
    # We should update SafeAreaView wrapping the <Header />
    if '<Header ' in content and 'SafeAreaView' in content:
        if 'styles.container' in content:
             content = re.sub(
                r'(<SafeAreaView[^>]*style={styles\.container}[^>]*>)',
                r'<SafeAreaView style={[styles.container, { backgroundColor: theme.colors.primary }]} edges={[\'top\']}>\n      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>',
                content
             )
             content = re.sub(
                r'</SafeAreaView>',
                r'</View>\n    </SafeAreaView>',
                content
             )

    with open(filepath, 'w') as f:
        f.write(content)

for root, _, files in os.walk(TARGET_DIR):
    for file in files:
        if file.endswith('.tsx'):
            process_file(os.path.join(root, file))

