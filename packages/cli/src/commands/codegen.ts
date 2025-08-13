import { readFile, writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { McpConnection } from '@mcp-gen-ui/mcp-client';
import { LLMUIGenerator } from '@mcp-gen-ui/codegen';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import { spawn } from 'child_process';
import { loadProfile } from '../utils/profiles.js';

export async function codegenCommand(options: {
  profile: string;
  prompt?: string;
  output?: string;
  preview?: boolean;
}) {
  const spinner = ora('Connecting to MCP server...').start();

  try {
    // Load connection profile
    const config = await loadProfile(options.profile);
    const connection = new McpConnection(config);
    
    await connection.connect();
    spinner.text = 'Gathering MCP metadata...';

    // Get MCP metadata
    const tools = connection.getTools();
    const resources = connection.getResources();
    const prompts = connection.getPrompts();

    // Get prompt
    let promptText: string;
    if (options.prompt) {
      promptText = await readFile(options.prompt, 'utf-8');
    } else {
      const { prompt } = await inquirer.prompt([
        {
          type: 'editor',
          name: 'prompt',
          message: 'Enter your UI generation prompt:',
        },
      ]);
      promptText = prompt;
    }

    // Get OpenAI API key
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      spinner.fail(chalk.red('OPENAI_API_KEY environment variable not set'));
      process.exit(1);
    }

    spinner.text = 'Generating UI...';
    const generator = new LLMUIGenerator(apiKey);
    
    const result = await generator.generate({
      prompt: promptText,
      mcpMetadata: {
        tools,
        resources,
        prompts,
      },
    });

    spinner.succeed(chalk.green('UI generated successfully'));

    // Save output
    const outputDir = options.output || './generated-ui';
    await mkdir(outputDir, { recursive: true });
    
    await writeFile(
      join(outputDir, 'spec.json'),
      JSON.stringify(result.spec, null, 2)
    );
    
    await writeFile(
      join(outputDir, 'component.tsx'),
      result.code
    );

    console.log(chalk.blue('\\nGenerated files:'));
    console.log(chalk.gray(`  ${join(outputDir, 'spec.json')}`));
    console.log(chalk.gray(`  ${join(outputDir, 'component.tsx')}`));

    // Open preview if requested
    if (options.preview) {
      console.log('\\n' + chalk.blue('Starting preview server...'));
      
      const previewProcess = spawn('npm', ['run', 'dev'], {
        cwd: './apps/codegen-preview',
        stdio: 'inherit',
        shell: true,
      });

      console.log(chalk.gray('Preview available at: ') + chalk.cyan('http://localhost:3001'));
      console.log(chalk.gray('Press Ctrl+C to stop'));

      process.on('SIGINT', () => {
        previewProcess.kill();
        process.exit(0);
      });
    } else {
      await connection.disconnect();
      process.exit(0);
    }
  } catch (error: any) {
    spinner.fail(chalk.red('Generation failed'));
    console.error(error.message);
    process.exit(1);
  }
}