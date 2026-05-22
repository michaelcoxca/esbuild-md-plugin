// src/lib/util.ts
import path from "node:path";
import { mkdir, access, writeFile, constants } from "node:fs/promises";
export const saveFile = async(filepath:string, content:string | object) => {
	let _content = content;
	if (typeof(content) !== "string") {
		_content = JSON.stringify(content);
	}
	try {
		const writeDir = path.dirname(filepath);
		await mkdir(writeDir,{recursive: true});
		//check if we have permission to actually write files there
		const hasAccess = await access(writeDir, constants.W_OK);
		if(hasAccess === undefined) {
			console.log(`Writing file to: ${filepath}`);
			await writeFile(filepath, _content as string);
		}
	} catch (err) {
		return false;
	}
	
	
	return true;
};
