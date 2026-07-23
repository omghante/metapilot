import os
import re

EMOJI_PATTERN = re.compile(
    r'[\u1F60-\u1F64]|[\u1F30-\u1F5F]|[\u1F68-\u1F6F]|[\u1F70-\u1F77]|'
    r'[\u1F78-\u1F7F]|[\u1F80-\u1F8F]|[\u1F90-\u1F9F]|[\u1FA0-\u1FA6]|'
    r'[\u1FA7-\u1FAF]|[\u2600-\u26FF]|[\u2700-\u27BF]|[\u2300-\u23FF]|'
    r'[\U0001F600-\U0001F64F]|[\U0001F300-\U0001F5FF]|[\U0001F680-\U0001F6FF]|'
    r'[\U0001F700-\U0001F77F]|[\U0001F780-\U0001F7FF]|[\U0001F800-\U0001F8FF]|'
    r'[\U0001F900-\U0001F9FF]|[\U0001FA00-\U0001FA6F]|[\U0001FA70-\U0001FAFF]'
)

def strip_emojis(text):
    return EMOJI_PATTERN.sub('', text)

docs_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'docs'))

modified_count = 0
for root, dirs, files in os.walk(docs_dir):
    for f in files:
        if f.endswith('.md'):
            file_path = os.path.join(root, f)
            with open(file_path, 'r', encoding='utf-8') as fh:
                content = fh.read()
            
            clean_content = strip_emojis(content)
            # Remove any trailing spaces before header titles after stripping emoji
            clean_content = re.sub(r'^(#+\s+)\s+', r'\1', clean_content, flags=re.MULTILINE)

            if clean_content != content:
                with open(file_path, 'w', encoding='utf-8') as fh:
                    fh.write(clean_content)
                modified_count += 1

print(f"Successfully stripped emojis from {modified_count} markdown documentation files.")
