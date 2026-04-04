import * as esbuild from "esbuild";
import markdownPlugin from "./../dist/index.js";
import { describe, test } from "vitest";
import {Loader} from "esbuild";



	describe("Test loaders when compiling markdown file", async () => {
		const loaders = ["text", "js", "file", "copy"];
		let res;
		for (const loader of loaders) {
			test(`testing loader: ${loader}`, async () => {
				let loaderConfig = {
					".md": `${loader}` as Loader
				}
				res = await esbuild.build({
					entryPoints: ['__test__/src/basic.ts'],
					bundle: true,
					write: false,
					plugins: [markdownPlugin()],
					loader: loaderConfig ,
					outdir: "__test__/dist/"
				});
				console.log(loader, res.outputFiles[0].text);
			});

		}

		test("Save file using loader:file", async () => {

			res = await esbuild.build({
				entryPoints: ['__test__/src/assets/example.md'],
				bundle: true,
				write: true,
				sourcemap: true,
				plugins: [markdownPlugin({generateManifest: true, manifestType: "virtualmodule"})],
				loader: {
					".md": "js",
					".html": "copy",
					".ts": "ts"
				},
				outdir: "__test__/dist/"
			});
			console.log(res);

		});

	});
	



