import os
import re

directory = 'src/features'

def process_file(filepath):
    with open(filepath, 'r') as f:
        content = f.read()

    new_content = re.sub(
        r'<SafeAreaView([^>]*style=\{styles\.container\}[^>]*)>',
        lambda m: f'<SafeAreaView{m.group(1)}>' if 'edges=' in m.group(1) else f'<SafeAreaView{m.group(1)} edges={{[\'left\', \'right\', \'bottom\']}}>',
        content
    )
    
    if 'features/auth' not in filepath:
        new_content = re.sub(
            r'edges=\{\[\'top\'\]\}',
            r"edges={['left', 'right', 'bottom']}",
            new_content
        )
        new_content = re.sub(
            r'edges=\{\[\'top\',\s*\'bottom\'\]\}',
            r"edges={['left', 'right', 'bottom']}",
            new_content
        )

    if new_content != content:
        with open(filepath, 'w') as f:
            f.write(new_content)
        print(f"Updated {filepath}")

for root, _, files in os.walk(directory):
    for file in files:
        if file.endswith('.tsx'):
            process_file(os.path.join(root, file))
