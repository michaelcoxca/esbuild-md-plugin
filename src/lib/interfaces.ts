// src/lib/interfaces.ts
import type {MarkedOptions} from "marked";
export interface PluginOptions {
  markedOptions?: MarkedOptions;
  sanitize?:boolean;
  generateManifest?:boolean;
  manifestType?: "virtualmodule"|"json";
  manifestName?:string;
 
}
export interface EsbuildLoaderOptions {
	[key:string]:string;
}
export interface EsbuildOptions {
	write?:boolean;
	loader?:EsbuildLoaderOptions;
	absWorkingDir?:string;
	outdir?:string;
	outbase?:string;
}
export interface FrontMatter {
	title:string;
	slug:string;
	type:string;
}
export interface sitemapData {
	fileName:string;
	frontMatter:FrontMatter;
	location:string;
	path:string;
}
export interface MarkdownManifest {
	[slug:string]:sitemapData;
}
export interface Markdown {
	filename:string;
	content:string;
	html:string;
	raw:string;
	frontMatter:FrontMatter;
}