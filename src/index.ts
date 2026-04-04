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
import matter, {GrayMatterFile} from "gray-matter";
import { JSDOM } from "jsdom";
import DOMPurify from "dompurify";
import {glob }from "glob";


const window = new JSDOM('').window;
const purify = DOMPurify(window);

import Plugin from "./lib/PluginMD.js";

import {FrontMatter} from "./lib/interfaces.js";


export default (options?: Interfaces.PluginOptions) => ({
  name: "markdown",
  setup(build) {
	const plugin = new Plugin(build.initialOptions, options);

	let manifest:Interfaces.MarkdownManifest = {};
	
	 const dirname:string = import.meta.dirname;

	 
	 //let esbuild take over
	//if (plugin.mdLoader == "file" || plugin.mdLoader == "copy" ) return undefined;
	 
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
					'**/readme.md',
					'**/LICENCE.md',
					'**/licence.md'
				]			
			});

			let fileMap = files.map( file => {
					//const relPath = path.relative(plugin.paths.projectRoot, file);
					let frontmatter = matter.read(file);
					const slug = frontmatter.data.slug || path.basename(file);
					
					const relPath = './' + path.relative(process.cwd(), file).split(path.sep).join('/');
					return `"${slug}": {import:import("${relPath}"), frontmatter:${JSON.stringify(frontmatter.data)}}`;
			});
			
			const contents = `
			import lazyLoad from "esbuild-plugin-md-runtime";
			export default {
				${fileMap.join(',\n')}
			};
			
			`;

			return { 
				contents, loader: 'js',
				resolveDir: plugin.paths.absWorkingDir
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

    // handle loading of .md files
    build.onLoad({ filter: /.*/, namespace: "es-plugin-md" }, async (args) => {
		
	  const fileName = path.basename(args.path);
      const rawText = new TextDecoder().decode(await readFile(args.path));  
	  
	  const frontMatter:GrayMatterFile<string> = matter(rawText);

      const rawHtml = await parse(frontMatter.content, options?.markedOptions);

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
						const savedFile = await saveFile(args.pluginData.writePath, {filename:fileName, html: parsedHtml, raw: "", frontmatter: frontMatter.data,path:args.pluginData.originalPath});
						const url = frontMatter.data.slug || fileName.replace(/\.md$/,'');
						if(savedFile) manifest[url] = {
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
	
	
	build.onEnd(async (result) => {
	if (result.errors.length > 0) {
        console.error('❌ Build failed with errors.');
      } else {
        console.log('✔ Build completed.');
		if (plugin.options.generateManifest && plugin.options.manifestType == "json") {
		console.log('Generating site manifest.');	
		const manifestWritePath = path.join(plugin.paths.projectRoot, plugin.options.manifestName);

			const savedManifest = await saveFile(manifestWritePath, JSON.stringify(manifest));
			
			console.log(`Manifest has ${savedManifest?"been succesfully saved at":"failed to save at"}:${manifestWritePath}`);
		
		}
      }
		
	});
  }
});
