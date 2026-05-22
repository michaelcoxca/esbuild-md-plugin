import path from "node:path";
import matter from "gray-matter";
import {glob} from "glob";
import type { OnLoadResult, PluginBuild} from "esbuild";
const dirname:string = import.meta.dirname;
let runtimeImported:boolean = false;
import type handler from "./handler.ts";
import type {PluginData} from "../Plugin.js";
const files = await glob("./**/*.md", {
    ignore: [
        'node_modules/**',
        '**/README.md',
        '**/readme.md',
        '**/LICENCE.md',
        '**/licence.md'
    ]
});

class MdManifest implements handler {
    onLoad(esbuild: PluginBuild, plugin:PluginData) {
        esbuild.onLoad({filter: /.*/, namespace: "md-manifest"},
            () => _onLoad(plugin.paths.absWorkingDir)
        )
    }
    onResolve(esbuild: PluginBuild): void {
        esbuild.onResolve({filter:/^esbuild-plugin-md-manifest$/},
            ()=> {return {
                path: path.join(dirname, 'src', 'index.html'),
                namespace: "md-manifest"}
            });
    }
}
function _onLoad(resolveDir: string):OnLoadResult {
    let fileMap = files.map( file => {
        //const relPath = path.relative(plugin.paths.projectRoot, file);
        let frontmatter = matter.read(file);
        const slug = frontmatter.data.slug || path.basename(file);

        const relPath = './' + path.relative(process.cwd(), file).split(path.sep).join('/');
        return `"${slug}": {import:import("${relPath}"), frontmatter:${JSON.stringify(frontmatter.data)}}`;
    });

    let importText = runtimeImported ? `import lazyLoad from "esbuild-plugin-md-runtime";`: "";
    const contents = `
			${importText}
			export default {
				${fileMap.join(',\n')}
			};	
			`;

    return {
        contents, loader: 'js',
        resolveDir
    };
}
export default new MdManifest();