import { readFile } from 'fs/promises';
import { McpConnection } from '@mcp-gen-ui/mcp-client';
import chalk from 'chalk';
import ora from 'ora';
import { loadProfile } from '../utils/profiles.js';

export async function runCommand(
  tool: string,
  options: { json?: string; file?: string; profile: string }
) {
  const spinner = ora('Connecting to MCP server...').start();

  try {
    // Load connection profile
    const config = await loadProfile(options.profile);
    const connection = new McpConnection(config);
    
    await connection.connect();
    spinner.text = 'Executing tool...';

    // Parse input
    let args: any = {};
    if (options.json) {
      args = JSON.parse(options.json);
    } else if (options.file) {
      const content = await readFile(options.file, 'utf-8');
      args = JSON.parse(content);
    }

    // Execute tool
    const result = await connection.callTool(tool, args);
    spinner.succeed(chalk.green('Tool executed successfully'));

    // Output result
    console.log('\\n' + chalk.blue('Result:'));
    if (result.isError) {
      console.error(chalk.red(JSON.stringify(result.content, null, 2)));
      process.exit(1);
    } else {
      console.log(JSON.stringify(result.content, null, 2));
    }

    await connection.disconnect();
    process.exit(0);
  } catch (error: any) {
    spinner.fail(chalk.red('Execution failed'));
    console.error(error.message);
    process.exit(1);
  }
}