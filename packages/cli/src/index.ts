#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { devCommand } from './commands/dev.js';
import { connectCommand } from './commands/connect.js';
import { runCommand } from './commands/run.js';
import { codegenCommand } from './commands/codegen.js';
import { version } from '../package.json' assert { type: 'json' };

const program = new Command();

program
  .name('mcp-ui')
  .description('CLI tool for MCP Gen UI')
  .version(version);

program
  .command('dev')
  .description('Start local development server')
  .option('-p, --port <port>', 'Port to run on', '3000')
  .option('--host <host>', 'Host to bind to', 'localhost')
  .action(devCommand);

program
  .command('connect <profile>')
  .description('Connect to an MCP server using a profile')
  .option('-c, --config <path>', 'Path to config file')
  .action(connectCommand);

program
  .command('run <tool>')
  .description('Execute a tool headlessly')
  .option('--json <data>', 'JSON input data')
  .option('--file <path>', 'Read input from file')
  .option('-p, --profile <profile>', 'Connection profile to use')
  .action(runCommand);

program
  .command('codegen')
  .description('Generate UI from prompt')
  .option('-p, --profile <profile>', 'Connection profile to use', 'default')
  .option('--prompt <file>', 'Path to prompt file')
  .option('-o, --output <path>', 'Output directory')
  .option('--preview', 'Open preview after generation')
  .action(codegenCommand);

program.parse();

// Show help if no command provided
if (!process.argv.slice(2).length) {
  program.outputHelp();
}