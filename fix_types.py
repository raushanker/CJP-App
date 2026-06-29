import os

files_to_fix = [
    'src/features/profile/screens/QRScannerScreen.tsx',
    'src/shared/components/PostCard.tsx'
]

for file_path in files_to_fix:
    if os.path.exists(file_path):
        with open(file_path, 'r') as f:
            content = f.read()
        
        # Replace ...StyleSheet.absoluteFillObject with ...StyleSheet.absoluteFill
        content = content.replace('...StyleSheet.absoluteFillObject', '...StyleSheet.absoluteFill')
        
        with open(file_path, 'w') as f:
            f.write(content)
        print(f'Fixed {file_path}')

# Fix useAuthStore.ts
auth_store = 'src/store/useAuthStore.ts'
if os.path.exists(auth_store):
    with open(auth_store, 'r') as f:
        content = f.read()
    
    # Remove profession
    lines = content.split('\n')
    lines = [line for line in lines if 'profession:' not in line]
    
    with open(auth_store, 'w') as f:
        f.write('\n'.join(lines))
    print(f'Fixed {auth_store}')

