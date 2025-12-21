import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import * as cheerio from 'cheerio';

export const maxDuration = 300;

export async function POST(req: NextRequest) {
    try {
        const apiKey = req.headers.get('x-gemini-api-key');
        if (!apiKey) {
            return NextResponse.json(
                { error: 'Gemini API Key is missing. Please enter your API key in the Settings.' },
                { status: 401 }
            );
        }
        const genAI = new GoogleGenerativeAI(apiKey);
        const { prompt, context, type, content, currentHtml, targetDomain, replacements } = await req.json();

        // Use the user-requested model
        // Using Gemini 2.5 Flash for everything as requested
        const modelName = "models/gemini-2.5-flash";

        const model = genAI.getGenerativeModel({ model: modelName });

        let finalPrompt = '';
        let hiddenElements: Map<string, string> | null = null;

        if (type === 'rewrite') {
            finalPrompt = `You are a professional copywriter. Rewrite the following text to be more engaging, concise, and professional. Return ONLY the rewritten text, no quotes or markdown.\n\nContext: ${context}\n\nText to rewrite: ${content}`;
        } else if (type === 'overhaul') {
            finalPrompt = `You are a Senior Frontend Engineer and UI/UX Designer.
            Your goal is to completely transform the provided website into a premium, modern, and professional web experience based on the user's request, while preserving the core content.

            User Request: "${prompt}"

            Current HTML Content:
            ${currentHtml}

            Current JavaScript Content:
            ${context ? context.substring(0, 10000) : '// No JS'}

            CRITICAL RULES:
            1. **CONTENT PRESERVATION IS SACRED**: You MUST keep all original text, headings, images, and links. Do NOT replace real content with "Lorem Ipsum" or placeholders.
            2. **STRUCTURAL FREEDOM**: You ARE allowed (and encouraged) to change the HTML structure to achieve a better design.
            3. **NO DESTRUCTIVE CHANGES**: Do NOT delete sections of the page. Do NOT replace the entire site with a generic "Welcome" modal. The goal is to *refactor* the existing site, not replace it.
            4. **MODERN STYLING**: Use modern CSS practices. You can use Tailwind classes if you prefer, or standard CSS.
            5. **IMAGES**: Keep original \`src\` attributes. If you add *new* decorative images, use high-quality placeholders (e.g., Unsplash source URLs).
            6. **JAVASCRIPT**: You can edit or add JavaScript to enhance interactivity.

            RESPONSE FORMAT:
            You must return 3 separate blocks for HTML, CSS, and JS.
            Wrap them in these exact delimiters:

            <<<HTML>>>
            [The full new <body> inner HTML. Do not include <body> tags.]
            <<<END_HTML>>>

            <<<CSS>>>
            [The complete new CSS styles]
            <<<END_CSS>>>

            <<<JS>>>
            [The complete new JavaScript code]
            <<<END_JS>>>
            
            IMPORTANT: Do NOT return a JSON object. Return the raw blocks.`;
        } else if (type === 'modify-element') {
            finalPrompt = `You are a helper for a web editor.
            Your task is to modify a specific HTML element based on the user's request.

            User Request: "${prompt}"

            Element to Modify:
            ${content}

            Context CSS (Existing Styles):
            ${context ? context.substring(0, 5000) : 'No external CSS provided.'}

            INSTRUCTIONS:
            1. Return only the modified outerHTML of the element.
            2. Preserve the element's id and critical attributes unless asked to change them.
            3. To change styles, prefer adding inline \`style="..."\` or Tailwind classes to override existing CSS.
            4. CRITICAL: PRESERVE ALL CHILD ELEMENTS AND TEXT content that are not being modified. Do NOT truncate or summarize. Return the FULL HTML structure.
            5. Do not output markdown.

            RESPONSE FORMAT:
            {
              "html": "The new outerHTML string"
            }`;
        } else if (type === 'modify-elements') {
            finalPrompt = `You are a helper for a web editor.
            Your task is to modify multiple HTML elements based on the user's request.

            User Request: "${prompt}"

            Elements to Modify (JSON Array):
            ${JSON.stringify(content, null, 2)}

            Context CSS (Existing Styles):
            ${context ? context.substring(0, 5000) : 'No external CSS provided.'}

            INSTRUCTIONS:
            1. Iterate through EACH element in the input list.
            2. Modify the outerHTML based on the user request.
            3. Preserve IDs and critical attributes.
            4. Use inline styles or Tailwind classes for styling overrides.
            5. CRITICAL: Preserve all inner content not being modified.
            6. Do not output markdown.

            RESPONSE FORMAT:
            Return a JSON ARRAY of objects, matching the input order/IDs:
            [
              {
                "id": "original-element-id",
                "html": "The modified outerHTML"
              },
              ...
            ]`;
        } else if (type === 'generate-project') {
            finalPrompt = `You are an expert React and Next.js Architect.
            Your task is to convert the provided static HTML website into a production-ready, component-based Next.js application.

            User Request: "${prompt}"

            Current HTML Content:
            ${currentHtml}

            INSTRUCTIONS:
            1. **Analyze & Componentize**: Break the UI into logical, reusable React components (e.g., \`Hero\`, \`Navbar\`, \`FeatureCard\`, \`Footer\`).
            2. **Modern Stack**: Use Next.js 14+ (App Router), Tailwind CSS, and Lucide React for icons.
            3. **Interactivity**: 
               - Identify interactive parts (dropdowns, mobile menus, buttons).
               - Mark components as \`'use client'\` where necessary.
               - Implement basic state (e.g., \`isOpen\` for menus).
            4. **Content Fidelity**: Transfer ALL original text and images to the new components. Do NOT lose data.
            5. **File Structure**:
               - \`package.json\`: Include \`lucide-react\`, \`clsx\`, \`tailwind-merge\`.
               - \`src/app/layout.tsx\`: proper root layout.
               - \`src/app/page.tsx\`: The main page composing your components.
               - \`src/components/*\`: The individual components.

            RESPONSE FORMAT:
            Return a JSON object where keys are file paths and values are the code content.
            Example:
            {
              "package.json": "...",
              "src/app/page.tsx": "...",
              "src/components/Navbar.tsx": "..."
            }
            
            IMPORTANT: Return ONLY valid JSON. No markdown formatting.`;
        } else if (type === 'create-page') {
            finalPrompt = `You are an expert Web Developer and Designer.
            Your task is to create a NEW page for an existing website, tailored to the user's description.

            User Request: "${prompt}"

            CONTEXT (Existing Page Layout):
            The following HTML represents the current site structure. 
            You must PRESERVE the global layout elements (e.g., <head>, <nav>, headers, footers, script includes) to ensure the new page feels like part of the same site.
            
            Current Page HTML:
            ${currentHtml}

            INSTRUCTIONS:
            1. **Analyze the Structure**: Identify the main content container (usually <main>, or a div between the header and footer).
            2. **Retain Layout**: Keep the <head> (with all styles/scripts), the Navbar, and the Footer EXACTLY as they are.
            3. **Replace Content**: COMPLETELY replace the inner content of the main container with new content matching the User Request.
            4. **Match Design**: Use the same CSS classes and styling conventions observed in the Current HTML. If the site uses Tailwind, use Tailwind. If it uses separate CSS, try to infer standard classes or use inline styles that match the aesthetic.
            5. **Creative Freedom**: Write engaging, realistic copy and build a good layout for the new page type (e.g., if "Contact", add a form and details; if "About", add team section and story).
            
            RESPONSE FORMAT:
            Return a JSON object with:
            {
              "html": "The complete new HTML for the entire page (<!DOCTYPE html>...)"
            }
            
            IMPORTANT: Return ONLY valid JSON. No markdown formatting.`;
        } else if (type === 'thematic-swap') {
            const domain = targetDomain || prompt;
            const replacementText = replacements ? JSON.stringify(replacements) : 'None provided';

            // Optimization: Strip scripts and styles to reduce token usage
            const $ = cheerio.load(currentHtml);
            hiddenElements = new Map<string, string>(); // Assign to the top-level declared variable

            $('script, style, svg').each((i, el) => {
                const id = `__HIDDEN_ELEMENT_${i}__`;
                // Store the full outer HTML
                hiddenElements!.set(id, $.html(el)); // Use ! because it's assigned above
                // Replace with a placeholder that's easy for AI to respect
                $(el).replaceWith(`<!-- ${id} -->`);
            });

            const optimizedHtml = $.html();

            finalPrompt = `You are an Expert Content Strategist and Web Designer.
            Your task is to adapt the content of the provided website to a completely new business domain: "${domain}".
            
            Target Business Domain: "${domain}"
            Key Replacement Pairs (Optional): ${replacementText}
            
            Current HTML Content:
            ${optimizedHtml}
            
            OBJECTIVE: 
            Rewrite the text and update images to match the "${domain}" domain while SACROSANCTLY PRESERVING the original layout, styling, and structure.
            
            INSTRUCTIONS:
            1. **Textual Adaptation**:
               - **Headings & CTAs (Priority 1)**: Rewrite all headlines, subheads, buttons, and nav links to be relevant to "${domain}". Keep the same "punchiness" and length constraints.
               - **Body Copy (Priority 2)**: Rewrite paragraphs, lists, and descriptions to fit the new context.
               - Used provided Key Replacement Pairs if applicable.
            
            2. **Visual Adaptation**:
               - **Images (IMPORTANT)**: By default, **KEEP the original \`src\` attributes** for all images (\`<img>\`, \`background-image\`). 
               - **ONLY** change an image if the user **explicitly** requested new images in the prompt or if the current image is a broken link.
               - If you DO change an image, use a valid placeholder service like Unsplash Source.
               - **Alt Text**: Update alt text to match the new text content, even if the image stays the same.

            3. **Strict Constraints (CRITICAL)**:
               - **NO Structural Changes**: You are FORBIDDEN from removing, reordering, or nesting elements differently. The DOM tree must match exactly.
               - **NO Missing Elements**: Do not "skip" sections or return partial HTML. You must return the FULL document.
               - **NO CSS/Layout Changes**: Do NOT add, remove, or modify CSS classes. 
               - **Code Purity**: Modify ONLY \`innerText\`, and \`alt\` attributes (and \`src\` only if requested).
               - **Placeholders**: You will see comments like \`<!-- __HIDDEN_ELEMENT_X__ -->\`. PRESERVE THESE EXACTLY in their original locations.
            
            RESPONSE FORMAT:
            Return the *complete, raw* modified HTML document (start with <!DOCTYPE html>) wrapped in these exact delimiters:
            <<<HTML>>>
            [Insert full HTML document here]
            <<<END_HTML>>>
            
            IMPORTANT: Return the FULL HTML including <head> and <body>. Do not return just the body content.`;
        } else {
            return NextResponse.json({ error: 'Invalid request type' }, { status: 400 });
        }

        try {
            // gemini-2.0-flash-lite can output up to 8k tokens.
            const result = await model.generateContent({
                contents: [{ role: 'user', parts: [{ text: finalPrompt }] }],
                generationConfig: { maxOutputTokens: 8192 }
            });
            const response = await result.response;
            const text = response.text();

            if (type === 'thematic-swap') {
                let htmlToReturn = '';

                // Custom parser for raw HTML to avoid JSON limitations
                const match = text.match(/<<<HTML>>>([\s\S]*?)<<<END_HTML>>>/);
                if (match && match[1]) {
                    htmlToReturn = match[1].trim();
                } else if (text.includes('<div') || text.includes('<main') || text.includes('<header')) {
                    // Fallback: try to find the biggest block that looks like HTML
                    htmlToReturn = text.replace(/<<<HTML>>>/g, '').replace(/<<<END_HTML>>>/g, '').trim();
                }

                if (!htmlToReturn) {
                    return NextResponse.json({ error: "Failed to parse thematic swap output" }, { status: 500 });
                }

                // Security/Quality Check: Ensure we didn't lose too much content
                // Count opening tags as a proxy for structural integrity
                const inputTagCount = (currentHtml.match(/<[a-z][\s\S]*?>/gi) || []).length;
                const outputTagCount = (htmlToReturn.match(/<[a-z][\s\S]*?>/gi) || []).length;

                // If massive drop in tags (> 30% loss), reject it (unless input was tiny)
                if (inputTagCount > 20 && outputTagCount < inputTagCount * 0.7) {
                    console.error(`Thematic Swap Truncation Detected: Input tags ${inputTagCount}, Output tags ${outputTagCount}`);
                    throw new Error("AI output appears truncated (significantly fewer HTML tags than input).");
                }

                // Restore hidden elements if they exist
                if (hiddenElements) {
                    hiddenElements.forEach((value, key) => {
                        const regex = new RegExp(`<!--\\s*${key}\\s*-->`, 'g');
                        htmlToReturn = htmlToReturn.replace(regex, value);
                    });
                }

                return NextResponse.json({ html: htmlToReturn });
            }

            if (type === 'overhaul') {
                const htmlMatch = text.match(/<<<HTML>>>([\s\S]*?)<<<END_HTML>>>/);
                const cssMatch = text.match(/<<<CSS>>>([\s\S]*?)<<<END_CSS>>>/);
                const jsMatch = text.match(/<<<JS>>>([\s\S]*?)<<<END_JS>>>/);

                if (htmlMatch || cssMatch || jsMatch) {
                    return NextResponse.json({
                        html: htmlMatch ? htmlMatch[1].trim() : undefined,
                        css: cssMatch ? cssMatch[1].trim() : undefined,
                        js: jsMatch ? jsMatch[1].trim() : undefined
                    });
                }
                const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
                try {
                    const json = JSON.parse(cleanText);
                    return NextResponse.json(json);
                } catch (e) {
                    console.error("Failed to parse overhaul output", text.substring(0, 200) + "...");
                    return NextResponse.json({ error: "Failed to parse overhaul output", rawText: text.substring(0, 2000) }, { status: 500 });
                }
            }

            if (type === 'generate-project' || type === 'modify-element' || type === 'modify-elements' || type === 'create-page') {
                const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
                try {
                    const json = JSON.parse(cleanText);
                    return NextResponse.json(json);
                } catch (e) {
                    console.error("Failed to parse AI JSON response", e);
                    return NextResponse.json({ error: "Failed to parse project structure", details: (e as Error).message }, { status: 500 });
                }
            }
            return NextResponse.json({ content: text });

        } catch (error: any) {
            // Fallback to gemini-1.5-pro if Flash fails (truncation or error)
            // Pro has a larger output window and follows structure instructions better
            console.warn(`Model ${modelName} failed, falling back to models/gemini-1.5-pro for reliability. Error:`, error.message);

            // Add a substantial delay before retrying to help with rate limits (10 seconds)
            await new Promise(resolve => setTimeout(resolve, 10000));

            const fallbackModel = genAI.getGenerativeModel({
                model: "models/gemini-1.5-pro", // Switch to reliable Pro model
            });
            try {
                const result = await fallbackModel.generateContent(finalPrompt);
                const response = await result.response;
                const text = response.text();

                if (type === 'thematic-swap') {
                    let htmlToReturn = '';
                    const match = text.match(/<<<HTML>>>([\s\S]*?)<<<END_HTML>>>/);
                    if (match && match[1]) {
                        htmlToReturn = match[1].trim();
                    } else {
                        htmlToReturn = text.replace(/<<<HTML>>>/g, '').replace(/<<<END_HTML>>>/g, '').trim();
                    }

                    if (hiddenElements) {
                        hiddenElements.forEach((value, key) => {
                            const regex = new RegExp(`<!--\\s*${key}\\s*-->`, 'g');
                            htmlToReturn = htmlToReturn.replace(regex, value);
                        });
                    }

                    return NextResponse.json({ html: htmlToReturn, fallback: true });
                }

                if (type === 'overhaul') {
                    const htmlMatch = text.match(/<<<HTML>>>([\s\S]*?)<<<END_HTML>>>/);
                    const cssMatch = text.match(/<<<CSS>>>([\s\S]*?)<<<END_CSS>>>/);
                    const jsMatch = text.match(/<<<JS>>>([\s\S]*?)<<<END_JS>>>/);

                    if (htmlMatch || cssMatch || jsMatch) {
                        return NextResponse.json({
                            html: htmlMatch ? htmlMatch[1].trim() : undefined,
                            css: cssMatch ? cssMatch[1].trim() : undefined,
                            js: jsMatch ? jsMatch[1].trim() : undefined,
                            fallback: true
                        });
                    }
                    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
                    try {
                        const json = JSON.parse(cleanText);
                        return NextResponse.json({ ...json, fallback: true });
                    } catch (e) {
                        console.error("Failed to parse overhaul fallback output", text.substring(0, 200) + "...");
                        return NextResponse.json({ error: "Failed to parse overhaul output", rawText: text.substring(0, 2000) }, { status: 500 });
                    }
                }

                if (type === 'generate-project' || type === 'modify-element' || type === 'modify-elements' || type === 'create-page') {
                    const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
                    try {
                        const json = JSON.parse(cleanText);
                        return NextResponse.json({ ...json, fallback: true });
                    } catch (e) {
                        console.error("Failed to parse fallback JSON response", e);
                        return NextResponse.json({ error: "Failed to parse fallback JSON" }, { status: 500 });
                    }
                }
                return NextResponse.json({ content: text, fallback: true });
            } catch (fallbackError: any) {
                console.error('Fallback Model Error:', JSON.stringify(fallbackError, null, 2));
                return NextResponse.json({ error: 'AI Service Unavailable', details: fallbackError.message || fallbackError.toString() }, { status: 503 });
            }
        }
    } catch (error: any) {
        console.error('AI API Error:', error);
        return NextResponse.json({ error: 'Failed to process AI request', details: error.message }, { status: 500 });
    }
}
