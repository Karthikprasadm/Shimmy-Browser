// Baseline DOM Extractor (Standard Naive Approach)
// Simulates traditional scrapers (e.g. document.body.innerText, document.querySelectorAll)
function extractBaselineDOM() {
    const interactiveElements = [];
    let idCounter = 1;

    // Standard querySelectorAll does NOT pierce shadow roots
    const elements = document.querySelectorAll('button, input, select, textarea, a[href]');
    for (const el of elements) {
        interactiveElements.push({
            id: `[#${idCounter++}]`,
            tag: el.tagName.toLowerCase(),
            text: el.innerText || el.value || el.placeholder || '',
            selector: el.id ? `#${el.id}` : el.tagName.toLowerCase()
        });
    }

    return {
        mode: 'baseline_naive',
        discoveredCount: interactiveElements.length,
        elements: interactiveElements,
        textRepresentation: interactiveElements.map(e => `${e.id} <${e.tag}> ${e.text}`).join('\n')
    };
}

if (typeof module !== 'undefined') module.exports = { extractBaselineDOM };
