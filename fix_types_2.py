import os

types_file = 'src/shared/types/index.ts'
if os.path.exists(types_file):
    with open(types_file, 'r') as f:
        content = f.read()
    
    # Make videoLink and poll optional
    content = content.replace('videoLink: string;', 'videoLink?: string;')
    content = content.replace('poll: Poll | null;', 'poll?: Poll | null;')
    
    with open(types_file, 'w') as f:
        f.write(content)
    print(f'Fixed {types_file}')

# Fix useAuthStore.ts
auth_store = 'src/store/useAuthStore.ts'
if os.path.exists(auth_store):
    with open(auth_store, 'r') as f:
        content = f.read()
    
    # Add lazyStatus, rantTopic
    content = content.replace("district: 'Delhi',", "district: 'Delhi',\n      lazyStatus: 'Couch Potato',\n      rantTopic: 'Everything',")
    
    with open(auth_store, 'w') as f:
        f.write(content)
    print(f'Fixed {auth_store}')

