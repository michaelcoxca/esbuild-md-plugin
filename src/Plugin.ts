import * as Interfaces from "./lib/interfaces.js";
import defaultOptions from "./lib/defaultOptions.json" with {type:"json"};
import path from "node:path";

export interface PluginData {
	esbuildOptions: Interfaces.EsbuildOptions;
	options: Interfaces.PluginOptions;
	mdLoader:string;
	paths: {
		absWorkingDir:string;
		outdir:string;
		outbase:string;
		projectRoot:string;
	};
}

export default class Plugin implements PluginData {
	esbuildOptions: Interfaces.EsbuildOptions;
	options: Interfaces.PluginOptions;
	mdLoader:string;
	paths: {
		absWorkingDir:string;
		outdir:string;
		outbase:string;
		projectRoot:string;
	};
	constructor(esbuildInitialOptions:Interfaces.EsbuildOptions, options:Interfaces.PluginOptions) {
		this.esbuildOptions = {
			...esbuildInitialOptions
		};	
		this.options = {
			...defaultOptions as unknown as Interfaces.EsbuildOptions,...options
		};

		//this.mdLoader = this.esbuildOptions.loader ? this.esbuildOptions.loader[".md"] || "js" : "js";
		this.mdLoader = "js";
		if (this.esbuildOptions.loader) {
			if (this.esbuildOptions.loader[".md"]){
				this.mdLoader = this.esbuildOptions.loader[".md"];
			}
		}

		const absWorkingDir = this.esbuildOptions.absWorkingDir || process.cwd();
		
		this.paths = {
				absWorkingDir:absWorkingDir,
				outdir: this.esbuildOptions.outdir || absWorkingDir,
				outbase: this.esbuildOptions.outbase || ".",
				projectRoot: path.resolve(absWorkingDir, this.esbuildOptions.outdir || '.')
		};
	}
}

