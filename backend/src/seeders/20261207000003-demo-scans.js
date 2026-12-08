'use strict';

// One completed scan with realistic findings (so the results page can be demonstrated
// even without Docker) and one failed scan. Secrets are shown already redacted.

const FINDINGS = [
  ['gitleaks', 'openai-api-key', 'OpenAI API key detected', 'critical', 'secrets', 'app/config.py', 3,
    'OPENAI_API_KEY = "REDACTED"', 'Remove the key from code, revoke it, and load it from an environment variable or secret manager.'],
  ['gitleaks', 'anthropic-api-key', 'Anthropic API key detected', 'critical', 'secrets', 'deploy/.env.production', 1,
    'ANTHROPIC_API_KEY=REDACTED', 'Never commit .env files. Revoke the key and add .env* to .gitignore.'],
  ['semgrep', 'AI003', 'LLM output passed to eval()', 'critical', 'unsafe_code_exec', 'app/agent.py', 42,
    'result = eval(response.choices[0].message.content)', 'Never execute model output. Parse it as data (e.g. json.loads) and validate against an allow-list.'],
  ['semgrep', 'AI002', 'User input inserted directly into LLM prompt', 'high', 'prompt_injection', 'app/chat.py', 27,
    'prompt = f"You are a support bot. Answer: {request.json[\'question\']}"', 'Keep system instructions separate from user content (separate messages), validate and limit user input.'],
  ['semgrep', 'AI004', 'LLM output used in shell command', 'high', 'unsafe_code_exec', 'app/agent.py', 58,
    'os.system(completion.text)', 'Do not run commands produced by a model. Map model intents to a fixed set of safe functions.'],
  ['semgrep', 'AI005', 'Model loaded with pickle-based torch.load without weights_only=True', 'high', 'unsafe_deserialization', 'models/loader.py', 12,
    'model = torch.load(path)', 'Use torch.load(path, weights_only=True) or the safetensors format.'],
  ['semgrep', 'AI006', 'Remote model code execution enabled (trust_remote_code=True)', 'high', 'supply_chain', 'models/loader.py', 20,
    'AutoModel.from_pretrained(name, trust_remote_code=True)', 'Only enable trust_remote_code for reviewed, pinned model revisions.'],
  ['semgrep', 'AI007', 'LangChain agent allowed to run arbitrary code', 'high', 'unsafe_code_exec', 'app/tools.py', 15,
    'create_pandas_dataframe_agent(llm, df, allow_dangerous_code=True)', 'Disable dangerous code execution or run it in an isolated sandbox.'],
  ['bandit', 'B201', 'Flask app run with debug=True', 'high', 'insecure_config', 'app/main.py', 88,
    'app.run(host="0.0.0.0", debug=True)', 'Disable debug mode in production; it allows remote code execution through the debugger.'],
  ['semgrep', 'AI008', 'yaml.load used without SafeLoader', 'medium', 'unsafe_deserialization', 'app/settings.py', 9,
    'config = yaml.load(f)', 'Use yaml.safe_load(f).'],
  ['bandit', 'B108', 'Probable insecure usage of temp file/directory', 'medium', 'insecure_config', 'app/upload.py', 31,
    'path = "/tmp/uploads/" + name', 'Use the tempfile module to create temporary files securely.'],
  ['bandit', 'B105', 'Possible hardcoded password', 'low', 'secrets', 'app/db.py', 5,
    'DB_PASSWORD = "admin"', 'Load credentials from environment variables.'],
  ['bandit', 'B311', 'Standard pseudo-random generator not suitable for security', 'low', 'other', 'app/utils.py', 14,
    'token = random.randint(0, 999999)', 'Use the secrets module for tokens.'],
];

const STATUS_OVERRIDES = { 11: 'false_positive', 12: 'resolved' }; // index in FINDINGS -> status

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const started = new Date(now.getTime() - 95 * 1000);

    const count = (sev) => FINDINGS.filter((f) => f[3] === sev).length;

    await queryInterface.bulkInsert('scans', [
      {
        id: 1,
        project_id: 1,
        status: 'completed',
        original_filename: 'chatbot-api.zip',
        file_size: 48213,
        total_findings: FINDINGS.length,
        critical_count: count('critical'),
        high_count: count('high'),
        medium_count: count('medium'),
        low_count: count('low'),
        info_count: count('info'),
        error_message: null,
        started_at: started,
        finished_at: now,
        created_at: started,
        updated_at: now,
      },
      {
        id: 2,
        project_id: 2,
        status: 'failed',
        original_filename: 'rag-assistant.zip',
        file_size: 1024,
        total_findings: 0,
        critical_count: 0,
        high_count: 0,
        medium_count: 0,
        low_count: 0,
        info_count: 0,
        error_message: 'Archive contains no files to scan',
        started_at: started,
        finished_at: started,
        created_at: started,
        updated_at: started,
      },
    ]);

    await queryInterface.bulkInsert(
      'findings',
      FINDINGS.map(([tool, ruleCode, title, severity, category, filePath, line, snippet, recommendation], i) => ({
        scan_id: 1,
        tool,
        rule_code: ruleCode,
        title,
        severity,
        category,
        file_path: filePath,
        line,
        snippet,
        recommendation,
        status: STATUS_OVERRIDES[i] || 'open',
        created_at: now,
        updated_at: now,
      })),
    );
  },

  async down(queryInterface) {
    // findings are removed by ON DELETE CASCADE
    await queryInterface.bulkDelete('scans', { id: [1, 2] });
  },
};
