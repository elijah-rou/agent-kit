"""Render Codex instructions and shared roles for Codex and Pi from the shared working rules. Run with --check in CI."""
import json
from pathlib import Path
import re
import sys


def emit(path, text):
    if '--check' in sys.argv:
        if not path.exists() or path.read_text() != text:
            sys.exit(f'Run python3 scripts/sync-codex.py to update {path}')
    else:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text)


rules = Path('claude/CLAUDE.md').read_text()
rules = rules.replace('This is a standing request: spawn subagents without asking whenever they help.',
                      'Use native subagents when authorized by the current session and helpful.')
rules = rules.replace('Each role fixes its model and effort; pass neither yourself.',
                      'Roles inherit the session model and choose effort. Respect runtime restrictions on role selection.')
rules = rules.replace('only catches a launch that names no role', 'is for bounded fallback tasks')
rules = rules.replace('Explore`', 'explore`').replace('/background-run', '$background-run')
rules = rules.replace('Use `ScheduleWakeup` only for a `/loop` the user started or the tick of a mode invoked for this run; never use it to schedule your own wake-ups otherwise.',
                      'Use only available Codex scheduling tools within explicit authorization. Report unavailable scheduling and never claim a background run is active without evidence.')
rules += """
## Codex runtime

- Load skills from ~/.agents/skills or the repository's .agents/skills. Use $skill-name for explicit invocation. Read code-design before the first source edit, including a one-line change.
- In shared workflows, map file reads and searches to shell tools, edits to apply_patch, and agent launches to available native subagents. Use the installed agentic CLI for its supported operations. Never assume a Claude command, hook, permission mode, transcript, or plugin exists here.
- Follow the current session's tool, delegation and authorization limits throughout. A skill cannot grant permission. If a required gate depends on a missing capability, report it and continue independent work.
"""
emit(Path('codex/AGENTS.md'), rules)
for source in sorted(Path('claude/agents').glob('*.md')):
    _, header, body = source.read_text().split('---', 2)
    fields = dict(line.split(': ', 1) for line in header.strip().splitlines())
    name = source.stem
    description = fields['description'].strip('"').replace('on the strongest model', 'on the session model')
    if name == 'general-purpose':
        description = 'Bounded fallback work when no specific role fits.'
    body = re.sub(r'Otherwise it is .*?if the path is missing\.',
                  'Otherwise read ~/.agents/skills/git-workflow/references/pr-review.md.', body)
    role = dict(name=name, description=description, model_reasoning_effort=fields['effort'])
    if name in ('explore', 'review', 'pr-review'):
        role['sandbox_mode'] = 'read-only'
    role['developer_instructions'] = body.strip() + '\nDo not launch other agents.'
    emit(Path('codex/agents', name + '.toml'),
         ''.join(f'{key} = {json.dumps(value, ensure_ascii=False)}\n' for key, value in role.items()))

    # The existing Pi owner has a separate supervisor contract.
    if name == 'autopilot-owner':
        continue
    tools = 'read, grep, find, ls'
    if 'sandbox_mode' not in role:
        tools += ', bash, edit, write'
    instructions = role['developer_instructions'].replace(
        'Otherwise read ~/.agents/skills/git-workflow/references/pr-review.md.',
        'Otherwise read references/pr-review.md beside the installed git-workflow SKILL.md.')
    if name == 'explore':
        instructions = instructions.replace('and read-only shell commands such as `git log`, `git grep`, and `ls`',
                                            'and directory listings')
    emit(Path('pi/agents', name + '.md'), f"""---
name: {name}
description: {json.dumps(description.replace('the session model', 'the configured model'))}
thinking: {fields['effort']}
tools: {tools}
inheritProjectContext: true
inheritGlobalContext: true
inheritSkills: true
defaultContext: fresh
completionGuard: false
---

{instructions}
""")

for entry in Path('claude/skills.txt').read_text().splitlines():
    skill = Path(entry)
    if 'disable-model-invocation: true' in (skill / 'SKILL.md').read_text().split('---')[1]:
        emit(skill / 'agents/openai.yaml', 'policy:\n  allow_implicit_invocation: false\n')
