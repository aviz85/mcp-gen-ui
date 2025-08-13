import { McpConnection } from '@mcp-gen-ui/mcp-client';
import chalk from 'chalk';
import ora from 'ora';
import inquirer from 'inquirer';
import { loadProfile } from '../utils/profiles.js';

export async function connectCommand(profile: string, options: { config?: string }) {
  const spinner = ora('Loading profile...').start();

  try {
    const config = await loadProfile(profile, options.config);
    spinner.text = 'Connecting to MCP server...';

    const connection = new McpConnection(config);
    
    connection.on('connected', (info) => {
      spinner.succeed(chalk.green(`Connected to ${info.name} v${info.version}`));
      
      console.log('\\n' + chalk.blue('Server Capabilities:'));
      if (info.capabilities?.tools) {
        console.log(chalk.gray('  ✓ Tools'));
      }
      if (info.capabilities?.resources) {
        console.log(chalk.gray('  ✓ Resources'));
      }
      if (info.capabilities?.prompts) {
        console.log(chalk.gray('  ✓ Prompts'));
      }
      if (info.capabilities?.logging) {
        console.log(chalk.gray('  ✓ Logging'));
      }
    });

    connection.on('error', (error) => {
      console.error(chalk.red('Error:'), error.message);
    });

    await connection.connect();

    // Interactive mode
    const tools = connection.getTools();
    const resources = connection.getResources();
    
    console.log('\\n' + chalk.blue('Available Tools:'));
    tools.forEach(tool => {
      console.log(chalk.gray(`  - ${tool.name}`));
    });

    console.log('\\n' + chalk.blue('Available Resources:'));
    resources.forEach(resource => {
      console.log(chalk.gray(`  - ${resource.uri}`));
    });

    // Keep connection alive for interactive use
    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do?',
        choices: [
          { name: 'Execute a tool', value: 'tool' },
          { name: 'Read a resource', value: 'resource' },
          { name: 'Disconnect', value: 'disconnect' },
        ],
      },
    ]);

    if (action === 'tool') {
      const { toolName } = await inquirer.prompt([
        {
          type: 'list',
          name: 'toolName',
          message: 'Select a tool:',
          choices: tools.map(t => ({ name: t.name, value: t.name })),
        },
      ]);

      const tool = connection.getTool(toolName);
      if (tool) {
        console.log(chalk.gray('\\nInput schema:'));
        console.log(JSON.stringify(tool.inputSchema, null, 2));
        
        const { input } = await inquirer.prompt([
          {
            type: 'editor',
            name: 'input',
            message: 'Enter input JSON:',
            default: '{}',
          },
        ]);

        const args = JSON.parse(input);
        const result = await connection.callTool(toolName, args);
        
        console.log(chalk.green('\\nResult:'));
        console.log(JSON.stringify(result, null, 2));
      }
    } else if (action === 'resource') {
      const { resourceUri } = await inquirer.prompt([
        {
          type: 'list',
          name: 'resourceUri',
          message: 'Select a resource:',
          choices: resources.map(r => ({ name: `${r.name} (${r.uri})`, value: r.uri })),
        },
      ]);

      const content = await connection.readResource(resourceUri);
      
      console.log(chalk.green('\\nContent:'));
      console.log(content.text || content.blob || 'No content');
    }

    await connection.disconnect();
    process.exit(0);
  } catch (error: any) {
    spinner.fail(chalk.red('Connection failed'));
    console.error(error.message);
    process.exit(1);
  }
}