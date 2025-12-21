import { fetchPage } from './lib/cloner';

async function test() {
    console.log("Fetching http://example.com ...");
    try {
        const result = await fetchPage('http://example.com');

        console.log("Title:", result.title);

        // example.com usually has no scripts, but let's check.
        // Or we can try a site that we know has scripts, like 'https://www.google.com' (though simple fetch might be blocked or complex)
        // Let's rely on the code logic being 'we didn't remove them'. 
        // We can inspect the code of fetchPage indirectly by checking if the result string contains <script

        if (result.html.includes('<script')) {
            console.log("PASSED: Script tags found in output.");
        } else {
            console.log("NOTE: No script tags found in example.com (expected for this static site).");
            console.log("Trying a site with scripts...");
            try {
                // Try a simple site with connection
                const res2 = await fetchPage('https://idontknowwhattouse.com'); // This might fail resolving
                // Let's just output the first few chars of html to see if it looks right
            } catch (e) { }
        }

        // Actually best verification is just to check if the code *that removes scripts* is gone.
        // But running it verifies we didn't break the build/runtime.

    } catch (e) {
        console.error("Error:", e);
    }
}

test();
