import esbuild from 'esbuild';
import pkg from "./package.json" with {type:"json"};
const isDev = (process.argv.includes('--dev') | (process.env.NODE_ENV === "development")) > 0;
if (isDev) {
	console.log("Building in development mode!");
}

const config = {
  entryPoints: ["./src/index.ts","./src/Plugin.ts","./src/handlers/*.ts", "./src/lib/defaultOptions.json","./src/lib/interfaces.ts","./src/lib/util.ts"],
  format:"esm",
  minify:!isDev,
  outdir:"./dist",
  logLevel: isDev ? "error":"info",
  sourcemap: isDev,
  loader: {
	  ".json": "copy"
	  },
};

async function build() {
	console.log("Running esbuild.");
	const start = performance.now(); 
	try {
	await esbuild.build(config);
	} catch (err) {
		console.error("Failed to build.");
		throw err;
	}
	const end = performance.now(); 
	const d = end - start; 
	console.log(`Operation took ${d.toFixed(3)} milliseconds`);
}

build().then(()=>{console.log("Build finished")}).catch((err)=>{throw err;});