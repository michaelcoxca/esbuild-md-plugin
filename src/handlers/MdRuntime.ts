import path from "node:path";
const dirname:string = import.meta.dirname;

export function onResolve(esbuild) {
   esbuild.onResolve({filter: /^esbuild-plugin-md-runtime$/}, (args) => {
        return {
            path:path.join(dirname, "./../virtualmodule/runtime.ts"),
            namespace: "file"
        }
    });
}
export default {onResolve};