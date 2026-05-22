// src/index.tsx
/// <reference path="./lib/interfaces.ts" />
/// <reference path="./lib/util.ts" />
import * as Interfaces from "./lib/interfaces.js";

import Plugin from "./Plugin.js";

import type {PluginOptions} from "./lib/interfaces.js";

import MdSitemap from "./handlers/MdManifest.js";
import MdRuntime from "./handlers/MdRuntime.js";
import EsPluginMd from "./handlers/EsPluginMd.js"
import type { PluginBuild } from "esbuild";
import path from "node:path";
import {saveFile} from "./lib/util.js";


export default (options?: Interfaces.PluginOptions) => ({
	name: "markdown",
	setup(build: PluginBuild) {
	  let opts: PluginOptions = options || {};

	  const plugin = new Plugin(build.initialOptions, opts);

	  MdSitemap.onResolve(build);
	  MdSitemap.onLoad(build, plugin);

	  MdRuntime.onResolve(build);

	  EsPluginMd.onResolve(build, plugin);

		let manifest = EsPluginMd.onLoad(build, plugin);

		build.onEnd(async (result) => {
			if (result.errors.length > 0) {
				console.error(result.errors);
			} else {
				console.log(`Build completed. Files processed`);
				if (plugin.options.generateManifest && plugin.options.manifestType == "json") {
					console.log('Generating site manifest.');
					const manifestWritePath = path.join(plugin.paths.projectRoot, plugin.options.manifestName as string);

					const savedManifest = await saveFile(manifestWritePath, JSON.stringify(manifest));

					console.log(`Manifest has ${savedManifest?"been successfully saved at":"failed to save at"}:${manifestWritePath}`);

				}
			}

		});

  }
});
