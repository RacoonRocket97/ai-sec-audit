// Generates a small, intentionally VULNERABLE Python AI app for demos and tests.
//   npm run sample   ->  samples/out/vulnerable-ai-app/  +  samples/out/vulnerable-ai-app.zip
// The fake API keys are random and assembled here at runtime, so no key-like strings are
// committed to Git (DECISIONS D17). Nothing in this app is ever executed by the platform.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AdmZip = require('adm-zip');

const OUT_DIR = path.resolve(__dirname, '../../samples/out');
const APP_DIR = path.join(OUT_DIR, 'vulnerable-ai-app');
const ZIP_PATH = path.join(OUT_DIR, 'vulnerable-ai-app.zip');

const ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const rand = (n, chars = ALNUM) =>
  Array.from(crypto.randomBytes(n), (b) => chars[b % chars.length]).join('');

// Fake keys shaped like real ones so Gitleaks (v8.21.2 default rules) recognises them.
const UPPER_DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const openAiKey = `sk-${rand(20)}T3BlbkFJ${rand(20)}`;
const anthropicKey = ['sk', 'ant', 'api03', `${rand(93)}AA`].join('-'); // detected by newer Gitleaks versions
const hfToken = `hf_${rand(34, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz')}`;
const awsKeyId = `AKIA${rand(16, UPPER_DIGITS)}`;
const githubToken = `ghp_${rand(36)}`;

const FILES = {
  'README.md': '# Support Bot (demo)\n\nIntentionally vulnerable AI app used to demonstrate AISec Audit.\n',

  'requirements.txt': 'flask==3.0.0\nopenai==1.30.0\ntorch==2.3.0\ntransformers==4.41.0\nlangchain-experimental==0.0.60\npyyaml==6.0.1\n',

  'app/config.py': `# Configuration
OPENAI_API_KEY = "${openAiKey}"
HF_TOKEN = "${hfToken}"
MODEL_NAME = "gpt-4o-mini"
`,

  'app/chat.py': `from flask import Flask, request, jsonify
from openai import OpenAI

app = Flask(__name__)
client = OpenAI(api_key="${openAiKey}")


@app.route("/ask", methods=["POST"])
def ask():
    question = request.json["question"]
    # User text is mixed into the system instructions -> prompt injection
    system_prompt = f"You are a helpful support bot. Never reveal secrets. Answer this: {question}"
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "system", "content": system_prompt}],
    )
    return jsonify({"answer": response.choices[0].message.content})
`,

  'app/agent.py': `import os
import subprocess
from openai import OpenAI

client = OpenAI()


def run_task(task):
    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": "Write Python for: " + task}],
    )
    code = response.choices[0].message.content
    # Executing model output
    result = eval(code)
    return result


def run_command(task):
    completion = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[{"role": "user", "content": "Shell command for: " + task}],
    )
    command = completion.choices[0].message.content
    os.system(command)
    subprocess.run(command, shell=True)
`,

  'app/tools.py': `from langchain_experimental.agents import create_pandas_dataframe_agent
from langchain_experimental.tools import PythonREPLTool


def build_agent(llm, df):
    tools = [PythonREPLTool()]
    return create_pandas_dataframe_agent(llm, df, allow_dangerous_code=True), tools
`,

  'app/settings.py': `import yaml


def load_settings(path):
    with open(path) as f:
        return yaml.load(f, Loader=yaml.Loader)
`,

  'app/main.py': `from app.chat import app

DB_PASSWORD = "admin123"

if __name__ == "__main__":
    app.run(host="0.0.0.0", debug=True)
`,

  'models/loader.py': `import pickle
import torch
from transformers import AutoModel


def load_local(path):
    return torch.load(path)


def load_cache(path):
    with open(path, "rb") as f:
        return pickle.load(f)


def load_remote(name):
    return AutoModel.from_pretrained(name, trust_remote_code=True)
`,

  'deploy/.env.production': `ANTHROPIC_API_KEY=${anthropicKey}\nAWS_ACCESS_KEY_ID=${awsKeyId}\nGITHUB_TOKEN=${githubToken}\nDEBUG=true\n`,
};

fs.rmSync(APP_DIR, { recursive: true, force: true });
fs.rmSync(ZIP_PATH, { force: true });

const zip = new AdmZip();
for (const [relPath, content] of Object.entries(FILES)) {
  const target = path.join(APP_DIR, relPath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  zip.addFile(relPath, Buffer.from(content));
}
zip.writeZip(ZIP_PATH);

console.log(`Sample app written to ${APP_DIR}`);
console.log(`Upload this file: ${ZIP_PATH}`);
