import type {PluginBuild} from "esbuild";
import type {PluginData} from "../Plugin.js";
import type {sitemapData} from "../lib/interfaces.js"

export default interface Handler {
   onResolve(esbuild:PluginBuild,  plugin: PluginData): void;


   onLoad(esbuild: PluginBuild, plugin?:PluginData): sitemapData[]|void|undefined;
}