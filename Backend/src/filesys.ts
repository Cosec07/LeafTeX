import fs from "fs";
import path from "path";

const ROOT = path.resolve(__dirname, "..", "..");
const PROJECT_DIR = path.join(ROOT, "projects");

export function getProjectRoot(projectId: string) {
    return path.join(PROJECT_DIR, projectId);
}

export function listFiles(dir: string, base="") {
    const entries = fs.readdirSync(dir, {withFileTypes: true})

    return entries.map(entry => {
        const fullPath = path.join(dir, entry.name);
        const relative = path.join(base, entry.name);

        if (entry.isDirectory()) {
            return {
                type: "folder",
                name: entry.name,
                path: relative,
                children: listFiles(fullPath, relative)
            };
        }
            else{
                return{
                    type: "file",
                    name: entry.name,
                    path: relative
                };
            }
        
    });
}

export function readFileContent(projectId: string, filePath: string){
    const root = getProjectRoot(projectId);
    const fullPath = path.join(root, filePath);
    return fs.readFileSync(fullPath, "utf-8");
}