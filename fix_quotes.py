import os
import re

TARGET_DIR = 'src/features'

def process_file(filepath):
    with open(filepath, 'r') as f:
        content = f.read()
    
    # Fix the escaped quotes issue
    content = content.replace("edges={[\\'top\\']}", "edges={['top']}")
    
    with open(filepath, 'w') as f:
        f.write(content)

for root, _, files in os.walk(TARGET_DIR):
    for file in files:
        if file.endswith('.tsx'):
            process_file(os.path.join(root, file))

