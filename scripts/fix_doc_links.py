import os
import re

docs_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'docs'))

def fix_links(text, file_rel_path):
    # Fix links formatted like [link text](file:///run/media/.../docs/subfolder/file.md#L10-L20)
    # Replace file:///.../docs/ with relative path or subfolder/file.md
    def link_replacer(match):
        label = match.group(1)
        full_url = match.group(2)
        
        # If link contains /docs/
        if '/docs/' in full_url:
            match_doc = re.search(r'/docs/(.+\.md)(#.*)?$', full_url)
            if match_doc:
                target_path = match_doc.group(1)
                anchor = match_doc.group(2) or ''
                return f'[{label}]({target_path}{anchor})'
        
        return match.group(0)

    # Match markdown links: [label](url)
    cleaned = re.sub(r'\[([^\]]+)\]\((file:///[^\)]+)\)', link_replacer, text)
    return cleaned

modified_count = 0
for root, dirs, files in os.walk(docs_dir):
    for f in files:
        if f.endswith('.md'):
            file_path = os.path.join(root, f)
            rel_path = os.path.relpath(file_path, docs_dir)
            with open(file_path, 'r', encoding='utf-8') as fh:
                content = fh.read()
            
            clean_content = fix_links(content, rel_path)

            if clean_content != content:
                with open(file_path, 'w', encoding='utf-8') as fh:
                    fh.write(clean_content)
                modified_count += 1

print(f"Successfully normalized hyperlinks across {modified_count} documentation files.")
