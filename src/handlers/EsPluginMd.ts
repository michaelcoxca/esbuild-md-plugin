import type handler from './handler.ts'
import type {PluginBuild} from "esbuild";
import path from "node:path";
import type {PluginData} from "../Plugin.js";
import {TextDecoder} from "util";
import {readFile} from "node:fs/promises";
import matter, {type GrayMatterFile} from "gray-matter";
import {parse} from "marked";
import * as Interfaces from "../lib/interfaces.js";
import {saveFile} from "../lib/util.js";
import type {FrontMatter} from "../lib/interfaces.js";


import {JSDOM} from "jsdom";
import DOMPurify from "dompurify";
import {resolve} from "node:dns";

const window = new JSDOM('').window;
const purify = DOMPurify(window);


class EsPluginMd implements handler{
    onResolve(esbuild: PluginBuild, plugin:PluginData): void {
        //ES-PLUGIN-MD
        //resolve imports of .md files
        esbuild.onResolve({ filter: /\.md$/ }, (args) => {
            console.log(args.path);
            if (args.resolveDir === "") return;

            //get source file C:/project/__test__/src/assets/example.md
            const filePath = (path.isAbsolute(args.path) ? args.path : path.join(args.resolveDir, args.path));


            //path relative to project root...
            let relPath = path.relative(plugin.paths.projectRoot, filePath);


            if(plugin.mdLoader == "js") relPath = relPath.replace(/\.md$/, '.json');

            let parts = relPath.split(path.sep);


            while(parts[0] === '..') {
                parts.shift();
            }

            let cleanRelPath = parts.join(path.sep);


            //create file path for browser
            const urlPath = path.relative(plugin.paths.outdir, cleanRelPath).split(path.sep).join('/');
            //URL needs a dummy base url for some reason?
            const url = new URL(urlPath, "http://example.com").pathname;

            const writePath = path.join(plugin.paths.projectRoot, cleanRelPath);

            return {
                path: filePath,
                pluginData: {writePath, url, originalPath: args.path},
                namespace: "es-plugin-md"
            };
        });

    }

    onLoad(esbuild: PluginBuild, plugin:PluginData): Interfaces.sitemapData[]|undefined {

        let siteMap:Interfaces.sitemapData[] = [];


        // handle loading of .md files
        esbuild.onLoad({ filter: /.*/, namespace: "es-plugin-md" }, async (args) => {

            const fileName = path.basename(args.path);
            const rawText = new TextDecoder().decode(await readFile(args.path));

            const frontMatter:GrayMatterFile<string> = matter(rawText);

            const rawHtml = await parse(frontMatter.content, plugin?.options?.markedOptions);

            let parsedHtml = rawHtml;

            if (plugin.options.sanitize) {
                parsedHtml = purify.sanitize(rawHtml);
            }

            switch (plugin.mdLoader) {
                default:
                case "text":
                    return {
                        contents:parsedHtml,
                        loader: "text"
                    }
                    break;
                case "json":
                    let md = {
                        html: parsedHtml,
                        raw: rawText,
                        fileName: fileName,
                        frontMatter: frontMatter.data as Interfaces.FrontMatter
                    }
                    return {
                        contents: JSON.stringify(md),
                        loader: "json"
                    };
                    break;
                case "js":
                    if (plugin.esbuildOptions.write) {
                        const savedFile = await saveFile(args.pluginData.writePath, {filename:fileName, html: parsedHtml, raw: "", frontMatter: frontMatter.data,path:args.pluginData.originalPath});
                        const url = frontMatter.data.slug || fileName.replace(/\.md$/,'');
                        if(savedFile) siteMap[url] = {
                            fileName:fileName,
                            frontMatter:frontMatter.data as FrontMatter,
                            location:args.pluginData.url,
                            path:args.pluginData.originalPath

                        }
                    }
                    return {
                        contents: `
						import lazyLoad from "esbuild-plugin-md-runtime";
						export default lazyLoad("${args.pluginData.url}");
						`,
                        loader: "js"
                    }

                    break;
            }
        });
        return siteMap;
    }
}

export default new EsPluginMd()