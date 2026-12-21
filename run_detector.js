const fs = require('fs');
const detector = require('C:/Users/wings/.gemini/config/skills/avoid-ai-writing/detector/patterns.js');

const files = [
  { name: 'LaTeX Manuscript', path: 'D:/Shimmy-Browser/shimmy_revised.tex' },
  { name: 'Markdown Manuscript', path: 'D:/Shimmy-Browser/shimmy_revised_manuscript.md' }
];

files.forEach(({ name, path }) => {
  console.log(`\n============================================================`);
  console.log(`AUDITING: ${name} (${path})`);
  console.log(`============================================================`);
  
  const text = fs.readFileSync(path, 'utf8');
  // Run detector with context 'technical-blog' / 'docs'
  const result = detector.analyzeText(text, { context: 'docs' });
  
  console.log(`Total Findings: ${result.matches ? result.matches.length : 0}`);
  if (result.stats) {
    console.log(`Word Count: ${result.stats.wordCount || 'N/A'}`);
    console.log(`Sentence Count: ${result.stats.sentenceCount || 'N/A'}`);
    console.log(`Reading Grade: ${result.stats.readingGrade || 'N/A'}`);
  }
  
  if (result.matches && result.matches.length > 0) {
    console.log('\n--- DETECTED PATTERNS ---');
    result.matches.forEach((m, idx) => {
      console.log(`[#${idx+1}] Tier: ${m.tier || m.severity || 'N/A'} | Pattern: ${m.pattern || m.id || m.type} | Text: "${m.matchedText || m.text || ''}" | Context: "${(m.context || '').slice(0, 70)}..."`);
    });
  } else {
    console.log('✅ ZERO AI PATTERNS DETECTED! 100% CLEAN.');
  }
});
