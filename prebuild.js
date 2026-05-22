import {rmSync} from "node:fs";
import {start} from "node:repl";

function Clean(){
    console.log("Cleaning dist...");
    try {
        rmSync('./dist/', {recursive: true, force: true});
    } catch (e) {
        //ignore errors saying file doesn't exist
        if (e.code !== "ENOENT") {
           console.error(e);
           process.exit(1);
        }
    }
}
if (process.argv.length > 2) {
    if (process.argv.includes('--clean')){
        Clean();
    }
}
process.exit(0);