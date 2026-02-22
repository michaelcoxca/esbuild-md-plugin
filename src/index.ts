// src/index.ts
/// <reference path="./lib/interfaces.ts" />
/// <reference path="./lib/util.ts" />
import * as Interfaces from "./lib/interfaces.js";

import {saveFile} from "./lib/util.js";

import * as esbuild from "esbuild";

import path from "node:path";

import { TextDecoder } from "util";
import { readFile  } from "node:fs/promises";

import { parse, MarkedOptions } from "marked";
import matter from "gray-matter";
import { JSDOM } from "jsdom";
import DOMPurify from "dompurify";
import {glob }from "glob";

const window = new JSDOM('').window;
const purify = DOMPurify(window);
import PluginMD from "./lib/PluginMD.js";
export * as Interfaces from "./lib/interfaces.js";

export default (options?: Interfaces.PluginOptions) => ({
  name: "markdown",
  setup(build) {
	const pluginmd = new PluginMD(build.initialOptions, options);

	let manifest:Interfaces.MarkdownManifest = {};
	
	 const dirname:string = import.meta.dirname;
	 
	 //let esbuild take over
	//if (pluginmd.mdLoader == "file" || pluginmd.mdLoader == "copy" ) return undefined;
	 
	//md-manifest
		build.onResolve({filter: /^esbuild-plugin-md-manifest$/}, (args) => {
			return {
				path:path.join(dirname, "md-manifest.ts"),
				namespace: "md-manifest"
			};
		});	
		build.onLoad({ filter: /.*/, namespace: "md-manifest" }, async (args) => {

			const files = await glob("./**/*.md", {
				ignore: [
					'node_modules/**',
					'**/README.md',
					'**/readme.md'
				]			
			});
			console.log("globfiles", files);
			let fileMap = files.map( file => {
					//const relPath = path.relative(pluginmd.paths.projectRoot, file);
					const frontmatter = matter.read(file);
					const slug = frontmatter.data.slug || undefined;
					const relPath = './' + path.relative(process.cwd(), file).split(path.sep).join('/');
					return `"${slug}": () => import("${relPath}")`;
			});
			
			const contents = `
			import lazyLoad from "esbuild-plugin-md-runtime";
			export default () => ({
				${fileMap.join(',\n')}
			});
			`;
			console.log(contents);
			return { 
				contents, loader: 'js',
				resolveDir: pluginmd.paths.absWorkingDir
			};				
	  });
	
	//MD-RUNTIME
	build.onResolve({filter: /^esbuild-plugin-md-runtime$/}, (args) => {
		return {
				path:path.join(dirname, "./lib/runtime.js"),
				namespace: "file"
		}
	});

	//ES-PLUGIN-MD
    //resolve imports of .md files
    build.onResolve({ filter: /\.md$/ }, (args) => {
		console.log("AAAAAAAAAAAAAAAAAAAAA");
		
      if (args.resolveDir === "") return;

		//get source file C:/project/__test__/src/assets/example.md
	  const filePath = (path.isAbsolute(args.path) ? args.path : path.join(args.resolveDir, args.path));
	  console.log(filePath);
	
	  //path relative to project root...
	  let relPath = path.relative(pluginmd.paths.projectRoot, filePath);
	  console.log(relPath);
	  
		if(pluginmd.mdLoader == "js") relPath = relPath.replace(/\.md$/, '.json');
	  
	  	  let parts = relPath.split(path.sep);
		  
		  console.log("mdresolverelpath",relPath);
		  
	while(parts[0] === '..') {
	  parts.shift();
	  console.log("haha");
	}
	  parts.shift();
	  let cleanRelPath = parts.join(path.sep);

	  
	  //create file path for browser
	   const urlPath = path.relative(pluginmd.paths.outdir, cleanRelPath).split(path.sep).join('/');
	   //URL needs a dummy base url for some reason?
	   const url = new URL(urlPath, "http://example.com").pathname;
		
	   const writePath = path.join(pluginmd.paths.projectRoot, cleanRelPath);
		console.log("writepath",writePath);
      return {
        path: filePath,
		pluginData: {writePath, url, originalPath: args.path},
        namespace: "es-plugin-md"
      };
    });

    // handle loading of .md files
    build.onLoad({ filter: /.*/, namespace: "es-plugin-md" }, async (args) => {
		
	  const fileName = path.basename(args.path);
      const rawText = new TextDecoder().decode(await readFile(args.path));  
	  
	  const frontMatter = matter(rawText);
	  
      const markdownRawHtml = parse(frontMatter.content, options?.markedOptions);
	  

	  const markdownHtml = pluginmd.options.sanitize ? purify.sanitize(markdownRawHtml as any) : markdownRawHtml;

	  switch (pluginmd.mdLoader) {
		  default:
		  case "text":
			return {
				contents:markdownHtml,
				loader: "text"
			}
		  break;
		  case "json":
			  return {
				contents: JSON.stringify({
				  html: markdownHtml,
				  raw: rawText,
				  filename: fileName,
				  frontmatter: frontMatter.data as Interfaces.FrontMatter
				}),
				loader: "json"
			}; 		
			break;
		 case "js":
					if (pluginmd.esbuildOptions.write) {
						const savedFile = await saveFile(args.pluginData.writePath, {filename:fileName, html: markdownHtml, raw: "", frontmatter: frontMatter.data,path:args.pluginData.originalPath});			
						if(savedFile) manifest[`${frontMatter.data.slug}`] = {
							filename:fileName, 
							frontmatter:frontMatter.data, 
							location:args.pluginData.url, 
							path:args.pluginData.originalPath
							
							} as  Interfaces.ManifestData;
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
	
	
	build.onEnd(async (result) => {
	if (result.errors.length > 0) {
        console.error('❌ Build failed with errors.');
      } else {
        console.log('✔ Build completed.');
		if (pluginmd.options.generateManifest && pluginmd.options.manifestType == "json") {
		console.log('Generating site manifest.');	
		const manifestWritePath = path.join(pluginmd.paths.projectRoot, pluginmd.options.manifestName);

			const savedManifest = await saveFile(manifestWritePath, JSON.stringify(manifest));
			
			console.log(`Manifest has ${savedManifest?"been succesfully saved at":"failed to save at"}:${manifestWritePath}`);
		
		}
      }
		
	});
  }
});
