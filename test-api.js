async function test() {
    try {
        const res = await fetch('http://localhost:3000/api/ai', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                type: 'overhaul',
                prompt: 'Make it look like a modern SaaS landing page',
                currentHtml: '<div><h1>Welcome to My App</h1><p>It is great.</p><ul><li>Feature 1</li><li>Feature 2</li></ul></div>'
            })
        });

        console.log('Status:', res.status);
        const text = await res.text();
        console.log('Body:', text);
    } catch (e) {
        console.error(e);
    }
}

test();
