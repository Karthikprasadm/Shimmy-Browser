// Shimmy Deep-Piercing Accessibility Tree Extractor
// Recursively traverses Light DOM, Open Shadow Roots, and Slotted Assigned Nodes

function extractShimmyPiercedAXTree() {
    const interactiveElements = [];
    let idCounter = 1;
    let maxDepthEncountered = 0;

    function isInteractive(node) {
        if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
        const tag = node.tagName.toLowerCase();
        if (['button', 'input', 'select', 'textarea'].includes(tag)) return true;
        if (tag === 'a' && node.hasAttribute('href')) return true;
        if (node.getAttribute('role') === 'button' || node.getAttribute('tabindex') === '0') return true;
        if (node.hasAttribute('onclick')) return true;
        return false;
    }

    function getElementDescriptor(el, depth, isShadow) {
        const tag = el.tagName.toLowerCase();
        const text = (el.innerText || el.value || el.placeholder || el.getAttribute('aria-label') || '').trim();
        return {
            id: `[#${idCounter++}]`,
            tag: tag,
            text: text,
            depth: depth,
            isShadow: isShadow,
            identifier: el.id ? `#${el.id}` : tag,
            role: el.getAttribute('role') || tag
        };
    }

    function traverse(node, currentDepth = 0, insideShadow = false) {
        if (!node) return;
        maxDepthEncountered = Math.max(maxDepthEncountered, currentDepth);

        // Check if current node is interactive
        if (isInteractive(node)) {
            interactiveElements.push(getElementDescriptor(node, currentDepth, insideShadow));
        }

        // 1. If element has open shadow root, pierce into it
        if (node.shadowRoot) {
            const shadowChildren = node.shadowRoot.children || node.shadowRoot.childNodes;
            for (let i = 0; i < shadowChildren.length; i++) {
                traverse(shadowChildren[i], currentDepth + 1, true);
            }
        }

        // 2. If element is a slot, check assigned nodes
        if (node.tagName && node.tagName.toLowerCase() === 'slot') {
            const assigned = node.assignedNodes ? node.assignedNodes({ flatten: true }) : [];
            for (let i = 0; i < assigned.length; i++) {
                traverse(assigned[i], currentDepth, insideShadow);
            }
        }

        // 3. Regular child nodes
        const children = node.children || node.childNodes;
        if (children) {
            for (let i = 0; i < children.length; i++) {
                traverse(children[i], currentDepth, insideShadow);
            }
        }
    }

    traverse(document.body, 0, false);

    const formattedLines = interactiveElements.map(el => {
        const prefix = el.isShadow ? `(Shadow Depth ${el.depth}) ` : '';
        return `${el.id} <${el.tag}> ${prefix}${el.text || el.identifier}`;
    });

    return {
        mode: 'shimmy_piercing_axtree',
        discoveredCount: interactiveElements.length,
        maxDepth: maxDepthEncountered,
        elements: interactiveElements,
        textRepresentation: formattedLines.join('\n'),
        tokenEstimate: Math.ceil(formattedLines.join('\n').length / 4)
    };
}

if (typeof module !== 'undefined') module.exports = { extractShimmyPiercedAXTree };
