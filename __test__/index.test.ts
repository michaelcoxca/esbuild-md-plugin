import * as esbuild from "esbuild";
import markdownPlugin from "./../src/index.js"
import { describe, test } from "vitest";
import type {Loader} from "esbuild";

	describe("Test loaders when compiling markdown file", async () => {
		const loaders = ["text", "js", "file", "copy"];
		let res;
		for (const loader of loaders) {
			test(`testing loader: ${loader}`, async () => {
				let loaderConfig = {
					".md": `${loader}` as Loader,
					".tsx": "tsx" as Loader
				}


				res = await esbuild.build({
					entryPoints: ['__test__/src/index.tsx'],
					bundle: true,
					write: false,
					plugins: [markdownPlugin()],
					loader: loaderConfig,
					outdir: "__test__/dist/"
				});
				console.log(loader, res.outputFiles[0].text);
			});

		}

		test("Save file using handlers:file", async () => {

			res = await esbuild.build({
				entryPoints: ['__test__/src/index.html', '__test__/src/index.tsx'],
				outdir: "__test__/dist/",
				bundle: true,
				write: true,
				sourcemap: true,
				plugins: [markdownPlugin({generateManifest: true, manifestType: "virtualmodule"})],
				loader: {
					".html": "copy",
					".ts": "ts",
					".tsx":"tsx",
					".md": "js"
				},
			});
			console.log(res);

		});

	});

