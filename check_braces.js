const fs = require('fs');
const code = fs.readFileSync('src/pages/Superadmin.js', 'utf8');

function checkBraces(code) {
    let depth = 0;
    const lines = code.split('\n');

    let inString = false;
    let stringChar = '';
    let inTemplateString = false;
    let inLineComment = false;
    let inBlockComment = false;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        inLineComment = false;

        for (let j = 0; j < line.length; j++) {
            const char = line[j];
            const nextChar = line[j + 1] || '';

            if (!inString && !inTemplateString && !inLineComment && !inBlockComment) {
                if (char === '/' && nextChar === '/') {
                    inLineComment = true;
                    j++;
                    continue;
                }
                if (char === '/' && nextChar === '*') {
                    inBlockComment = true;
                    j++;
                    continue;
                }
                if (char === '\'' || char === '"') {
                    inString = true;
                    stringChar = char;
                    continue;
                }
                if (char === '`') {
                    inTemplateString = true;
                    continue;
                }

                if (char === '{') {
                    depth++;
                } else if (char === '}') {
                    depth--;
                    if (depth < 0) {
                        console.log('UNMATCHED } FOUND AT LINE', i + 1, ':', line.trim());
                        return;
                    }
                }
            } else if (inString) {
                if (char === '\\') { j++; continue; }
                if (char === stringChar) { inString = false; }
            } else if (inTemplateString) {
                if (char === '\\') { j++; continue; }
                if (char === '`') { inTemplateString = false; }
            } else if (inBlockComment) {
                if (char === '*' && nextChar === '/') {
                    inBlockComment = false;
                    j++;
                }
            }
        }

        if (depth < 0) break;
    }

    console.log('Final brace depth:', depth);
}

checkBraces(code);
