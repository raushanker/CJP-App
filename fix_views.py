import os

FILES_TO_FIX = [
    'src/features/admin/screens/AdminDashboardScreen.tsx',
    'src/features/create/screens/CreateScreen.tsx',
    'src/features/events/screens/EventsScreen.tsx',
    'src/features/petitions/screens/PetitionsScreen.tsx',
    'src/features/profile/screens/ProfileScreen.tsx',
    'src/features/volunteer/screens/VolunteerScreen.tsx'
]

for filepath in FILES_TO_FIX:
    if os.path.exists(filepath):
        with open(filepath, 'r') as f:
            content = f.read()
        
        # Add back </View> before </SafeAreaView>
        content = content.replace("    </SafeAreaView>", "      </View>\n    </SafeAreaView>")
        # Some might not have spaces:
        # but let's just do it broadly:
        if "    </SafeAreaView>" not in content:
             content = content.replace("</SafeAreaView>", "</View>\n</SafeAreaView>")
        
        # In ProfileScreen there are two errors, meaning we might need two </View> or we just need one if we replace global?
        # Actually, replacing all `</SafeAreaView>` with `</View>\n</SafeAreaView>` will add one.
        # Let's see how many missing Views there are.

        with open(filepath, 'w') as f:
            f.write(content)

