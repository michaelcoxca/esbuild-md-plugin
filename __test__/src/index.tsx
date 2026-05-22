// @ts-ignore
import exampleFile from "../assets/example.md";
import type {Markdown} from "../../src/lib/interfaces.js";
import * as React from 'react';
import {createRoot} from 'react-dom/client';



interface DocumentProps {
    doc: Markdown
}

function Document({doc}: DocumentProps): React.JSX.Element {
    console.log(doc);
    return (
        <>
            <h1>{doc.frontMatter?.title}</h1>
            <div>
                <div dangerouslySetInnerHTML={{ __html: doc.html }} />
            </div>
        </>
    );
}

exampleFile.then((result: Markdown) => {
    console.log(result);
    const container = document.getElementById('app');

    const stage = createRoot(container!);
    stage.render(<Document doc={result}/>);

})


