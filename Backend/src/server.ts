import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { listFiles, readFileContent, getProjectRoot } from "./filesys";
import { exec } from "child_process";
import dotenv from "dotenv";
import { ClaudeService } from "./ai";

const app = express();
app.use(cors());
app.use(express.json());

// Load environment variables
dotenv.config();

// Initialize Claude AI service
const claudeService = process.env.ANTHROPIC_API_KEY
  ? new ClaudeService(process.env.ANTHROPIC_API_KEY)
  : null;

// Absolute path to project folder
const PROJECTS_DIR = path.join("/data/kaushik/LeafTeX/projects");

// -------------------------------
// LIST ALL PROJECTS
// -------------------------------
app.get("/projects", (req, res) => {
  try {
    const items = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true });
    const projects = items.filter(i => i.isDirectory()).map(i => i.name);
    res.json(projects);
  } catch {
    res.status(500).json({ error: "Failed to list projects." });
  }
});

// -------------------------------
// GET FILE TREE
// -------------------------------
app.get("/projects/:id/files", (req, res) => {
  try {
    const projectRoot = getProjectRoot(req.params.id);
    res.json(listFiles(projectRoot));
  } catch (err) {
    res.status(500).json({ error: "Failed to list files!" });
  }
});

// -------------------------------
// READ FILE
// -------------------------------
app.get("/projects/:id/file", (req, res) => {
  try {
    const filePath = req.query.path as string;
    const content = readFileContent(req.params.id, filePath);
    res.json({ content });
  } catch {
    res.status(500).json({ error: "Failed to read the file!" });
  }
});

// -------------------------------
// SAVE FILE
// -------------------------------
app.put("/projects/:id/file", (req, res) => {
  try {
    const filePath = req.query.path as string;
    const root = getProjectRoot(req.params.id);
    fs.writeFileSync(path.join(root, filePath), req.body.content, "utf8");
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to save file!" });
  }
});

// -------------------------------
// CREATE NEW PROJECT
// -------------------------------
app.post("/projects/create", (req, res) => {
  try {
    const { name } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: "Name required" });

    const projectId = name.replace(/\s+/g, "_");
    const projectPath = path.join(PROJECTS_DIR, projectId);

    if (fs.existsSync(projectPath))
      return res.status(400).json({ error: "Already exists" });

    fs.mkdirSync(projectPath, { recursive: true });

    const defaultTex = `
\\documentclass{article}
\\begin{document}
Hello, world! Your project **${name}** is ready.
\\end{document}
    `;

    fs.writeFileSync(path.join(projectPath, "main.tex"), defaultTex);
    res.json({ id: projectId, name });
  } catch {
    res.status(500).json({ error: "Failed to create project" });
  }
});

// -------------------------------
// COMPILE PROJECT (NEW VERSION)
// -------------------------------
app.post("/api/compile", async (req, res) => {
  try {
    const project = req.body.project;
    if (!project)
      return res.status(400).json({ success: false, message: "No project" });

    const projectRoot = path.join(PROJECTS_DIR, project);
    const texFile = path.join(projectRoot, "main.tex");
    const buildDir = path.join(projectRoot, "build");

    console.log("COMPILING →", projectRoot);

    if (!fs.existsSync(texFile))
      return res.status(404).json({ success: false, message: "main.tex missing" });

    // reset build directory
    if (fs.existsSync(buildDir)) fs.rmSync(buildDir, { recursive: true });
    fs.mkdirSync(buildDir);

    const cmd = `"${process.env.HOME}/bin/tectonic" "${texFile}" --outdir="${buildDir}"`;
    console.log("CMD:", cmd);

    exec(cmd, { maxBuffer: 1024 * 5000 }, (err, stdout, stderr) => {
      console.log("STDOUT:", stdout);
      console.log("STDERR:", stderr);

      if (err)
        return res.status(500).json({ success: false, message: "Compile failed", err });

      const pdfFile = path.join(buildDir, "main.pdf");
      if (!fs.existsSync(pdfFile))
        return res.status(500).json({ success: false, message: "PDF missing" });

      res.json({ success: true, pdf: `/api/pdf/${project}` });
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// -------------------------------
// SERVE GENERATED PDF
// -------------------------------
app.get("/api/pdf/:project", (req, res) => {
  const pdfPath = path.join(PROJECTS_DIR, req.params.project, "build", "main.pdf");

  if (!fs.existsSync(pdfPath)) return res.status(404).send("PDF not found");

  res.setHeader("Content-Type", "application/pdf");
  res.sendFile(pdfPath);
});

// -------------------------------
// AI LATEX GENERATION (STREAMING)
// -------------------------------
app.post("/api/ai/generate", async (req, res) => {
  if (!claudeService) {
    return res.status(503).json({
      error: "AI service not configured. Set ANTHROPIC_API_KEY in .env"
    });
  }

  try {
    const { messages, maxTokens } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({
        error: "Invalid request. 'messages' array required."
      });
    }

    await claudeService.streamCompletion({ messages, maxTokens }, res);
  } catch (error: any) {
    if (!res.headersSent) {
      res.status(500).json({ error: error.message });
    }
  }
});

// -------------------------------
app.listen(8086, () => {
  console.log("Backend running → http://localhost:8086");
});
